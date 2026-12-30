/**
 * Prepara la infraestructura comercial mínima de laboratorio:
 *
 *   pnpm --dir apps/backend seed:commerce
 *
 * - agrega MXN a la tienda si falta;
 * - crea/verifica la región México;
 * - crea la región fiscal de México;
 * - crea/verifica el stock location mexicano de laboratorio;
 * - reutiliza el shipping profile existente;
 * - crea una zona de fulfillment y opciones de envío de laboratorio para México;
 * - deja disponible `pp_system_default` (pago manual de Medusa).
 *
 * No crea pagos reales, no modifica pedidos y es idempotente.
 */
import {
  createLinksWorkflow,
  createRegionsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateRegionsWorkflow,
  updateShippingOptionsWorkflow,
  updateStockLocationsWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import type { ExecArgs } from "@medusajs/framework/types"
import { ApiKeyType, ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import {
  createJovyLabFulfillmentSetWorkflow,
  markJovyLabFulfillmentSetWorkflow,
} from "@jovy/workflows/jovy-lab-commerce/fulfillment-set"
import {
  assertJovyKeyLink,
  initializeJovyCommercialIdentity,
} from "@jovy/lib/jovy/commercial-identity-bootstrap"

type QueryGraph = {
  graph: (input: {
    entity: string
    fields: string[]
    filters?: Record<string, unknown>
    pagination?: { take: number; skip: number }
  }) => Promise<{ data: unknown[] }>
}

type Logger = { info: (message: string) => void }

type FulfillmentService = {
  listFulfillmentSets: (filters?: unknown, config?: unknown) => Promise<Array<{ id: string; name?: string; metadata?: Record<string, unknown> | null }>>
  listShippingOptions: (filters?: unknown, config?: unknown) => Promise<Array<{ id: string; name: string; type?: { code?: string } | null }>>
}

type TaxService = {
  listTaxRegions: (
    filters?: unknown,
    config?: unknown,
  ) => Promise<Array<{ id: string; country_code?: string | null }>>
  createTaxRegions: (data: Record<string, unknown>) => Promise<unknown>
}

type ApiKeyService = {
  createApiKeys: (data: {
    title: string
    type: ApiKeyType.PUBLISHABLE
    created_by: string
  }) => Promise<{ id: string; redacted: string }>
}

type LinkService = {
  create: (payload: Record<string, Record<string, string>>) => Promise<unknown>
}

type StoreRow = {
  id: string
  default_sales_channel_id?: string | null
  supported_currencies?: Array<{ currency_code?: string | null }>
}

type RegionRow = {
  id: string
  name: string
  currency_code: string
  countries?: Array<{ iso_2?: string | null }> | null
  payment_providers?: Array<{ id?: string | null }> | null
}

type StockLocationRow = {
  id: string
  name: string
  metadata?: Record<string, unknown> | null
  sales_channels?: Array<{ id?: string } | null> | null
  fulfillment_providers?: Array<{ id?: string } | null> | null
  fulfillment_sets?: Array<{ id?: string } | null> | null
}

type FulfillmentSetRow = {
  id: string
  name?: string
  metadata?: Record<string, unknown> | null
}

type PublishableKeyRow = {
  id: string
  title: string
  type: string
  revoked_at?: string | Date | null
  sales_channels?: Array<{ id?: string } | null> | null
}

type PublishableKey = {
  id: string
  redacted?: string
  sales_channels?: Array<{ id?: string } | null> | null
}

const REGION_NAME = "Mexico"
const CURRENCY = "mxn"
const COUNTRY = "MX"
const FULFILLMENT_SET_NAME = "Jovy México Laboratorio"
const STOCK_LOCATION_NAME = "Jovy México Laboratorio"
const LAB_LOCATION_METADATA_KEY = "jovy_lab_stock_location"
const LAB_FULFILLMENT_METADATA_KEY = "jovy_lab_fulfillment_set"

async function ensureStoreCurrency({
  container,
  query,
  logger,
}: {
  container: ExecArgs["container"]
  query: QueryGraph
  logger: Logger
}): Promise<void> {
  const { data: stores } = await query.graph({
    entity: "store",
    fields: ["id", "default_sales_channel_id", "supported_currencies.currency_code"],
  })
  const store = stores[0] as StoreRow | undefined
  if (!store) throw new MedusaError(MedusaError.Types.NOT_FOUND, "No hay store configurada.")

  const currencies = (store.supported_currencies ?? [])
    .map((currency) => currency.currency_code?.toLowerCase())
    .filter((value): value is string => Boolean(value))

  if (!currencies.includes(CURRENCY)) {
    await updateStoresWorkflow(container).run({
      input: {
        selector: { id: store.id },
        update: {
          supported_currencies: [
            ...currencies.map((currency_code) => ({
              currency_code,
              is_default: currency_code === currencies[0],
            })),
            { currency_code: CURRENCY, is_default: false },
          ],
        },
      },
    })
    logger.info(`[jovy-commerce] moneda ${CURRENCY.toUpperCase()} agregada a la tienda`)
  }
}

async function ensureRegion({
  container,
  query,
  logger,
}: {
  container: ExecArgs["container"]
  query: QueryGraph
  logger: Logger
}): Promise<RegionRow> {
  const { data: regionRows } = await query.graph({
    entity: "region",
    fields: [
      "id",
      "name",
      "currency_code",
      "countries.iso_2",
      "payment_providers.id",
    ],
  })
  let region = (regionRows as RegionRow[]).find(
    (item) =>
      String(item.currency_code).toLowerCase() === CURRENCY ||
      (item.countries ?? []).some(
        (country) => String(country.iso_2 ?? "").toUpperCase() === COUNTRY,
      ),
  )

  const stripeSandbox =
    process.env.JOVY_STRIPE_SANDBOX_ENABLED === "true"
  const requiredPaymentProviders = [
    "pp_system_default",
    ...(stripeSandbox ? ["pp_stripe_stripe"] : []),
  ]

  if (!region) {
    const { result } = await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: REGION_NAME,
            currency_code: CURRENCY,
            countries: [COUNTRY],
            payment_providers: requiredPaymentProviders,
            metadata: { jovy_lab: true, demo_payment: true },
          },
        ],
      },
    })
    region = result[0]
    logger.info(`[jovy-commerce] región ${REGION_NAME} creada`)
  } else {
    const hasCountry = (region.countries ?? []).some(
      (country) => String(country.iso_2 ?? "").toUpperCase() === COUNTRY,
    )
    const existingProviders = (region.payment_providers ?? [])
      .map((provider) => provider.id)
      .filter((id): id is string => Boolean(id))
    const missingProviders = requiredPaymentProviders.filter(
      (id) => !existingProviders.includes(id),
    )
    if (!hasCountry || missingProviders.length) {
      await updateRegionsWorkflow(container).run({
        input: {
          selector: { id: region.id },
          update: {
            ...(String(region.currency_code).toLowerCase() !== CURRENCY
              ? { currency_code: CURRENCY }
              : {}),
            ...(!hasCountry ? { countries: [COUNTRY] } : {}),
            ...(missingProviders.length
              ? { payment_providers: [...existingProviders, ...missingProviders] }
              : {}),
          },
        },
      })
      logger.info("[jovy-commerce] región México reparada")
    }
    logger.info(`[jovy-commerce] región ${region.name} reutilizada`)
  }
  return region
}

