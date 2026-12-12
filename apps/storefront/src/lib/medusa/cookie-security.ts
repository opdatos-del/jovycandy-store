import "server-only"

import { headers } from "next/headers"

import { hasCommerceSigningSecret } from "./checkout-payment-contract"

export async function secureCommerceCookie() {
  // Demo LAN por HTTP: `DEPLOYMENT_ENV=development` evita la cookie Secure,
  // que el navegador descartaría y perdería el carrito al navegar.
  if (process.env.DEPLOYMENT_ENV === "development") return false

  return process.env.NODE_ENV === "production" ||
    (await headers()).get("x-forwarded-proto")?.split(",")[0]?.trim() === "https"
}

/**
 * Secreto compartido para firmar cookies y enlaces de pedido. En producción es
 * obligatorio; en desarrollo local se usa un valor fijo solo si no hay uno.
 */
export function commerceSigningSecret() {
  if (process.env.JOVY_STRIPE_SANDBOX_ENABLED === "true" && !hasCommerceSigningSecret(process.env)) {
    throw new Error("Stripe sandbox exige un JOVY_COMMERCE_SECRET único.")
  }
  const secret = process.env.JOVY_COMMERCE_SECRET
  if (secret) return secret
  if (process.env.NODE_ENV === "production") {
    throw new Error("JOVY_COMMERCE_SECRET es obligatorio en producción.")
  }
  return "jovy-local-commerce-dev-secret"
}
