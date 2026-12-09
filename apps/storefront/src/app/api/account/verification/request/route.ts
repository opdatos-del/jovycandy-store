import { NextResponse } from "next/server"

import { requestCustomerVerification } from "@/lib/medusa/customer"
import { getPendingVerification } from "@/lib/medusa/customer-session"
import { assertSameOrigin, errorResponse, ValidationError } from "@/lib/medusa/http"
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
    const pending = await getPendingVerification()
    if (!pending) {
      throw new ValidationError("Tu verificación expiró. Vuelve a iniciar sesión.")
    }

    const ip = clientAddress(request)
    const limit = consume(`account:verification-request:${ip}:${pending.email}`, 5, ATTEMPT_WINDOW_MS)
    if (!limit.allowed) return tooManyAttempts(limit.retryAfter)

    await requestCustomerVerification(pending.token, pending.email)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