async function ensureMexicoTaxRegion({
  tax,
  logger,
}: {
  tax: TaxService
  logger: Logger
}): Promise<void> {
  // Medusa normaliza country_code a minúsculas; comparar en minúsculas evita
  // crear una segunda región fiscal MX al repetir el seed.
  const taxRegions = await tax.listTaxRegions({}, { take: 1000, skip: 0 })
  const hasMexicoTaxRegion = taxRegions.some(
    (item) => String(item.country_code ?? "").toLowerCase() === COUNTRY.toLowerCase(),
  )
  if (!hasMexicoTaxRegion) {
    await tax.createTaxRegions({ country_code: COUNTRY, provider_id: "tp_system" })
    logger.info(`[jovy-commerce] región fiscal ${COUNTRY} creada`)
  }
}

async function ensureStockLocation({
  container,
  query,
  logger,
}: {
  container: ExecArgs["container"]
  query: QueryGraph
  logger: Logger
}): Promise<StockLocationRow> {
  const stockLocationRows = (await query.graph({
    entity: "stock_location",
    fields: [
      "id",
      "name",
      "metadata",
      "sales_channels.id",
      "fulfillment_providers.id",
      "fulfillment_sets.id",
    ],
    pagination: { take: 1000, skip: 0 },
  })).data as StockLocationRow[]
  let stockLocation = stockLocationRows.find(
    (location) =>
      location.metadata?.[LAB_LOCATION_METADATA_KEY] === true ||
      location.name === STOCK_LOCATION_NAME,
  )

  if (stockLocation && stockLocation.metadata?.[LAB_LOCATION_METADATA_KEY] !== true) {
    await updateStockLocationsWorkflow(container).run({
      input: {
        selector: { id: stockLocation.id },
        update: {
          metadata: {
            ...(stockLocation.metadata ?? {}),
            [LAB_LOCATION_METADATA_KEY]: true,
            jovy_lab: true,
            country_code: COUNTRY,
          },
        },
      },
    })
  }

  if (!stockLocation) {
    const { result } = (await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: STOCK_LOCATION_NAME,
            metadata: {
              [LAB_LOCATION_METADATA_KEY]: true,
              jovy_lab: true,
              country_code: COUNTRY,
            },
          },
        ],
      },
    })) as unknown as { result: Array<{ id: string; name: string }> }
    stockLocation = result[0]
    logger.info(`[jovy-commerce] ubicación mexicana creada: ${stockLocation.name}`)
  }
  return stockLocation
}

