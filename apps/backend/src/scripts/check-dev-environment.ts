/**
 * Verificación de solo lectura del entorno DEV.
 *
 *   pnpm --dir apps/backend bootstrap:check
 *
 * No migra, no siembra, no modifica stock ni pedidos. Comprueba identidad de la
 * base, infraestructura comercial y datos mínimos. Falla con código distinto de
 * cero si el entorno no está listo.
 */
import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"

import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"
import { JOVY_PRODUCT_EDITORIAL_MODULE } from "@jovy/modules/jovy-product-editorial"
import { checkJovyBootstrapIdentity } from "@jovy/lib/jovy/commercial-channel"
import { inspectSecretConfiguration } from "@jovy/lib/jovy/dev-environment"

type QueryGraph = {
  graph: (input: {
    entity: string
    fields: string[]
    filters?: Record<string, unknown>
    pagination?: { take: number; skip: number }
  }) => Promise<{ data: Array<Record<string, unknown>> }>
}

type CountService = {
  listAndCountProductFamilies?: (
    filters?: unknown,
    config?: unknown,
  ) => Promise<[unknown[], number]>
  listProductFamilies?: (
    filters?: unknown,
    config?: unknown,
  ) => Promise<Array<{ card_preset?: string | null }>>
  listAndCountProductEditorials?: (
    filters?: unknown,
    config?: unknown,
  ) => Promise<[unknown[], number]>
}

type Check = {
  name: string
  ok: boolean
  detail: string
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"])
const FORBIDDEN_DATABASES = ["jovycandy_medusa_proto", "jovycandy_ecommerce_proto"]

export function readDeploymentEnvironment() {
  return (
    process.env.DEPLOYMENT_ENV ??
    (process.env.NODE_ENV === "production" ? "production" : "development")
  )
}

export function inspectDatabaseUrl(raw: string | undefined) {
  if (!raw) {
    return { ok: false, detail: "DATABASE_URL no está definida", database: null }
  }
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return { ok: false, detail: "DATABASE_URL no es una URL válida", database: null }
  }
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""))
  const host = url.hostname.toLowerCase()
  const port = Number(url.port || "5432")
  const problems: string[] = []
  if (!LOOPBACK_HOSTS.has(host)) problems.push("el host no es loopback")
  if (!Number.isInteger(port) || port < 1 || port > 65535) problems.push("el puerto no es válido")
  if (!database) problems.push("falta el nombre de la base")
  if (FORBIDDEN_DATABASES.includes(database)) problems.push("la base es histórica/prohibida")
  return {
    ok: problems.length === 0,
    detail: problems.length
      ? problems.join("; ")
      : `${host}:${port}/${database}`,
    database: { host, port, name: database },
  }
}

type AddCheck = (name: string, ok: boolean, detail: string, critical?: boolean) => void

async function checkStore(query: QueryGraph, add: AddCheck): Promise<void> {
  const { data: stores } = await query.graph({
    entity: "store",
    fields: ["id", "supported_currencies.currency_code"],
    pagination: { take: 1, skip: 0 },
  })
  const store = stores[0]
  const currencies = Array.isArray(store?.supported_currencies)
    ? (store.supported_currencies as Array<{ currency_code?: string | null }>)
        .map((item) => String(item.currency_code ?? "").toLowerCase())
    : []
  add("store", Boolean(store?.id), store?.id ? `store ${String(store.id)}` : "sin store")
  add("currency-mxn", currencies.includes("mxn"), `monedas: ${currencies.join(", ") || "ninguna"}`)
}

async function checkRegion(query: QueryGraph, add: AddCheck): Promise<void> {
  const { data: regions } = await query.graph({
    entity: "region",
    fields: [
      "id",
      "name",
      "currency_code",
      "countries.iso_2",
      "payment_providers.id",
    ],
    pagination: { take: 100, skip: 0 },
  })
  const region = (regions as Array<Record<string, any>>).find((item) => {
    const countries = Array.isArray(item.countries) ? item.countries : []
    return (
      String(item.currency_code ?? "").toLowerCase() === "mxn" &&
      countries.some((country) => String(country?.iso_2 ?? "").toUpperCase() === "MX")
    )
  })
  add(
    "region-mx-mxn",
    Boolean(region?.id),
    region?.id ? `${String(region.name)} (${String(region.id)})` : "sin región México/MXN",
  )
  const providers = Array.isArray(region?.payment_providers)
    ? (region.payment_providers as Array<{ id?: string | null }>).map((item) =>
        String(item.id ?? ""),
      )
    : []
  add(
    "payment-provider",
    providers.some((id) => ["pp_system_default", "pp_stripe_stripe"].includes(id)),
    providers.length ? providers.join(", ") : "la región no tiene proveedor de pago",
  )
}

