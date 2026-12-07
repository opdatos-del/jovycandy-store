import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Enlace de acceso a un pedido invitado.
 *
 * Medusa expone `GET /store/orders/:id` sin autenticación porque el ID opaco es
 * el mecanismo oficial. Para no depender solo de ese UUID, la tienda añade un
 * token HMAC firmado con el secreto comercial: posesión del enlace = acceso, con
 * caducidad. No contiene correo, importes ni datos personales.
 */

export const ORDER_ACCESS_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30

type Payload = { o: string; e: number }

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url")
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function createOrderAccessToken(
  orderId: string,
  secret: string,
  { now = Date.now(), maxAgeMs = ORDER_ACCESS_MAX_AGE_MS }: { now?: number; maxAgeMs?: number } = {},
) {
  if (!orderId.startsWith("order_")) throw new Error("Pedido inválido para el enlace de acceso.")
  const payload = Buffer.from(
    JSON.stringify({ o: orderId, e: now + maxAgeMs } satisfies Payload),
  ).toString("base64url")
  return `${payload}.${sign(payload, secret)}`
}

export function verifyOrderAccessToken(
  token: string | null | undefined,
  secret: string,
  now = Date.now(),
): string | null {
  if (!token) return null
  const [payload, signature, extra] = token.split(".")
  if (!payload || !signature || extra) return null
  if (!safeEqual(sign(payload, secret), signature)) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<Payload>
    if (typeof parsed.o !== "string" || !parsed.o.startsWith("order_")) return null
    if (typeof parsed.e !== "number" || !Number.isFinite(parsed.e) || parsed.e <= now) return null
    return parsed.o
  } catch {
    return null
  }
}

export function orderAccessPath(locale: string, orderId: string, token: string) {
  return `/${locale}/pedido/${encodeURIComponent(orderId)}?token=${encodeURIComponent(token)}`
}
