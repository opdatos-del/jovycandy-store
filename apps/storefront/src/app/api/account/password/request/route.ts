import { NextResponse } from "next/server"

import { requestCustomerPasswordReset } from "@/lib/medusa/customer"
import { assertSameOrigin, errorResponse, requiredString, ValidationError } from "@/lib/medusa/http"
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
    const email = requiredString(body?.email, "correo", 254).toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ValidationError("El correo no tiene un formato válido.")
    }

    const ip = clientAddress(request)
    const limit = consume(`account:password-request:${ip}:${email}`, 5, ATTEMPT_WINDOW_MS)
    if (!limit.allowed) return tooManyAttempts(limit.retryAfter)

    await requestCustomerPasswordReset(email)
    // Misma respuesta exista o no la cuenta: no se enumera.
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
