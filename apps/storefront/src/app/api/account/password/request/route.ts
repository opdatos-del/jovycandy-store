import { NextResponse } from "next/server"

import { requestCustomerPasswordReset } from "@/lib/medusa/customer"
import {
  AUTH_RATE_LIMIT_WINDOW_MS,
  assertSameOrigin,
  errorResponse,
  readJsonBody,
  requiredString,
  tooManyAttempts,
  ValidationError,
} from "@/lib/medusa/http"
import { clientAddress, consume } from "@/lib/security/rate-limit"

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const body = await readJsonBody(request)
    const email = requiredString(body?.email, "correo", 254).toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ValidationError("El correo no tiene un formato válido.")
    }

    const ip = clientAddress(request)
    const limit = consume(`account:password-request:${ip}:${email}`, 5, AUTH_RATE_LIMIT_WINDOW_MS)
    if (!limit.allowed) return tooManyAttempts(limit.retryAfter)

    await requestCustomerPasswordReset(email)
    // Misma respuesta exista o no la cuenta: no se enumera.
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
