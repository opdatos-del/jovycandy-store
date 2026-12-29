import { formatRatingAverage } from "@/lib/commerce/product-rating"
import { responsiveSrcSet } from "@/lib/images"
import type { Dictionary } from "@/lib/i18n"
import type { CatalogProduct } from "./product-card"

export function resolveCardImage(product: CatalogProduct) {
  const thumbnail = product.commerce?.thumbnail
  if (thumbnail && thumbnail.startsWith("/assets/catalog/products/")) {
    return thumbnail.replace(/\.webp$/, "-640.webp")
  }
  return thumbnail ?? product.thumbnail
}

export function resolveCardSrcSet(product: CatalogProduct) {
  const thumbnail = product.commerce?.thumbnail
  return thumbnail?.startsWith("/assets/catalog/products/")
    ? responsiveSrcSet(thumbnail, [400, 640])
    : undefined
}

export function resolveRatingDisplay(product: CatalogProduct, dictionary: Dictionary) {
  const rating = product.rating && product.rating.count > 0 ? product.rating : null
  if (!rating) return { rating: null, average: "", label: "" }
  const average = formatRatingAverage(rating.average)
  const label = rating.count === 1
    ? dictionary.catalog.ratingSummaryAriaOne.replace("{{average}}", average)
    : dictionary.catalog.ratingSummaryAria
      .replace("{{average}}", average)
      .replace("{{count}}", String(rating.count))
  return { rating, average, label }
}

export function resolveQuickAddLabel(added: boolean, productTitle: string, dictionary: Dictionary) {
  return added
    ? dictionary.catalog.quickAddedLabel.replace("{{title}}", productTitle)
    : dictionary.catalog.quickAddLabel.replace("{{title}}", productTitle)
}
