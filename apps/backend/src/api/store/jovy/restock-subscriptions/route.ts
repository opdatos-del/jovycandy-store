import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { JOVY_CUSTOMER_SPACE_MODULE } from "@jovy/modules/jovy-customer-space"
import type CustomerSpaceService from "@jovy/modules/jovy-customer-space/service"
import type { RestockSubscriptionInput } from "./middlewares"

type VariantRow = {
  id: string
  title?: string | null
  manage_inventory?: boolean | null
  allow_backorder?: boolean | null
  product?: {
    id: string
    title?: string | null
    handle?: string | null
    status?: string | null
    sales_channels?: Array<{ id: string }>
  }
}

type SubscriptionDisplay = {
  product_title?: string | null
  variant_title?: string | null
  product_handle?: string | null
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const service: CustomerSpaceService = req.scope.resolve(JOVY_CUSTOMER_SPACE_MODULE)
  const subscriptions = await service.listJovyRestockSubscriptions(
    { customer_id: req.auth_context.actor_id, status: "pending" },
    { take: 50, order: { created_at: "DESC" } },
  )
  if (!subscriptions.length) return res.json({ subscriptions: [] })

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "variant",
    fields: ["id", "title", "product.title", "product.handle"],
    filters: { id: [...new Set(subscriptions.map((subscription) => subscription.variant_id))] },
  })
  const display = new Map(
    (data as VariantRow[]).map((variant) => [
      variant.id,
      {
        product_title: variant.product?.title ?? null,
        variant_title: variant.title ?? null,
        product_handle: variant.product?.handle ?? null,
      } satisfies SubscriptionDisplay,
    ]),
  )
  return res.json({
    subscriptions: subscriptions.map((subscription) => ({
      ...subscription,
      ...display.get(subscription.variant_id),
    })),
  })
}

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const service: CustomerSpaceService = req.scope.resolve(JOVY_CUSTOMER_SPACE_MODULE)
  const customerId = req.auth_context.actor_id
  const input = req.validatedBody as RestockSubscriptionInput
  const lock = req.scope.resolve(Modules.LOCKING)

  if (input.action === "cancel") {
    const [subscription] = await service.listJovyRestockSubscriptions(
      { id: input.id, customer_id: customerId },
      { take: 1 },
    )
    if (!subscription) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Suscripción no encontrada.")
    if (subscription.status === "pending") {
      await service.updateJovyRestockSubscriptions({ id: subscription.id, status: "canceled" })
    }
    return res.json({ id: subscription.id, status: "canceled" })
  }

  const channelIds = req.publishable_key_context?.sales_channel_ids ?? []
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "variant",
    fields: [
      "id", "title", "manage_inventory", "allow_backorder",
      "product.id", "product.title", "product.handle", "product.status", "product.sales_channels.id",
    ],
    filters: { id: input.variant_id },
  })
  const variant = data[0] as VariantRow | undefined
  if (!variant?.product || variant.product.status !== "published" ||
      !variant.product.sales_channels?.some(({ id }) => channelIds.includes(id))) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Presentación no disponible.")
  }
  if (!variant.manage_inventory || variant.allow_backorder) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Esta presentación no requiere aviso de reposición.")
  }

  const subscription = await lock.execute(`jovy:restock:${customerId}:${variant.id}`, async () => {
    const [existing] = await service.listJovyRestockSubscriptions(
      { customer_id: customerId, variant_id: variant.id, status: "pending" },
      { take: 1 },
    )
    if (existing) return existing
    return service.createJovyRestockSubscriptions({
      customer_id: customerId,
      variant_id: variant.id,
      sales_channel_id: channelIds[0] ?? null,
      status: "pending",
    })
  })

  return res.json({ subscription })
}
