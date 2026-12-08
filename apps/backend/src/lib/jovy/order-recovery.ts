import { z } from "zod"

/**
 * Reconstrucción del enlace de seguimiento para compras como invitado.
 *
 * El comprador puede identificar su pedido con el folio visible (#8) o con el
 * ID opaco, y debe demostrar posesión del correo usado en la compra. La
 * respuesta del endpoint es siempre genérica para no revelar si el pedido
 * existe ni si el correo coincide.
 */

export type OrderReference =
  | { kind: "id"; id: string }
  | { kind: "display"; displayId: number }

export const publicOrderRecoverySchema = z.object({
  order: z.string().trim().min(1).max(64),
  email: z.string().trim().email().max(254),
})

/** Acepta `#8`, `8`, espacios y el ID opaco `order_...`. */
export function parseOrderReference(value: string): OrderReference | null {
  const normalized = value.trim().replace(/^#/, "")
  if (/^order_[A-Za-z0-9]+$/.test(normalized)) {
    return { kind: "id", id: normalized }
  }
  if (/^\d{1,9}$/.test(normalized)) {
    const displayId = Number(normalized)
    return displayId > 0 ? { kind: "display", displayId } : null
  }
  return null
}

/** Comparación sin distinguir mayúsculas ni espacios accidentales. */
export function emailsMatch(
  left: string | null | undefined,
  right: string | null | undefined,
): boolean {
  if (!left || !right) return false
  return left.trim().toLowerCase() === right.trim().toLowerCase()
}

/**
 * Límite de recuperación en memoria, por proceso. Frena el abuso del envío de
 * correos; antes de producción hace falta un almacén compartido.
 */
type Window = { count: number; resetAt: number }

const windows = new Map<string, Window>()
const IP_WINDOW_MS = 15 * 60 * 1_000
const IP_MAX_REQUESTS = 3
const ORDER_COOLDOWN_MS = 60 * 1_000

export type RecoveryLimit =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number }

function consume(key: string, windowMs: number, max: number, now: number): RecoveryLimit {
  const current = windows.get(key)
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true }
  }
  if (current.count >= max) {
    return { allowed: false, retryAfterSeconds: Math.ceil((current.resetAt - now) / 1_000) }
  }
  current.count += 1
  return { allowed: true }
}

export function consumeOrderRecovery(
  ip: string,
  orderKey: string,
  now = Date.now(),
): RecoveryLimit {
  for (const [key, value] of windows) {
    if (value.resetAt <= now) windows.delete(key)
  }
  const byOrder = consume(`order:${orderKey}`, ORDER_COOLDOWN_MS, 1, now)
  if (!byOrder.allowed) return byOrder
  return consume(`ip:${ip}`, IP_WINDOW_MS, IP_MAX_REQUESTS, now)
}

export const orderRecoveryLimit = {
  ipMaxRequests: IP_MAX_REQUESTS,
  ipWindowMs: IP_WINDOW_MS,
  orderCooldownMs: ORDER_COOLDOWN_MS,
}
