import { NextResponse } from "next/server"

import { MEDUSA_BACKEND_URL, MEDUSA_PUBLISHABLE_API_KEY } from "@/lib/medusa/config"
import { assertSameOrigin, errorResponse } from "@/lib/medusa/http"

/**
 * Reenvía la solicitud de recuperación al backend para no exponer la URL
 * interna ni depender de CORS. La respuesta del backend es genérica.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const body = (await request.json().catch(() => null)) as
      | { order?: unknown; email?: unknown }
      | null
    if (
      !body ||
      typeof body.order !== "string" ||
      typeof body.email !== "string" ||
      !body.order.trim() ||
      !body.email.trim()
    ) {
      return NextResponse.json({ message: "La solicitud no es válida" }, { status: 400 })
    }

    const response = await fetch(`${MEDUSA_BACKEND_URL}/store/jovy/orders/recover`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "x-publishable-api-key": MEDUSA_PUBLISHABLE_API_KEY,
      },
      body: JSON.stringify({ order: body.order.trim(), email: body.email.trim() }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    })
    const payload = (await response.json().catch(() => null)) as
      | { accepted?: boolean; previewUrl?: string; message?: string }
      | null

    if (!response.ok) {
      return NextResponse.json(
        { message: payload?.message ?? "No se pudo procesar la solicitud" },
        { status: response.status },
      )
    }
    return NextResponse.json(payload ?? { accepted: true }, { status: 202 })
  } catch (error) {
    return errorResponse(error)
  }
}
