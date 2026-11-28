import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MathBN, Modules } from "@medusajs/framework/utils"
import { JOVY_CUSTOMER_SPACE_MODULE } from "@jovy/modules/jovy-customer-space"
import type CustomerSpaceService from "@jovy/modules/jovy-customer-space/service"

type VariantRow = {
  id: string
  title?: string | null
  sku?: string | null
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

type ChannelRow = { id: string; stock_locations?: Array<{ id: string }> }

/**
 * Revisa suscripciones pendientes y crea un aviso interno solo cuando la
 * disponibilidad autoritativa de Medusa pasa de cero a positiva.
 *
 * No reserva stock, no envía correo y no notifica si el producto sigue agotado.
 */
export async function reconcileRestockSubscriptions(container: MedusaContainer, limit = 200) {
  const service: CustomerSpaceService = container.resolve(JOVY_CUSTOMER_SPACE_MODULE)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const inventory = container.resolve(Modules.INVENTORY)
  const lock = container.resolve(Modules.LOCKING)

  const subscriptions = await service.listJovyRestockSubscriptions(
    { status: "pending" },
    { take: limit, order: { created_at: "ASC" } },
  )
  if (!subscriptions.length) return { checked: 0, notified: 0 }

  const variantIds = [...new Set(subscriptions.map((subscription) => subscription.variant_id))]
  const { data: variantData } = await query.graph({
    entity: "variant",
    fields: [
      "id", "title", "sku", "manage_inventory", "allow_backorder",
      "product.id", "product.title", "product.handle", "product.status", "product.sales_channels.id",
    ],
    filters: { id: variantIds },
  })
  const variants = new Map((variantData as VariantRow[]).map((variant) => [variant.id, variant]))

  const channelIds = [...new Set(
    subscriptions.map((subscription) => subscription.sales_channel_id).filter((id): id is string => Boolean(id)),
  )]
  const { data: channelData } = channelIds.length
    ? await query.graph({
        entity: "sales_channel",
        fields: ["id", "stock_locations.id"],
        filters: { id: channelIds },
      })
    : { data: [] }
  const channelLocations = new Map(
    (channelData as ChannelRow[]).map((channel) => [
      channel.id,
      (channel.stock_locations ?? []).map((location) => location.id),
    ]),
  )

  let notified = 0
  for (const subscription of subscriptions) {
    const variant = variants.get(subscription.variant_id)
    const product = variant?.product
    if (!variant || !product || product.status !== "published" || !variant.manage_inventory ||
        variant.allow_backorder || !variant.sku) continue
    if (subscription.sales_channel_id &&
        !product.sales_channels?.some(({ id }) => id === subscription.sales_channel_id)) continue

    const locationIds = subscription.sales_channel_id
      ? channelLocations.get(subscription.sales_channel_id) ?? []
      : []
    if (!locationIds.length) continue

    try {
      const [inventoryItem] = await inventory.listInventoryItems({ sku: variant.sku }, { take: 1 })
      if (!inventoryItem?.id) continue
      const available = await inventory.retrieveAvailableQuantity(inventoryItem.id, locationIds)
      if (!MathBN.gt(available, 0)) continue

      const created = await lock.execute(`jovy:restock:notice:${subscription.id}`, async () => {
        const [current] = await service.listJovyRestockSubscriptions({ id: subscription.id }, { take: 1 })
        if (!current || current.status !== "pending") return false
        const key = `restock:${subscription.id}`
        const [existing] = await service.listJovyCustomerNotices({ event_key: key }, { take: 1 })
        if (!existing) {
          await service.createJovyCustomerNotices({
            customer_id: subscription.customer_id,
            order_id: null,
            variant_id: subscription.variant_id,
            product_title: product.title ?? variant.title ?? "Producto",
            variant_title: variant.title ?? null,
            product_handle: product.handle ?? null,
            event_key: key,
            kind: "restock_available",
          })
        }
        await service.updateJovyRestockSubscriptions({
          id: subscription.id,
          status: "notified",
          notified_at: new Date(),
          episode_key: subscription.sales_channel_id
            ? `${subscription.variant_id}:${subscription.sales_channel_id}`
            : subscription.variant_id,
        })
        return true
      })
      if (created) notified += 1
    } catch {
      // Un fallo de inventario no debe impedir procesar las demás
      // suscripciones; la siguiente ejecución reintenta.
    }
  }

  return { checked: subscriptions.length, notified }
}
