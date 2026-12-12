import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

import { sanitizeGuestOrder } from "@jovy/lib/jovy/guest-order-payload"

type RequestWithAuth = MedusaRequest & {
  auth_context?: { actor_id?: string | null }
}

/**
 * El acceso invitado se autoriza por token, pero la respuesta de Medusa incluye
 * relaciones internas (payment_collections, metadata, raw_*). Para un actor sin
 * sesión de cliente se reemplaza `res.json` por una proyección pública.
 *
 * Los clientes autenticados conservan su contrato de cuenta; el Admin no pasa
 * por esta ruta.
 */
export function sanitizeGuestOrderResponse(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
) {
  const actorId = (req as RequestWithAuth).auth_context?.actor_id
  if (actorId) return next()

  const originalJson = res.json.bind(res)
  res.json = ((body: unknown) => {
    if (body && typeof body === "object" && "order" in body) {
      const payload = body as { order?: unknown }
      return originalJson({ ...payload, order: sanitizeGuestOrder(payload.order) })
    }
    return originalJson(body)
  }) as typeof res.json
  return next()
}
