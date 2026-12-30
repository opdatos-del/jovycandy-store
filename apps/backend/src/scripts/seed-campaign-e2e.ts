/**
 * Preparación exclusiva del E2E aislado de campañas.
 *
 * - infraestructura comercial de laboratorio;
 * - catálogo Jovy de laboratorio;
 * - usuario administrador con rol superadmin;
 * - publishable key ligada al canal.
 *
 * No crea la campaña: el E2E la configura por la API Admin, igual que un
 * administrador real. La base es efímera y la destruye el runner.
 */
import type { ExecArgs } from "@medusajs/framework/types"
import {
  ApiKeyType,
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"
import { JOVY_SEED_PRODUCTS } from "@jovy/lib/jovy/catalog-seed"
import { resolveJovyChannel } from "@jovy/lib/jovy/commercial-channel"
import { JOVY_AUTHZ_MODULE } from "@jovy/modules/jovy-authz"
import seedJovyCatalog from "@jovy/scripts/seed-jovy-catalog"
import seedCommerceLab from "@jovy/scripts/seed-commerce-lab"

type QueryGraph = {
  graph: (input: {
    entity: string
    fields: string[]
    filters?: Record<string, unknown>
    pagination?: { take: number; skip: number }
  }) => Promise<{ data: unknown[] }>
}

type CampaignE2EKeyRow = {
  id: string
  title: string
  revoked_at?: string | Date | null
  token?: string | null
  sales_channels?: Array<{ id?: string | null } | null> | null
}

type ApiKeyModule = {
  createApiKeys: (input: {
    title: string
    type: ApiKeyType
    created_by: string
  }) => Promise<{ id: string; token?: string | null }>
}

async function resolveCampaignProduct(query: QueryGraph, handle: string) {
  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "title",
      "variants.id",
      "variants.sku",
      "variants.price_set.prices.amount",
      "variants.price_set.prices.currency_code",
    ],
    filters: { handle },
    pagination: { take: 1, skip: 0 },
  })
  const product = products[0] as
    | {
        id: string
        handle: string
        title?: string | null
        variants?: Array<{
          id: string
          sku?: string | null
          price_set?: {
            prices?: Array<{ amount?: number | null; currency_code?: string | null }> | null
          } | null
        }> | null
      }
    | undefined
  const variant = product?.variants?.[0]
  const baseAmount = variant?.price_set?.prices?.find(
    (price) => String(price.currency_code).toLowerCase() === "mxn",
  )?.amount
  if (!product || !variant || typeof baseAmount !== "number") {
    throw new Error("No se pudo resolver el producto de laboratorio del E2E.")
  }
  return { product, variant, baseAmount }
}

async function ensureCampaignKey(
  query: QueryGraph,
  apiKeyModule: ApiKeyModule,
  keyTitle: string,
) {
  // Recuperación determinista: título explícito + vínculo al canal Jovy, sin
  // depender del orden de la lista. Reejecutar el seed no crea otra key.
  const { data: keyRows } = await query.graph({
    entity: "api_key",
    fields: ["id", "title", "type", "revoked_at", "token", "sales_channels.id"],
    filters: { type: "publishable", title: keyTitle },
    pagination: { take: 10, skip: 0 },
  })
  const activeKeys = (keyRows as CampaignE2EKeyRow[]).filter(
    (item) => !item.revoked_at || new Date(item.revoked_at).getTime() > Date.now(),
  )
  if (activeKeys.length > 1) {
    throw new Error(`Hay ${activeKeys.length} publishable keys activas con el título ${keyTitle}.`)
  }
  const existingKey = activeKeys[0]
  const key = existingKey ?? await apiKeyModule.createApiKeys({
    title: keyTitle,
    type: ApiKeyType.PUBLISHABLE,
    created_by: "e2e-campaign",
  })
  if (!key.token) {
    throw new Error("La publishable key del E2E no tiene token utilizable.")
  }
  return { key, existingKey, token: key.token }
}

async function ensureCampaignAdmin(container: ExecArgs["container"]) {
  const email = process.env.JOVY_E2E_ADMIN_EMAIL ?? "e2e.campaign@jovy.test"
  const password = process.env.JOVY_E2E_ADMIN_PASSWORD ?? "E2E-Campaign-1234"
  const auth = container.resolve(Modules.AUTH)
  const users = container.resolve(Modules.USER)

  const registration = await auth.register("emailpass", {
    body: { email, password },
    protocol: "https",
  })
  if (!registration.authIdentity) {
    throw new Error("No se pudo crear la identidad del administrador E2E.")
  }
  const user = await users.createUsers({
    email,
    first_name: "E2E",
    last_name: "Campaign",
  })
  await auth.updateAuthIdentities({
    id: registration.authIdentity.id,
    app_metadata: { user_id: user.id },
  })

  const authz = container.resolve(JOVY_AUTHZ_MODULE) as {
    ensureSystemRoles: () => Promise<void>
    assignBootstrapSuperadmin: (input: {
      userId: string
      mode: "bootstrap"
    }) => Promise<unknown>
  }
  await authz.ensureSystemRoles()
  await authz.assignBootstrapSuperadmin({ userId: user.id, mode: "bootstrap" })
  return { email, password }
}

export default async function seedCampaignE2E({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph

  await seedCommerceLab({ container, args: [] } as ExecArgs)
  await seedJovyCatalog({ container, args: [] } as ExecArgs)

  // La identidad Jovy ya quedó persistida por `seedCommerceLab`; el E2E debe
  // usar ese canal aunque la base tenga otros canales (por ejemplo, el demo
  // inicial de Medusa). `channels[0]` dependía del orden de la consulta.
  const salesChannelId = await resolveJovyChannel(query)
  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
    filters: { id: salesChannelId },
  })
  const channel = channels[0] as { id: string; name?: string } | undefined
  if (!channel) throw new Error("No hay sales channel Jovy para el E2E.")

  const handle = JOVY_SEED_PRODUCTS[0]?.handle
  if (!handle) throw new Error("El catálogo de laboratorio no tiene producto inicial.")

  const { product, variant, baseAmount } = await resolveCampaignProduct(query, handle)

  const apiKeyModule = container.resolve(Modules.API_KEY) as ApiKeyModule
  const keyTitle = "Jovy E2E campaign"
  const { key, existingKey, token } = await ensureCampaignKey(query, apiKeyModule, keyTitle)
  const link = container.resolve(ContainerRegistrationKeys.LINK) as {
    create: (payload: Record<string, unknown>) => Promise<unknown>
  }
  const linkedToChannel = (existingKey?.sales_channels ?? []).some(
    (candidate) => candidate?.id === channel.id,
  )
  if (!linkedToChannel) {
    await link.create({
      [Modules.API_KEY]: { publishable_key_id: key.id },
      [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
    })
  }

  const { email, password } = await ensureCampaignAdmin(container)

  const marker = {
    email,
    password,
    publishableKey: token,
    salesChannelId: channel.id,
    product: {
      id: product.id,
      handle: product.handle,
      title: product.title ?? "",
      variantId: variant.id,
      sku: variant.sku ?? null,
      baseAmount,
    },
  }
  process.stdout.write(`\nJOVY_E2E_SEED ${JSON.stringify(marker)}\n`)
}
