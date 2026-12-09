import { NextResponse } from "next/server"

import { confirmCustomerVerification } from "@/lib/medusa/customer"
import { clearPendingVerification } from "@/lib/medusa/customer-session"
import { assertSameOrigin, errorResponse, requiredString, ValidationError } from "@/lib/medusa/http"
import { clientAddress, consume } from "@/lib/security/rate-limit"

const ATTEMPT_WINDOW_MS = 10 * 60_000

function tooManyAttempts(retryAfter: number) {
  return NextResponse.json(
    { message: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  )
}

/**
 * Confirma el correo desde el enlace del botón del correo. El token es el
 * mismo código de un solo uso que genera Medusa; no se confirma en el GET para
 * evitar que un escáner de enlaces lo consuma antes que la persona.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
    const token = requiredString(body?.token, "código", 200).trim()
    if (!/^[A-Za-z0-9_-]{20,200}$/.test(token)) {
      throw new ValidationError("El enlace de verificación no es válido.")
    }

    const ip = clientAddress(request)
    const limit = consume(`account:verification-link:${ip}`, 10, ATTEMPT_WINDOW_MS)
    if (!limit.allowed) return tooManyAttempts(limit.retryAfter)

    await confirmCustomerVerification(token)
    // Si el enlace se abrió en el mismo navegador del registro, ya no hace
    // falta el token pendiente para pegar el código.
    await clearPendingVerification()
    return NextResponse.json({ verified: true })
  } catch (error) {
    return errorResponse(error)
  }
}
