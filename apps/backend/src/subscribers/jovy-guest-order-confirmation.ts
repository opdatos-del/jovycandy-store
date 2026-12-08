import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

import { createGuestOrderToken, resolveGuestOrderSecret } from "@jovy/lib/jovy/order-access"
import { sendOrderConfirmationEmail } from "@jovy/lib/jovy/mailer"

type OrderRow = {
  id?: string
  display_id?: number | null
  email?: string | null
  total?: number | null
  currency_code?: string | null
  metadata?: Record<string, unknown> | null
}

function formatTotal(total: number | null | undefined, currency: string | null | undefined) {
  try {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: (currency ?? "mxn").toUpperCase(),
    }).format(total ?? 0)
  } catch {
    return `${total ?? 0} ${(currency ?? "mxn").toUpperCase()}`
  }
}

/**
 * Envía la confirmación del pedido con el enlace firmado de seguimiento, para
 * que el comprador invitado tenga el acceso en su correo aunque cierre la
 * pestaña. `metadata.jovy_confirmation_email_at` evita reenvíos si Medusa
 * vuelve a entregar el evento.
 */
export default async function guestOrderConfirmation({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  if (event.name !== "order.placed" || !event.data?.id) return
  const orderId = event.data.id

  setImmediate(() => {
    void (async () => {
      try {
        const query = container.resolve(ContainerRegistrationKeys.QUERY)
        const { data } = await query.graph({
          entity: "order",
          fields: ["id", "display_id", "email", "total", "currency_code", "metadata"],
          filters: { id: orderId },
        })
        const order = (data as OrderRow[])[0]
        if (!order?.id || !order.email) return
        if (order.metadata?.jovy_confirmation_email_at) return

        const secret = resolveGuestOrderSecret()
        if (!secret) {
          console.error("[order-email] JOVY_COMMERCE_SECRET no está configurado")
          return
        }

        // Se marca antes del envío para no duplicar correos en reintentos.
        const orderService = container.resolve(Modules.ORDER) as {
          updateOrders: (input: unknown) => Promise<unknown>
        }
        await orderService.updateOrders([
          {
            id: order.id,
            metadata: {
              ...(order.metadata ?? {}),
              jovy_confirmation_email_at: new Date().toISOString(),
            },
          },
        ])

        const storefront = (
          process.env.PUBLIC_STOREFRONT_URL ?? "http://localhost:3000"
        ).replace(/\/+$/, "")
        const token = createGuestOrderToken(order.id, secret)
        const link = `${storefront}/es/pedido/${encodeURIComponent(order.id)}?token=${encodeURIComponent(token)}`
        const result = await sendOrderConfirmationEmail({
          to: order.email,
          orderLabel: `#${order.display_id ?? ""}`.trim(),
          link,
          total: formatTotal(order.total, order.currency_code),
        })
        if (!result.delivered) {
          console.warn(`[order-email] confirmación no entregada para ${order.id} (${result.transport})`)
        }
      } catch (error) {
        console.error(
          `[order-email] no se pudo enviar la confirmación: ${error instanceof Error ? error.message : "error"}`,
        )
      }
    })()
  })
}

export const config: SubscriberConfig = {
  event: ["order.placed"],
  context: { subscriberId: "jovy-guest-order-confirmation" },
}