async function ensurePublishableKey({
  apiKeys,
  query,
  publishableKeyTitle,
}: {
  apiKeys: ApiKeyService
  query: QueryGraph
  publishableKeyTitle: string
}): Promise<PublishableKey> {
  const { data: apiKeyRows } = await query.graph({
    entity: "api_key",
    fields: ["id", "title", "type", "revoked_at", "sales_channels.id"],
    filters: { type: "publishable", title: publishableKeyTitle },
    pagination: { take: 100, skip: 0 },
  })
  const activeKeys = (apiKeyRows as PublishableKeyRow[]).filter(
    (key) => !key.revoked_at || new Date(key.revoked_at).getTime() > Date.now(),
  )
  if (activeKeys.length > 1) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      `Hay ${activeKeys.length} publishable keys activas con el título ${publishableKeyTitle}.`,
    )
  }

  return activeKeys[0] ?? await apiKeys.createApiKeys({
    title: publishableKeyTitle,
    type: ApiKeyType.PUBLISHABLE,
    created_by: "jovy-dev-bootstrap",
  })
}

async function ensureIdentityAndKeyLink({
  container,
  query,
  logger,
  publishableKey,
  link,
}: {
  container: ExecArgs["container"]
  query: QueryGraph
  logger: Logger
  publishableKey: PublishableKey
  link: LinkService
}): Promise<string> {
  // La identidad Jovy es explícita: variable validada o relación única e
  // inequívoca. Nunca se infiere por nombre ni por posición en la lista.
  const identity = await initializeJovyCommercialIdentity(
    container,
    query as never,
    {
      authorizeInit: process.env.JOVY_IDENTITY_INIT_AUTHORIZED === "1",
      configuredChannelId: process.env.JOVY_SALES_CHANNEL_ID?.trim() || undefined,
      jovyPublishableKeyId: publishableKey.id,
    },
  )
  const salesChannelId = identity.channelId
  logger.info(`[jovy-commerce] identidad Jovy ${identity.status}: ${salesChannelId}`)

  if ((await assertJovyKeyLink(query as never, publishableKey.id, salesChannelId)) === "unlinked") {
    await link.create({
      [Modules.API_KEY]: { publishable_key_id: publishableKey.id },
      [Modules.SALES_CHANNEL]: { sales_channel_id: salesChannelId },
    })
  }
  logger.info(`[jovy-commerce] publishable key ${publishableKey.redacted ?? publishableKey.id} lista para el canal`)
  return salesChannelId
}

