import { NextResponse } from "next/server"

import {
  cancelRestock,
  getRestockSubscriptions,
  subscribeRestock,
} from "@/lib/medusa/customer"
import { getCustomerToken } from "@/lib/medusa/customer-session"
import { assertSameOrigin, errorResponse, requiredString } from "@/lib/medusa/http"

export async function GET() {
  try {
    const token = await getCustomerToken()
    if (!token) return NextResponse.json({ subscriptions: [] })
    return NextResponse.json(await getRestockSubscriptions(token))
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const token = await getCustomerToken()
    if (!token) return NextResponse.json({ message: "Inicia sesión para activar un aviso." }, { status: 401 })
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
    if (body?.action === "subscribe") {
      const variantId = requiredString(body.variant_id, "presentación", 80)
      if (!/^variant_[A-Za-z0-9]+$/.test(variantId)) {
        return NextResponse.json({ message: "Presentación inválida." }, { status: 400 })
      }
      return NextResponse.json(await subscribeRestock(token, variantId))
    }
    if (body?.action === "cancel") {
      const id = requiredString(body.id, "suscripción", 80)
      if (!/^jrs_[A-Za-z0-9]+$/.test(id)) {
        return NextResponse.json({ message: "Suscripción inválida." }, { status: 400 })
      }
      return NextResponse.json(await cancelRestock(token, id))
    }
    return NextResponse.json({ message: "Acción no válida." }, { status: 400 })
  } catch (error) {
    return errorResponse(error)
  }
}
