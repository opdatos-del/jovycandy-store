import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { Modules } from "@medusajs/framework/utils"
import { JOVY_CUSTOMER_SPACE_MODULE } from "@jovy/modules/jovy-customer-space"
import type CustomerSpaceService from "@jovy/modules/jovy-customer-space/service"

type OrderRow = { id?: string; customer_id?: string | null }

export default async function customerOrderNotice({ event, container }: SubscriberArgs<{ id: string }>) {
  if (!event.data?.id) return
  if (event.name !== "order.placed" && event.name !== "order.canceled") return
  const orderId = event.data.id
  const kind = event.name === "order.placed" ? "order_placed" : "order_canceled"

  setImmediate(() => {
    void (async () => {
      try {
        const orderService = container.resolve(Modules.ORDER) as {
          listOrders: (filters: Record<string, unknown>, config?: unknown) => Promise<OrderRow[]>
        }
        const [order] = await orderService.listOrders(
          { id: orderId },
          { take: 1, select: ["id", "customer_id"] },
        )
        if (!order?.customer_id) return
        const customerService = container.resolve(Modules.CUSTOMER) as {
          retrieveCustomer: (id: string) => Promise<{ has_account?: boolean } | null>
        }
        const customer = await customerService.retrieveCustomer(order.customer_id)
        if (!customer?.has_account) return

        const service = container.resolve(JOVY_CUSTOMER_SPACE_MODULE) as CustomerSpaceService
        const key = `${kind}:${orderId}`
        const [existing] = await service.listJovyCustomerNotices({ event_key: key }, { take: 1 })
        if (existing) return
        try {
          await service.createJovyCustomerNotices({
            customer_id: order.customer_id,
            order_id: orderId,
            event_key: key,
            kind,
          })
        } catch (error) {
          const [recorded] = await service.listJovyCustomerNotices({ event_key: key }, { take: 1 })
          if (!recorded) throw error
        }
      } catch (error) {
        console.error(`[jovy-notice] no se pudo registrar ${kind}: ${error instanceof Error ? error.message : "error"}`)
      }
    })()
  })
}

export const config: SubscriberConfig = {
  event: ["order.placed", "order.canceled"],
  context: { subscriberId: "jovy-customer-order-notice" },
}