async function ensureStockLocationBasics({
  container,
  stockLocation,
  salesChannelId,
}: {
  container: ExecArgs["container"]
  stockLocation: StockLocationRow
  salesChannelId: string
}): Promise<void> {
  if (!(stockLocation.sales_channels ?? []).some((channel) => channel?.id === salesChannelId)) {
    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: { id: stockLocation.id, add: [salesChannelId] },
    })
  }

  if (!(stockLocation.fulfillment_providers ?? []).some((provider) => provider?.id === "manual_manual")) {
    await createLinksWorkflow(container).run({
      input: [
        {
          [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
          [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
        },
      ],
    })
  }
}

async function ensureShippingProfile({
  container,
  query,
  logger,
}: {
  container: ExecArgs["container"]
  query: QueryGraph
  logger: Logger
}): Promise<{ id: string }> {
  const shippingProfileRows = (await query.graph({
    entity: "shipping_profile",
    fields: ["id", "name"],
    pagination: { take: 1000, skip: 0 },
  })).data as Array<{ id: string; name: string }>
  const configuredProfileId = process.env.JOVY_SHIPPING_PROFILE_ID
  let shippingProfile = configuredProfileId
    ? shippingProfileRows.find((profile) => profile.id === configuredProfileId)
    : shippingProfileRows.find((profile) => profile.name === "Default Shipping Profile") ??
      shippingProfileRows[0]
  if (!shippingProfile) {
    const { result } = await createShippingProfilesWorkflow(container).run({
      input: {
        data: [{ name: "Default Shipping Profile", type: "default" }],
      },
    })
    shippingProfile = result[0]
    logger.info("[jovy-commerce] shipping profile creado")
  }
  return shippingProfile
}

async function ensureFulfillmentSet({
  container,
  fulfillment,
  logger,
}: {
  container: ExecArgs["container"]
  fulfillment: FulfillmentService
  logger: Logger
}): Promise<FulfillmentSetRow> {
  const fulfillmentSets = await fulfillment.listFulfillmentSets({}, { take: 1000 })
  let fulfillmentSet = fulfillmentSets.find(
    (set) =>
      set.metadata?.[LAB_FULFILLMENT_METADATA_KEY] === true ||
      set.name === FULFILLMENT_SET_NAME,
  )
  if (!fulfillmentSet) {
    const { result } = (await createJovyLabFulfillmentSetWorkflow(container).run({
      input: {
        name: FULFILLMENT_SET_NAME,
        type: "shipping",
        service_zones: [
          {
            name: "Mexico",
            // La dirección del carrito usa ISO-2 en minúsculas; la zona debe
            // coincidir exactamente para que Medusa resuelva opciones de envío.
            geo_zones: [{ country_code: COUNTRY.toLowerCase(), type: "country" }],
          },
        ],
      },
    })) as unknown as { result: Array<{ id: string; name: string }> }
    fulfillmentSet = result[0]
    logger.info("[jovy-commerce] fulfillment set México creado")
  }

  if (fulfillmentSet.metadata?.[LAB_FULFILLMENT_METADATA_KEY] !== true) {
    await markJovyLabFulfillmentSetWorkflow(container).run({
      input: {
        id: fulfillmentSet.id,
        metadata: {
          ...(fulfillmentSet.metadata ?? {}),
          [LAB_FULFILLMENT_METADATA_KEY]: true,
          country_code: COUNTRY,
        },
      },
    })
    fulfillmentSet.metadata = {
      ...(fulfillmentSet.metadata ?? {}),
      [LAB_FULFILLMENT_METADATA_KEY]: true,
      country_code: COUNTRY,
    }
  }
  return fulfillmentSet
}

async function ensureStockLocationFulfillmentLink({
  container,
  stockLocation,
  fulfillmentSet,
}: {
  container: ExecArgs["container"]
  stockLocation: StockLocationRow
  fulfillmentSet: FulfillmentSetRow
}): Promise<void> {
  if (
    !(stockLocation.fulfillment_sets ?? []).some(
      (set) => set?.id === fulfillmentSet.id,
    )
  ) {
    await createLinksWorkflow(container).run({
      input: [
        {
          [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
          [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
        },
      ],
    })
  }
}

async function resolveServiceZoneId(
  query: QueryGraph,
  fulfillmentSet: FulfillmentSetRow,
): Promise<string> {
  const { data: fulfillmentSetRows } = await query.graph({
    entity: "fulfillment_set",
    fields: ["id", "service_zones.id"],
    filters: { id: fulfillmentSet.id },
  })
  const serviceZoneId = (
    fulfillmentSetRows[0] as { service_zones?: Array<{ id: string }> } | undefined
  )?.service_zones?.[0]?.id

  if (!serviceZoneId) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "El fulfillment set de México no tiene service zone.",
    )
  }
  return serviceZoneId
}

async function ensureShippingOptions({
  container,
  fulfillment,
  logger,
  serviceZoneId,
  shippingProfile,
}: {
  container: ExecArgs["container"]
  fulfillment: FulfillmentService
  logger: Logger
  serviceZoneId: string
  shippingProfile: { id: string }
}): Promise<void> {
  // El filtro por service_zone_id no está soportado por el servicio y devolvía
  // vacío, creando opciones duplicadas en cada ejecución. Se listan todas y se
  // comparan por código/nombre; las nuevas se crean en la zona de México.
  const existingOptions = await fulfillment.listShippingOptions(
    {},
    { take: 1000, skip: 0 },
  )
  const legacyNames: Record<string, string> = {
    "Envío estándar DEMO": "Envío estándar",
    "Envío express DEMO": "Envío express",
  }

  for (const existing of existingOptions) {
    const nextName = legacyNames[existing.name]
    if (!nextName) continue
    await updateShippingOptionsWorkflow(container).run({
      input: [{ id: existing.id, name: nextName }],
    })
    existing.name = nextName
    logger.info(`[jovy-commerce] opción de envío renombrada: ${nextName}`)
  }

  const options = [
    {
      name: "Envío estándar",
      code: "jovy-standard-demo",
      description: "Entrega de laboratorio. No representa una tarifa productiva.",
      amount: 99,
    },
    {
      name: "Envío express",
      code: "jovy-express-demo",
      description: "Entrega de laboratorio. No representa una tarifa productiva.",
      amount: 149,
    },
  ]

  for (const option of options) {
    if (
      existingOptions.some(
        (existing) =>
          existing.type?.code === option.code || existing.name === option.name,
      )
    ) continue
    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: option.name,
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: option.name,
            description: option.description,
            code: option.code,
          },
          prices: [{ currency_code: CURRENCY, amount: option.amount }],
          rules: [
            { attribute: "enabled_in_store", value: "true", operator: "eq" },
            { attribute: "is_return", value: "false", operator: "eq" },
          ],
        },
      ],
    })
    logger.info(`[jovy-commerce] opción de envío creada: ${option.name}`)
  }
}

