import { NextResponse } from "next/server"

import { attachCartOnLogin } from "@/lib/medusa/cart-session"
import { confirmCustomerVerification, loginCustomer } from "@/lib/medusa/customer"
import {
  clearCustomerToken,
  clearPendingVerification,
  getCurrentCustomer,
  getPendingVerification,
  setCustomerToken,
} from "@/lib/medusa/customer-session"
import {
  assertSameOrigin,
  errorResponse,
  optionalString,
  requiredString,
  ValidationError,
} from "@/lib/medusa/http"
import { clientAddress, consume } from "@/lib/security/rate-limit"

const ATTEMPT_WINDOW_MS = 10 * 60_000

function tooManyAttempts(retryAfter: number) {
  return NextResponse.json(
    { message: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  )
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
    const code = requiredString(body?.code, "código", 200).trim()
    if (!/^[A-Za-z0-9_-]{20,200}$/.test(code)) {
      throw new ValidationError("Escribe el código que recibiste por correo.")
    }
    const password = optionalString(body?.password, 128)
    const pending = await getPendingVerification()
    if (!pending) {
      throw new ValidationError("Tu verificación expiró. Vuelve a iniciar sesión.")
    }

    const ip = clientAddress(request)
    const limit = consume(`account:verification-confirm:${ip}:${pending.email}`, 10, ATTEMPT_WINDOW_MS)
    if (!limit.allowed) return tooManyAttempts(limit.retryAfter)

    await confirmCustomerVerification(pending.token, code)

    // Sin la contraseña (por ejemplo tras recargar la página) no se puede
    // abrir sesión: el correo ya quedó verificado y se pide iniciar sesión.
    if (!password) {
      await clearPendingVerification()
      return NextResponse.json({
        verified: true,
        loginRequired: true,
        email: pending.email,
      })
    }

    let login
    try {
      login = await loginCustomer(pending.email, password)
    } catch {
      await clearPendingVerification()
      return NextResponse.json({
        verified: true,
        loginRequired: true,
        email: pending.email,
      })
    }
    if (login.verificationRequired) {
      await clearPendingVerification()
      return NextResponse.json({
        verified: true,
        loginRequired: true,
        email: pending.email,
      })
    }

    await attachCartOnLogin(login.token)
    await setCustomerToken(login.token)
    const customer = await getCurrentCustomer()
    if (!customer) {
      await clearCustomerToken()
      return NextResponse.json({
        verified: true,
        loginRequired: true,
        email: pending.email,
      })
    }
    return NextResponse.json({ customer })
  } catch (error) {
    return errorResponse(error)
  }
}