function checkPublishableKey(
  apiKeys: Array<Record<string, unknown>>,
  channelIds: Set<string>,
  now: number,
  add: AddCheck,
): void {
  const linkedPublishableKey = (apiKeys as Array<{
    id: string
    title?: string | null
    type?: string | null
    revoked_at?: string | Date | null
    sales_channels?: Array<{ id?: string } | null> | null
  }>).find((key) => {
    const revokedAt = key.revoked_at ? new Date(key.revoked_at).getTime() : null
    return (
      key.type === "publishable" &&
      (revokedAt === null || revokedAt > now) &&
      (key.sales_channels ?? []).some((channel) => channel?.id && channelIds.has(channel.id))
    )
  })
  add(
    "publishable-key",
    Boolean(linkedPublishableKey),
    linkedPublishableKey
      ? `${linkedPublishableKey.title ?? "Publishable key"} (${linkedPublishableKey.id}) ligada a un canal`
      : "sin publishable key activa ligada a un canal",
  )
}

async function checkJovyIdentity(
  query: QueryGraph,
  apiKeys: Array<Record<string, unknown>>,
  now: number,
  add: AddCheck,
): Promise<void> {
  // El título es la configuración histórica de este bootstrap; nunca se usa
  // para deducir la identidad del canal comercial.
  const jovyKeys = (apiKeys as Array<{
    id: string
    title?: string | null
    revoked_at?: string | Date | null
  }>).filter((key) =>
    key.title === "JovyCandy DEV storefront" &&
    (!key.revoked_at || new Date(key.revoked_at).getTime() > now),
  )
  try {
    if (jovyKeys.length !== 1) {
      throw new Error("Se requiere exactamente una publishable key Jovy activa.")
    }
    const channel = await checkJovyBootstrapIdentity(
      query,
      jovyKeys[0].id,
      process.env.JOVY_SALES_CHANNEL_ID || undefined,
    )
    add("jovy-commercial-identity", true, `canal ${channel}; asociación inequívoca`)
  } catch (error) {
    add("jovy-commercial-identity", false, error instanceof Error ? error.message : "identidad inválida")
  }
}

async function checkLabLocation(
  query: QueryGraph,
  add: AddCheck,
): Promise<Record<string, any> | undefined> {
  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name", "metadata"],
    pagination: { take: 100, skip: 0 },
  })
  const labLocation = (locations as Array<Record<string, any>>).find(
    (item) =>
      item.metadata?.jovy_lab_stock_location === true ||
      item.name === "Jovy México Laboratorio",
  )
  add(
    "lab-location",
    Boolean(labLocation?.id),
    labLocation?.id ? String(labLocation.name) : "sin ubicación de laboratorio",
  )
  return labLocation
}

async function checkShippingOptions(query: QueryGraph, add: AddCheck): Promise<void> {
  const { data: shippingOptions } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "name"],
    pagination: { take: 100, skip: 0 },
  })
  add(
    "shipping-options",
    shippingOptions.length > 0,
    `${shippingOptions.length} opción(es)`,
  )
  const shippingNames = shippingOptions.map((option) => String(option.name ?? ""))
  const duplicateShippingNames = [
    ...new Set(
      shippingNames.filter(
        (name, index) => name && shippingNames.indexOf(name) !== index,
      ),
    ),
  ]
  add(
    "shipping-options-unique",
    duplicateShippingNames.length === 0,
    duplicateShippingNames.length
      ? `duplicadas: ${duplicateShippingNames.join(", ")}`
      : "sin nombres duplicados",
    false,
  )
}

