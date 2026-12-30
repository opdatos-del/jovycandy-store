import type { CmsProduct, HomeContent } from "@/lib/cms/client"
import { getCustomerProductRating } from "@/lib/medusa/customer"
import type { ProductRatingPublicSummary } from "@/lib/medusa/product-rating-types"
import { StoreApiError, type CommerceProduct } from "@/lib/medusa/store"

import type { CatalogProduct, ViewableProduct } from "./product-card"

export function viewableProductsOf(products: CmsProduct[]): ViewableProduct[] {
  return products.filter(
    (item): item is ViewableProduct => Boolean(item.handle),
  )
}

export function relatedProductsFor(
  collection: ViewableProduct[],
  product: ViewableProduct,
): ViewableProduct[] {
  const relatedByFamily = collection.filter(
    (item) =>
      item.id !== product.id &&
      (item.family?.id === product.family?.id ||
        item.categoryKeys.some((key) => product.categoryKeys.includes(key))),
  )
  return (relatedByFamily.length
    ? relatedByFamily
    : collection.filter((item) => item.id !== product.id)
  ).slice(0, 4)
}

export function validRating(value: number | null): number | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
    ? value
    : null
}

export function ownRatingPromise(
  token: string | null,
  commerce: CommerceProduct | null,
): Promise<{ signedIn: boolean; rating: number | null }> {
  if (!token || !commerce) {
    return Promise.resolve({ signedIn: Boolean(token), rating: null })
  }
  return getCustomerProductRating(token, commerce.id, { timeoutMs: 2_000, retry: false })
    .then((result) => ({
      signedIn: true,
      rating: validRating(result.rating),
    }))
    .catch((error: unknown) => {
      if (error instanceof StoreApiError && error.status === 401) {
        return { signedIn: false, rating: null }
      }
      // Un fallo transitorio no convierte al cliente en invitado.
      return { signedIn: true, rating: null }
    })
}

export function productCategoryName(
  content: Pick<HomeContent, "categories">,
  product: ViewableProduct,
  commerce: CommerceProduct | null,
): string | null {
  return content.categories.find(
    (category) =>
      category.active &&
      (product.categoryKeys.includes(category.key) ||
        (category.medusaCategoryId &&
          commerce?.categories.some((item) => item.id === category.medusaCategoryId))),
  )?.name ??
    commerce?.categories[0]?.name ??
    null
}

export function catalogProductWith(
  product: ViewableProduct,
  commerce: CommerceProduct | null,
  summaries: Map<string, ProductRatingPublicSummary>,
): CatalogProduct {
  return {
    ...product,
    commerce,
    rating: commerce ? summaries.get(commerce.id) ?? null : null,
  }
}
