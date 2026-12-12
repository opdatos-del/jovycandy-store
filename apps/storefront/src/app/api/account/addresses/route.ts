import { getCustomerToken, invalidateCustomerCache } from "@/lib/medusa/customer-session"
import { addCustomerAddress } from "@/lib/medusa/customer"
import { assertSameOrigin, errorResponse, parseCustomerAddress, privateJson } from "@/lib/medusa/http"

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const token = await getCustomerToken()
    if (!token) return privateJson({ message: "Inicia sesión para guardar direcciones." }, { status: 401 })
    const body = await request.json().catch(() => null)
    const address = parseCustomerAddress(body)
    const created = await addCustomerAddress(token, address)
    invalidateCustomerCache()
    return privateJson({ address: created })
  } catch (error) {
    return errorResponse(error)
  }
}
