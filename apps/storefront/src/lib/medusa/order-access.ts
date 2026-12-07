import "server-only"

import { verifyOrderAccessToken } from "@/lib/commerce/order-access"

import { commerceSigningSecret } from "./cookie-security"

/** Solo acepta un token vigente emitido exactamente para ese pedido. */
export function verifyGuestOrderAccess(token: string | null | undefined, orderId: string) {
  const authorized = verifyOrderAccessToken(token, commerceSigningSecret())
  return authorized && authorized === orderId ? authorized : null
}
