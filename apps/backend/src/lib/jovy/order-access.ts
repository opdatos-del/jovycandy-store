import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Verificación del enlace firmado de pedido invitado.
 *
 * El algoritmo debe coincidir con `apps/storefront/src/lib/commerce/order-access.ts`:
 * payload base64url `{ o: orderId, e: expiración }` y HMAC-SHA256 base64url.
 * No sustituye la autenticación de cliente: es una prueba de posesión del
 * enlace, con caducidad, para la ruta oficial `/store/orders/:id`.
 */

export const GUEST_ORDER_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 90

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url")
}

/**
 * Emite el mismo token que el storefront usa al confirmar el pedido. Se usa
 * para recuperar el enlace cuando el comprador lo perdió o cambió de equipo.
 */
export function createGuestOrderToken(
  orderId: string,
  secret: string,
  { now = Date.now(), maxAgeMs = GUEST_ORDER_MAX_AGE_MS } = {},
): string {
  if (!orderId.startsWith("order_")) {
    throw new Error("Pedido inválido para el enlace de acceso.")
  }
  const payload = Buffer.from(
    JSON.stringify({ o: orderId, e: now + maxAgeMs }),
  ).toString("base64url")
  return `${payload}.${sign(payload, secret)}`
}

export function verifyGuestOrderToken(
  token: string | null | undefined,
  orderId: string,
  secret: string,
  now = Date.now(),
): boolean {
  if (!token || !secret) return false
  const [payload, signature, extra] = token.split(".")
  if (!payload || !signature || extra) return false
  const expected = sign(payload, secret)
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

const PUBLIC_COMMERCE_SECRETS = new Set([
  "demo-only-commerce-secret-change-me-32b",
  "change-this-demo-commerce-secret-before-sharing",
  "jovy-local-commerce-dev-secret",
])

/**
 * Secreto compartido con el storefront. No hay respaldo local: un secreto
 * público permitiría forjar enlaces de pedido. Sin secreto, los enlaces se
 * desactivan (fail-closed).
 */
export function resolveGuestOrderSecret(
  environment: NodeJS.ProcessEnv = process.env,
): string | null {
  const secret = environment.JOVY_COMMERCE_SECRET?.trim()
  if (!secret || PUBLIC_COMMERCE_SECRETS.has(secret)) return null
  return secret
}
