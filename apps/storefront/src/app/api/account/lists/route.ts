import { getOrCreateCart } from "@/lib/medusa/cart-session"
import { changeCustomerList, enrichCustomerLists, getCustomerLists } from "@/lib/medusa/customer"
import { getCustomerToken } from "@/lib/medusa/customer-session"
import { assertSameOrigin, errorResponse, privateJson, requiredString } from "@/lib/medusa/http"
import { addStoreCartItem, canReorderVariant, getMexicoRegion } from "@/lib/medusa/store"

export async function GET(request: Request) {
  try {
    const token = await getCustomerToken()
    if (!token) return privateJson({ message: "Inicia sesión para ver tus listas." }, { status: 401 })
    // `summary=1` devuelve las listas sin precios ni disponibilidad para el
    // selector del producto: basta con saber en qué listas está la presentación.
    const summary = new URL(request.url).searchParams.get("summary") === "1"
    const { lists } = await getCustomerLists(token)
    if (summary) return privateJson({ lists })
    // Una lectura no crea carrito ni depende de leer uno: usa la región MXN
    // estable y cacheada para calcular precios.
    const region = await getMexicoRegion().catch(() => null)
    return privateJson({ lists: await enrichCustomerLists(lists, region?.id ?? null) })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const token = await getCustomerToken()
    if (!token) return privateJson({ message: "Inicia sesión para guardar productos." }, { status: 401 })
    const input = await request.json().catch(() => null)
    if (input?.action !== "move") return privateJson(await changeCustomerList(token, input))

    const listId = requiredString(input.list_id, "lista", 80)
    const itemId = requiredString(input.item_id, "artículo", 80)
    const { lists } = await getCustomerLists(token)
    const item = lists.find(({ id }) => id === listId)?.items.find(({ id }) => id === itemId)
    if (!item) return privateJson({ message: "Artículo no encontrado." }, { status: 404 })
    const cart = await getOrCreateCart()
    if (!item.variant || !(await canReorderVariant(cart, item.variant.product.id, item.variant.id, 1))) {
      return privateJson({ message: "Esta presentación no está disponible." }, { status: 409 })
    }
    await addStoreCartItem(cart.id, item.variant.id, 1)
    // Si falla el segundo paso, informamos que ya se agregó; nunca se reintenta el alta.
    const removed = await changeCustomerList(token, { action: "remove", list_id: listId, item_id: itemId })
      .then(() => true, () => false)
    return privateJson({ id: itemId, removed })
  } catch (error) {
    return errorResponse(error)
  }
}
