import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

import { verifyGuestOrderToken } from "@jovy/lib/jovy/order-access"

/**
 * Campos mínimos para el enlace invitado: estado, importes y líneas. Sin
 * correo, teléfono, direcciones ni datos de pago del proveedor.
 */
const GUEST_SAFE_ROOTS = new Set([
  "id",
  "status",
  "display_id",
  "total",
  "currency_code",
  "created_at",
  "summary",
  "payment_status",
  "fulfillment_status",
  "shipping_total",
  "discount_total",
  "items",
])

function isGuestSafeField(field: string) {
  const root = field.replace(/^[+*]+/, "").split(".")[0]
  return GUEST_SAFE_ROOTS.has(root)
}

function guestSecret() {
  const secret = process.env.JOVY_COMMERCE_SECRET?.trim()
  if (secret) return secret
  if (process.env.NODE_ENV === "production") return null
  return "jovy-local-commerce-dev-secret"
}

/**
 * Autoriza `/store/orders/:id` por cliente titular o, para invitados, por un
 * enlace firmado y caducable. El token nunca se registra en logs.
 */
export async function ensureOwnedStoreOrder(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction,
) {
  const orderId = req.params.id
  const actorId = (
    req as MedusaRequest & { auth_context?: { actor_id?: string | null } }
  ).auth_context?.actor_id

  if (actorId) {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data: [order] } = await query.graph({
      entity: "order",
      fields: ["id"],
      filters: { id: orderId, customer_id: actorId, is_draft_order: false },
    })
    if (!order) return next(new MedusaError(MedusaError.Types.NOT_FOUND, "Pedido no encontrado."))
    return next()
  }

  const header = req.headers["x-order-access-token"]
  const token = Array.isArray(header) ? header[0] : header
  const secret = guestSecret()
  if (!secret || !verifyGuestOrderToken(token, orderId, secret)) {
    // Mismo 404 que un pedido inexistente: no se confirma si el ID existe.
    return next(new MedusaError(MedusaError.Types.NOT_FOUND, "Pedido no encontrado."))
  }

  const current = req.queryConfig?.fields
  const requested = Array.isArray(current)
    ? current
    : String(current ?? "").split(",").filter(Boolean)
  const safe = requested.filter(isGuestSafeField)
  req.queryConfig.fields = safe.length
    ? safe
    : [
        "id",
        "status",
        "display_id",
        "total",
        "currency_code",
        "created_at",
        "*items",
        "payment_status",
        "fulfillment_status",
      ]
  return next()
}
