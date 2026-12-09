import { NextResponse } from "next/server"

import { attachCartOnLogin } from "@/lib/medusa/cart-session"
import {
  getCurrentCustomer,
  setCustomerToken,
} from "@/lib/medusa/customer-session"
import {
  loginCustomer,
  notifyPasswordChanged,
  updateCustomerPassword,
} from "@/lib/medusa/customer"
import { StoreApiError } from "@/lib/medusa/store"
import { assertSameOrigin, errorResponse, requiredString, ValidationError } from "@/lib/medusa/http"
import { clientAddress, consume } from "@/lib/security/rate-limit"

const ATTEMPT_WINDOW_MS = 10 * 60_000
const RESET_TOKEN_PATTERN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/

function tooManyAttempts(retryAfter: number) {
  return NextResponse.json(
    { message: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  )
}

/**
 * El token de restablecimiento lo firma Medusa y solo sirve una vez. Se lee el
 * correo de su payload para volver a iniciar sesión después del cambio; la
 * autorización real la hizo Medusa al aceptar el token.
 */
function emailFromResetToken(token: string) {
  const part = token.split(".")[1]
  if (!part) return null
  try {
    const payload = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as {
      entity_id?: unknown
    }
    return typeof payload.entity_id === "string" ? payload.entity_id : null
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
    const token = requiredString(body?.token, "enlace", 4000).trim()
    if (!RESET_TOKEN_PATTERN.test(token)) {
      throw new ValidationError("El enlace no es válido o ya venció. Solicita uno nuevo.")
    }
    const password = requiredString(body?.password, "contraseña", 128)
    if (password.length < 8) {
      throw new ValidationError("La contraseña debe tener al menos 8 caracteres.")
    }

    const ip = clientAddress(request)
    const limit = consume(`account:password-reset:${ip}`, 10, ATTEMPT_WINDOW_MS)
    if (!limit.allowed) return tooManyAttempts(limit.retryAfter)

    try {
      await updateCustomerPassword(token, password)
    } catch (error) {
      if (error instanceof StoreApiError && [400, 401, 403].includes(error.status)) {
        throw new ValidationError("El enlace no es válido o ya venció. Solicita uno nuevo.")
      }
      throw error
    }

    // Tras el cambio se intenta abrir sesión; si falla, el cambio ya se hizo y
    // la persona puede entrar manualmente.
    const email = emailFromResetToken(token)
    if (email) {
      try {
        const login = await loginCustomer(email, password)
        if (!login.verificationRequired) {
          await attachCartOnLogin(login.token)
          await setCustomerToken(login.token)
          await notifyPasswordChanged(login.token).catch(() => null)
          const customer = await getCurrentCustomer()
          return NextResponse.json({ ok: true, customer })
        }
      } catch {
        // Sin sesión automática; el restablecimiento ya quedó aplicado.
      }
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
