import { NextResponse } from "next/server"
import { getHomeContentFresh } from "@/lib/cms/client"

import {
  getCommerceProduct,
  getMexicoRegion,
  listCommerceProducts,
  type CommerceProduct,
} from "@/lib/medusa/store"

const HANDLE = /^[a-z0-9][a-z0-9-]{0,119}$/i

type Alternative = {
  id: string
  handle: string
  title: string
  thumbnail: string | null
  price: number
  currencyCode: string
  variantTitle: string
}

function availableVariant(product: CommerceProduct) {
  return product.variants.find((variant) => {
    if (variant.price === null) return false
    if (!variant.manageInventory || variant.allowBackorder) return true
    return variant.inventoryQuantity === null || variant.inventoryQuantity > 0
  }) ?? null
}

/**
 * Alternativas reales para una presentación agotada.
 *
 * Solo considera productos publicados y visibles en el canal de venta de la
 * petición (la Store API ya aplica región y canal), con colección o categoría
 * compartida. No inventa equivalencias ni sustituye líneas automáticamente.
 */
export async function GET(request: Request) {
  const handle = new URL(request.url).searchParams.get("handle")?.trim() ?? ""
  if (!HANDLE.test(handle)) {
    return NextResponse.json({ message: "Producto inválido." }, { status: 400 })
  }

  try {
    const region = await getMexicoRegion()
    if (!region) return NextResponse.json({ alternatives: [] })
    const [product, products, content] = await Promise.all([
      getCommerceProduct(handle, region.id),
      listCommerceProducts(region.id),
      getHomeContentFresh("es", false),
    ])
    if (!content.productsAvailable) return NextResponse.json({ alternatives: [] })
    const allowed = new Set(content.products
      .filter((item) => item.commercialMode === "SELLABLE" && item.productId)
      .map((item) => item.productId))
    if (!product || !allowed.has(product.id)) return NextResponse.json({ alternatives: [] })

    const categoryIds = new Set(product.categories.map((category) => category.id))
    const scored = products
      .filter((candidate) => candidate.id !== product.id && allowed.has(candidate.id))
      .map((candidate) => {
        const sameCollection = Boolean(
          product.collection?.id && candidate.collection?.id === product.collection.id,
        )
        const sharedCategories = candidate.categories.filter((category) => categoryIds.has(category.id)).length
        const variant = availableVariant(candidate)
        return {
          candidate,
          variant,
          score: (sameCollection ? 3 : 0) + sharedCategories,
        }
      })
      .filter((entry) => entry.variant && entry.score > 0)
      .sort((a, b) => b.score - a.score || a.candidate.title.localeCompare(b.candidate.title))
      .slice(0, 4)

    const alternatives: Alternative[] = scored.map(({ candidate, variant }) => ({
      id: candidate.id,
      handle: candidate.handle,
      title: candidate.title,
      thumbnail: candidate.thumbnail,
      price: variant?.price ?? 0,
      currencyCode: variant?.currencyCode ?? "mxn",
      variantTitle: variant?.title ?? "",
    }))
    return NextResponse.json({ alternatives })
  } catch {
    return NextResponse.json({ alternatives: [] })
  }
}
