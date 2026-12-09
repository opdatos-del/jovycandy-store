import { NextResponse } from "next/server"

import { attachCartOnLogin } from "@/lib/medusa/cart-session"
import {
  getCurrentCustomer,
  setCustomerToken,
  setPendingVerification,
} from "@/lib/medusa/customer-session"
import {
  registerCustomer,
  requestCustomerVerification,
} from "@/lib/medusa/customer"
import { assertSameOrigin, errorResponse, requiredString, ValidationError } from "@/lib/medusa/http"
import { clientAddress, consume, resetLimit } from "@/lib/security/rate-limit"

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
    const email = requiredString(body?.email, "correo", 254).toLowerCase()
    const password = requiredString(body?.password, "contraseña", 128)
    const firstName = requiredString(body?.first_name, "nombre", 80)
    const lastName = requiredString(body?.last_name, "apellidos", 120)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ValidationError("El correo no tiene un formato válido.")
    }
    if (password.length < 8) throw new ValidationError("La contraseña debe tener al menos 8 caracteres.")

    const ip = clientAddress(request)
    const accountKey = `account:register:${ip}:${email}`
    const ipKey = `account:register-ip:${ip}`
    const accountLimit = consume(accountKey, 5, ATTEMPT_WINDOW_MS)
    const ipLimit = consume(ipKey, 20, ATTEMPT_WINDOW_MS)
    if (!accountLimit.allowed || !ipLimit.allowed) {
      return tooManyAttempts(Math.max(accountLimit.retryAfter, ipLimit.retryAfter))
    }

    const result = await registerCustomer({
      email,
      password,
      first_name: firstName,
      last_name: lastName,
    })
    if (result.verificationRequired) {
      await requestCustomerVerification(
        result.token,
        result.verification?.entity_id ?? email,
        result.verification?.entity_type ?? "email",
      )
      await setPendingVerification({
        token: result.token,
        email,
        first_name: firstName,
        last_name: lastName,
      })
      resetLimit(accountKey)
      return NextResponse.json({ verificationRequired: true, email })
    }
    resetLimit(accountKey)
    await attachCartOnLogin(result.token)
    await setCustomerToken(result.token)
    const customer = await getCurrentCustomer()
    return NextResponse.json({ customer })
  } catch (error) {
    return errorResponse(error)
  }
}
