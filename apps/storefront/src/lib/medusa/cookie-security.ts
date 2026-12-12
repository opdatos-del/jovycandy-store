import "server-only"

import { headers } from "next/headers"

import { hasCommerceSigningSecret } from "./checkout-payment-contract"

export async function secureCommerceCookie() {
  // Demo LAN por HTTP: solo el modo demo explícito evita la cookie Secure.
  if (process.env.JOVY_DEMO_MODE === "true" && process.env.DEPLOYMENT_ENV === "development") {
    return false
  }

  return process.env.NODE_ENV === "production" ||
    (await headers()).get("x-forwarded-proto")?.split(",")[0]?.trim() === "https"
}

/**
 * Secreto compartido para firmar cookies y enlaces de pedido. No hay respaldo
 * local: un valor público permitiría forjar cookies y enlaces.
 */
export function commerceSigningSecret() {
  if (!hasCommerceSigningSecret(process.env)) {
    throw new Error("JOVY_COMMERCE_SECRET debe ser un secreto único de al menos 32 caracteres.")
  }
  return process.env.JOVY_COMMERCE_SECRET!.trim()
}
