export const PRODUCT_RATING_PAGE_SIZES = [10, 20, 50] as const
export type ProductRatingPageSize = (typeof PRODUCT_RATING_PAGE_SIZES)[number]
export const PRODUCT_RATING_PAGE_SIZE: ProductRatingPageSize = 20
export const PRODUCT_ID_PATTERN = /^prod_[A-Za-z0-9]+$/

export type ProductRatingDistributionKey = "1" | "2" | "3" | "4" | "5"
export type ProductRatingDistribution = Record<ProductRatingDistributionKey, number>

export type ProductRatingOverview = {
  average: number | null
  count: number
  distribution: ProductRatingDistribution
}

export type ProductRatingGlobalSummary = ProductRatingOverview & {
  products_count: number
}

export type ProductRatingProductSummary = ProductRatingOverview & {
  product_id: string
}

export type ProductRatingProduct = {
  id: string
  title: string | null
  handle: string | null
  thumbnail: string | null
}

export type ProductRatingCustomer = {
  id: string
  email: string | null
  first_name: string | null
  last_name: string | null
}

export type ProductRatingRow = {
  id: string
  product_id: string
  product: ProductRatingProduct | null
  product_missing: boolean
  customer: ProductRatingCustomer
  rating: number
  created_at: string | null
  updated_at: string | null
}

export type ProductRatingsResponse = {
  ratings: ProductRatingRow[]
  count: number
  limit: number
  offset: number
  summary: ProductRatingGlobalSummary
  product_summary?: ProductRatingProductSummary
}

export const RATING_FILTER_OPTIONS = [
  { value: "", label: "Todas" },
  { value: "5", label: "5 estrellas" },
  { value: "4", label: "4 estrellas" },
  { value: "3", label: "3 estrellas" },
  { value: "2", label: "2 estrellas" },
  { value: "1", label: "1 estrella" },
] as const

const DISTRIBUTION_DISPLAY_ORDER: ProductRatingDistributionKey[] = ["5", "4", "3", "2", "1"]

export function normalizeProductRatingPageSize(value: number | undefined): ProductRatingPageSize {
  return (PRODUCT_RATING_PAGE_SIZES as readonly number[]).includes(value ?? -1)
    ? (value as ProductRatingPageSize)
    : PRODUCT_RATING_PAGE_SIZE
}

export function productRatingListParams(query: {
  productId?: string
  rating?: string | number
  q?: string
  dateFrom?: string
  dateTo?: string
  limit?: number
  offset?: number
}) {
  const params = new URLSearchParams()
  const productId = query.productId?.trim()
  if (productId) params.set("product_id", productId)
  const rating = query.rating === undefined || query.rating === null ? "" : String(query.rating).trim()
  if (["1", "2", "3", "4", "5"].includes(rating)) params.set("rating", rating)
  const search = query.q?.trim()
  if (search) params.set("q", search)
  if (query.dateFrom) params.set("date_from", query.dateFrom)
  if (query.dateTo) params.set("date_to", query.dateTo)
  params.set("limit", String(normalizeProductRatingPageSize(query.limit)))
  const offset = Number.isFinite(query.offset) ? Math.max(0, Math.trunc(query.offset ?? 0)) : 0
  params.set("offset", String(offset))
  return params.toString()
}

export function productIdFromSearch(search: string) {
  const value = new URLSearchParams(search).get("product_id")?.trim() ?? ""
  return PRODUCT_ID_PATTERN.test(value) ? value : ""
}

export function formatRatingAverage(value: number | null | undefined) {
  return value === null || value === undefined || !Number.isFinite(value) ? "—" : value.toFixed(1)
}

export function formatRatingDateTime(value: string | null | undefined) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

export function customerName(customer: ProductRatingCustomer) {
  return [customer.first_name, customer.last_name]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ")
}

export function customerPrimaryLabel(customer: ProductRatingCustomer) {
  return customerName(customer) || customer.email?.trim() || customer.id
}

export function customerSecondaryLabel(customer: ProductRatingCustomer) {
  const name = customerName(customer)
  const email = customer.email?.trim()
  return name && email && email !== name ? email : null
}

export function productTitle(row: Pick<ProductRatingRow, "product" | "product_id">) {
  return row.product?.title?.trim() || row.product?.handle?.trim() || row.product_id
}

export function productSecondaryLabel(row: Pick<ProductRatingRow, "product" | "product_id" | "product_missing">) {
  if (row.product_missing || !row.product) return row.product_id
  return row.product.handle?.trim() || row.product_id
}

export function distributionRows(distribution: ProductRatingDistribution) {
  const total = DISTRIBUTION_DISPLAY_ORDER.reduce((sum, key) => {
    const count = distribution[key]
    return sum + (Number.isFinite(count) && count > 0 ? Math.trunc(count) : 0)
  }, 0)
  return DISTRIBUTION_DISPLAY_ORDER.map((key) => {
    const count = Number.isFinite(distribution[key]) && distribution[key] > 0
      ? Math.trunc(distribution[key])
      : 0
    return {
      key,
      rating: Number(key),
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0,
    }
  })
}

export function hasActiveProductRatingFilters(query: {
  productId: string
  rating: string
  q: string
  dateFrom: string
  dateTo: string
}) {
  return Boolean(
    query.productId.trim() || query.rating || query.q.trim() || query.dateFrom || query.dateTo,
  )
}

export function paginationItems(page: number, totalPages: number): Array<number | "ellipsis"> {
  const total = Math.max(1, Math.trunc(totalPages))
  const current = Math.min(Math.max(1, Math.trunc(page)), total)
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  const pages = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((value) => value >= 1 && value <= total)
    .sort((left, right) => left - right)

  const items: Array<number | "ellipsis"> = []
  pages.forEach((value, index) => {
    if (index > 0 && value - pages[index - 1] > 1) items.push("ellipsis")
    items.push(value)
  })
  return items
}
