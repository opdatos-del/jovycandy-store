import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Verificación del enlace firmado de pedido invitado.
 *
 * El algoritmo debe coincidir con `apps/storefront/src/lib/commerce/order-access.ts`:
 * payload base64url `{ o: orderId, e: expiración }` y HMAC-SHA256 base64url.
 * No sustituye la autenticación de cliente: es una prueba de posesión del
 * enlace, con caducidad, para la ruta oficial `/store/orders/:id`.
 */
export function verifyGuestOrderToken(
  token: string | null | undefined,
  orderId: string,
  secret: string,
  now = Date.now(),
): boolean {
  if (!token || !secret) return false
  const [payload, signature, extra] = token.split(".")
  if (!payload || !signature || extra) return false
  const expected = createHmac("sha256", secret).update(payload).digest("base64url")
  const left = Buffer.from(expected)
  const right = Buffer.from(signature)
  if (left.length !== right.length || !timingSafeEqual(left, right)) return false
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      o?: unknown
      e?: unknown
    }
    return (
      parsed.o === orderId &&
      typeof parsed.e === "number" &&
      Number.isFinite(parsed.e) &&
      parsed.e > now
    )
  } catch {
    return false
  }
}