async function runCommerceSeed({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
  const fulfillment = container.resolve(Modules.FULFILLMENT) as unknown as FulfillmentService
  const tax = container.resolve(Modules.TAX) as unknown as TaxService
  const apiKeys = container.resolve(Modules.API_KEY) as ApiKeyService
  const link = container.resolve(ContainerRegistrationKeys.LINK) as LinkService

  await ensureStoreCurrency({ container, query, logger })
  const region = await ensureRegion({ container, query, logger })
  await ensureMexicoTaxRegion({ tax, logger })

  const stockLocation = await ensureStockLocation({ container, query, logger })
  const publishableKeyTitle = "JovyCandy DEV storefront"
  const publishableKey = await ensurePublishableKey({
    apiKeys,
    query,
    publishableKeyTitle,
  })
  const salesChannelId = await ensureIdentityAndKeyLink({
    container,
    query,
    logger,
    publishableKey,
    link,
  })
  await ensureStockLocationBasics({ container, stockLocation, salesChannelId })

  const shippingProfile = await ensureShippingProfile({ container, query, logger })
  const fulfillmentSet = await ensureFulfillmentSet({ container, fulfillment, logger })
  await ensureStockLocationFulfillmentLink({
    container,
    stockLocation,
    fulfillmentSet,
  })

  const serviceZoneId = await resolveServiceZoneId(query, fulfillmentSet)
  await ensureShippingOptions({
    container,
    fulfillment,
    logger,
    serviceZoneId,
    shippingProfile,
  })

  logger.info(
    `[jovy-commerce] listo. Región ${region.name} (${region.currency_code}), envío manual y pago pp_system_default disponibles.`,
  )
}

export default async function seedCommerceLab({ container }: ExecArgs) {
  const locking = container.resolve(Modules.LOCKING) as {
    execute: <T>(
      key: string,
      job: () => Promise<T>,
      args?: { timeout?: number; expire?: number },
    ) => Promise<T>
  }
  await locking.execute(
    "jovy:seed:commerce-infrastructure",
    () => runCommerceSeed({ container } as ExecArgs),
    { timeout: 300, expire: 600 },
  )
}
