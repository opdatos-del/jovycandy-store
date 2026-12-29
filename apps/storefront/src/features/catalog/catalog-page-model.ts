import { belongsToCategory } from "@/lib/commerce/category-membership"
import type { CatalogFilterState } from "@/lib/commerce/catalog-url"
import {
  catalogPresentationLabels,
  matchesPresentation,
} from "@/lib/commerce/product-presentations"
import type { Locale } from "@/lib/i18n"

import type { CatalogProduct } from "./product-card"

export type CatalogCategory = {
  key: string
  name: string
  description: string | null
  medusaCategoryId: string | null
}

export const PAGE_SIZE = 12

export const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()

export const unique = (values: Array<string | null | undefined>) =>
  [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
    a.localeCompare(b, "es"),
  )

// Conserva la posición del catálogo al ir a un producto y regresar, sin
// depender de que el navegador recuerde el scroll entre rutas de Next.
export const catalogScrollKey = (search: string) =>
  `jovy:catalog-scroll:${window.location.pathname}${search ? `?${search}` : ""}`

export const readCatalogScroll = (key: string) => {
  try {
    const raw = window.sessionStorage.getItem(key)
    if (raw === null) return null
    const value = Number(raw)
    return Number.isFinite(value) && value >= 0 ? value : null
  } catch {
    return null
  }
}

export const writeCatalogScroll = (key: string, top: number) => {
  try {
    window.sessionStorage.setItem(key, String(top))
  } catch {
    // sessionStorage puede no estar disponible en modo restringido.
  }
}

function searchHaystack(product: CatalogProduct, categoryNamesByKey?: Map<string, string>) {
  return normalize(
    [
      product.title,
      product.family?.name,
      product.gramaje,
      ...(product.commerce?.categories.map((category) => category.name) ?? []),
      ...catalogPresentationLabels(product.commerce, product.gramaje),
      ...product.certifications,
      ...product.categoryKeys.map((key) => categoryNamesByKey?.get(key) ?? key),
    ]
      .filter(Boolean)
      .join(" "),
  )
}

function matchesQuery(
  product: CatalogProduct,
  filters: CatalogFilterState,
  categoryNamesByKey?: Map<string, string>,
) {
  if (!filters.query) return true
  return searchHaystack(product, categoryNamesByKey).includes(normalize(filters.query))
}

function matchesFamily(product: CatalogProduct, filters: CatalogFilterState, skip?: string) {
  return skip === "family" || !filters.family || product.family?.name === filters.family
}

function matchesGramaje(product: CatalogProduct, filters: CatalogFilterState, skip?: string) {
  return skip === "gramaje" || !filters.gramaje ||
    matchesPresentation(product.commerce, filters.gramaje, product.gramaje)
}

function matchesCertification(product: CatalogProduct, filters: CatalogFilterState, skip?: string) {
  return skip === "certification" || !filters.certification ||
    product.certifications.includes(filters.certification)
}

function matchesMode(product: CatalogProduct, filters: CatalogFilterState, skip?: string) {
  return skip === "mode" || filters.mode === "ALL" || product.commercialMode === filters.mode
}

export function matchesFilters(
  product: CatalogProduct,
  filters: CatalogFilterState,
  skip?: "family" | "gramaje" | "certification" | "mode",
  categoryNamesByKey?: Map<string, string>,
) {
  if (!matchesQuery(product, filters, categoryNamesByKey)) return false
  if (!matchesFamily(product, filters, skip)) return false
  if (!matchesGramaje(product, filters, skip)) return false
  if (!matchesCertification(product, filters, skip)) return false
  if (!matchesMode(product, filters, skip)) return false
  if (filters.onlyNew && !product.isNew) return false
  return true
}

export function productCountLabel(locale: Locale, count: number) {
  if (locale === "es") return count === 1 ? "1 producto" : `${count} productos`
  return count === 1 ? "1 product" : `${count} products`
}

export function showingProductsLabel(template: string, pageStart: number, visibleCount: number) {
  return template
    .replace("{{from}}", String(visibleCount ? pageStart + 1 : 0))
    .replace("{{to}}", String(Math.min(pageStart + PAGE_SIZE, visibleCount)))
    .replace("{{total}}", String(visibleCount))
}

export function filtersButtonLabel(base: string, activeCount: number) {
  return `${base}${activeCount ? ` (${activeCount})` : ""}`
}

export function heroImageFor(product: CatalogProduct | null) {
  return product ? (product.commerce?.thumbnail ?? product.thumbnail ?? null) : null
}

export function categoryCountsFor(
  categories: CatalogCategory[],
  allProducts: CatalogProduct[],
  filters: CatalogFilterState,
  categoryNamesByKey: Map<string, string>,
) {
  return Object.fromEntries(
    categories.map((category) => [
      category.key,
      allProducts.filter(
        (product) =>
          belongsToCategory(product, category) &&
          matchesFilters(product, filters, undefined, categoryNamesByKey),
      ).length,
    ]),
  ) as Record<string, number>
}
