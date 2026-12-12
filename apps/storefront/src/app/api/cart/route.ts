import { getCart, getOrCreateCart } from "@/lib/medusa/cart-session"
import { assertSameOrigin, errorResponse, privateJson } from "@/lib/medusa/http"
import { enrichStoreCartAvailability } from "@/lib/medusa/store"

export async function GET() {
  try {
    const cart = await getCart()
    return privateJson({ cart: cart ? await enrichStoreCartAvailability(cart) : null })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const cart = await getOrCreateCart()
    return privateJson({ cart: await enrichStoreCartAvailability(cart) })
  } catch (error) {
    return errorResponse(error)
  }
}