async function checkCatalogue(
  query: QueryGraph,
  catalogue: CountService,
  editorial: CountService,
  labLocation: Record<string, any> | undefined,
  add: AddCheck,
): Promise<void> {
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { status: "published" },
    pagination: { take: 1_000, skip: 0 },
  })
  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: ["id", "manage_inventory", "product.status"],
    pagination: { take: 1_000, skip: 0 },
  })
  const variantRows = variants as Array<{
    manage_inventory?: boolean | null
    product?: { status?: string | null } | null
  }>
  // Solo importan las variantes publicadas: los demos en borrador no deben
  // exigir niveles de inventario en un catálogo vendible.
  const managedVariants = variantRows.filter(
    (variant) =>
      variant.manage_inventory && variant.product?.status === "published",
  ).length
  add(
    "published-products",
    products.length > 0,
    `${products.length}${products.length === 1_000 ? "+" : ""} publicados`,
  )
  add("variants", variants.length > 0, `${variants.length}${variants.length === 1_000 ? "+" : ""} variantes`)

  let inventoryLevels: Array<Record<string, unknown>> = []
  if (typeof labLocation?.id === "string") {
    const { data } = await query.graph({
      entity: "inventory_level",
      fields: ["id", "stocked_quantity", "reserved_quantity", "location_id"],
      filters: { location_id: labLocation.id },
      pagination: { take: 1_000, skip: 0 },
    })
    inventoryLevels = data
  }
  const stocked = inventoryLevels.reduce(
    (total, level) => total + Number(level.stocked_quantity ?? 0),
    0,
  )
  const reserved = inventoryLevels.reduce(
    (total, level) => total + Number(level.reserved_quantity ?? 0),
    0,
  )
  // Un catálogo de laboratorio puede venderse con variantes que no gestionan
  // inventario (`manage_inventory:false` + backorder). En ese caso la ausencia
  // de niveles no es un entorno incompleto; solo es crítico si alguna variante
  // sí depende de inventario.
  add(
    "inventory",
    inventoryLevels.length > 0 || managedVariants === 0,
    `${inventoryLevels.length} nivel(es), ${stocked} en existencia, ${reserved} reservadas; ` +
      `${managedVariants} variante(s) gestionan inventario`,
  )

  const [, familyCount] = catalogue.listAndCountProductFamilies
    ? await catalogue.listAndCountProductFamilies({}, { take: 1, skip: 0 })
    : [[], 0]
  add("product-families", familyCount > 0, `${familyCount} familia(s)`)

  const [, editorialCount] = editorial.listAndCountProductEditorials
    ? await editorial.listAndCountProductEditorials({}, { take: 1, skip: 0 })
    : [[], 0]
  add("product-editorials", editorialCount > 0, `${editorialCount} ficha(s) editorial(es)`)

  const families = catalogue.listProductFamilies
    ? await catalogue.listProductFamilies({}, { take: 1_000, skip: 0 })
    : []
  const ringsFamilies = families.filter((family) => family.card_preset === "jovy-gummies")
  add(
    "rings-preset",
    ringsFamilies.length > 0,
    ringsFamilies.length
      ? `${ringsFamilies.length} familia(s) con jovy-gummies`
      : "sin preset Rings; ejecutar seed:card-hover si se requiere",
    false,
  )
}

export default async function checkDevEnvironment({ container }: ExecArgs) {
  const deployment = readDeploymentEnvironment()

  const checks: Check[] = []
  const issues: string[] = []
  const add: AddCheck = (name, ok, detail, critical = true) => {
    checks.push({ name, ok, detail })
    if (!ok && critical) issues.push(`${name}: ${detail}`)
  }

  add("deployment", deployment === "development", `DEPLOYMENT_ENV=${deployment}`)
  const database = inspectDatabaseUrl(process.env.DATABASE_URL)
  add("database-url", database.ok, database.detail)
  const secrets = inspectSecretConfiguration(process.env)
  add("secrets-distinct", secrets.ok, secrets.detail)

  // La conectividad se comprueba antes de consultar entidades: si PostgreSQL
  // no responde, el error debe nombrar la base configurada y no volcar la URL.
  const databaseTarget = database.database
    ? `${database.database.host}:${database.database.port}/${database.database.name}`
    : "base configurada"
  let databaseReachable = false
  try {
    const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION) as {
      raw: (statement: string) => Promise<unknown>
    }
    await pg.raw("select 1")
    databaseReachable = true
    add("database-connectivity", true, `consulta OK en ${databaseTarget}`)
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code ?? "")
        : ""
    add(
      "database-connectivity",
      false,
      `${databaseTarget} no responde${code ? ` (${code})` : ""}`,
    )
  }

  if (!databaseReachable) {
    const result = {
      ok: false,
      deployment,
      database: database.database,
      checks,
      issues,
    }
    console.log(JSON.stringify(result, null, 2))
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Entorno DEV incompleto: ${issues.join("; ")}`,
    )
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
  const catalogue = container.resolve(JOVY_CATALOGUE_MODULE) as CountService
  const editorial = container.resolve(JOVY_PRODUCT_EDITORIAL_MODULE) as CountService

  await checkStore(query, add)
  await checkRegion(query, add)

  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
    pagination: { take: 100, skip: 0 },
  })
  add("sales-channel", channels.length > 0, `${channels.length} canal(es)`)

  const { data: apiKeys } = await query.graph({
    entity: "api_key",
    fields: ["id", "title", "type", "revoked_at", "sales_channels.id"],
    filters: { type: "publishable" },
    pagination: { take: 1000, skip: 0 },
  })
  const channelIds = new Set(
    (channels as Array<{ id: string }>).map((channel) => channel.id),
  )
  const now = Date.now()
  checkPublishableKey(apiKeys, channelIds, now, add)
  await checkJovyIdentity(query, apiKeys, now, add)
  const labLocation = await checkLabLocation(query, add)
  await checkShippingOptions(query, add)
  await checkCatalogue(query, catalogue, editorial, labLocation, add)

  const result = {
    ok: issues.length === 0,
    deployment,
    database: database.database,
    checks,
    issues,
  }
  console.log(JSON.stringify(result, null, 2))

  if (issues.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Entorno DEV incompleto: ${issues.join("; ")}`,
    )
  }
}
