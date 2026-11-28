import { NextResponse } from "next/server"

import { getCustomerToken } from "@/lib/medusa/customer-session"
import { listCustomerOrders } from "@/lib/medusa/customer"
import { errorResponse, ValidationError } from "@/lib/medusa/http"

export async function GET(request: Request) {
  try {
    const token = await getCustomerToken()
    if (!token) return NextResponse.json({ orders: [], count: 0, offset: 0, limit: 10 })
    const query = new URL(request.url).searchParams
    const offset = Number(query.get("offset") ?? 0)
    if (!Number.isInteger(offset) || offset < 0 || offset > 10_000) {
      throw new ValidationError("Página de pedidos inválida.")
    }
    const requestedLimit = Number(query.get("limit") ?? 10)
    if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 50) {
      throw new ValidationError("Tamaño de página inválido.")
    }
    return NextResponse.json(await listCustomerOrders(token, { offset, limit: requestedLimit }))
  } catch (error) {
    return errorResponse(error)
  }
}
