import "server-only"

import { cookies } from "next/headers"

import { getCustomer, type Customer } from "./customer"
import { StoreApiError } from "./store"
import { secureCommerceCookie } from "./cookie-security"

export const CUSTOMER_COOKIE = "jovy_customer_token"
export const VERIFICATION_COOKIE = "jovy_verification"
const MAX_AGE = 60 * 60 * 24 * 7
const VERIFICATION_MAX_AGE = 15 * 60
const CUSTOMER_CACHE_TTL_MS = 30_000
const customerCache = new Map<string, { customer: Customer; expires: number }>()

export type PendingVerification = {
  token: string
  email: string
  first_name?: string
  last_name?: string
}

export function invalidateCustomerCache() {
  customerCache.clear()
}

export async function getCustomerToken() {
  return (await cookies()).get(CUSTOMER_COOKIE)?.value ?? null
}

export async function setCustomerToken(token: string) {
  customerCache.clear()
  const jar = await cookies()
  jar.delete(VERIFICATION_COOKIE)
  jar.set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await secureCommerceCookie(),
    path: "/",
    maxAge: MAX_AGE,
  })
}

export async function clearCustomerToken() {
  customerCache.clear()
  const jar = await cookies()
  jar.delete(CUSTOMER_COOKIE)
  jar.delete(VERIFICATION_COOKIE)
}

/**
 * Guarda el token sin actor y el correo mientras se confirma el OTP. Caduca
 * pronto y nunca sustituye la cookie de sesión.
 */
export async function setPendingVerification(pending: PendingVerification) {
  ;(await cookies()).set(VERIFICATION_COOKIE, JSON.stringify(pending), {
    httpOnly: true,
    sameSite: "lax",
    secure: await secureCommerceCookie(),
    path: "/",
    maxAge: VERIFICATION_MAX_AGE,
  })
}

export async function getPendingVerification(): Promise<PendingVerification | null> {
  const raw = (await cookies()).get(VERIFICATION_COOKIE)?.value
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<PendingVerification>
    if (typeof parsed.token === "string" && typeof parsed.email === "string") {
      return {
        token: parsed.token,
        email: parsed.email,
        first_name: typeof parsed.first_name === "string" ? parsed.first_name : undefined,
        last_name: typeof parsed.last_name === "string" ? parsed.last_name : undefined,
      }
    }
  } catch {
    // Cookie corrupta o de una versión anterior: se ignora.
  }
  return null
}

export async function clearPendingVerification() {
  ;(await cookies()).delete(VERIFICATION_COOKIE)
}

export async function getCurrentCustomer(): Promise<Customer | null> {
  const token = await getCustomerToken()
  if (!token) return null
  const cached = customerCache.get(token)
  if (cached && cached.expires > Date.now()) return cached.customer
  try {
    const customer = await getCustomer(token)
    if (!customer) return null
    customerCache.set(token, { customer, expires: Date.now() + CUSTOMER_CACHE_TTL_MS })
    return customer
  } catch (error) {
    if (error instanceof StoreApiError && error.status === 401) {
      customerCache.delete(token)
      await clearCustomerToken()
      return null
    }
    // Un timeout transitorio no demuestra que la sesión sea inválida; se
    // conserva el último cliente verificado para no expulsar al usuario.
    return cached?.customer ?? null
  }
}
