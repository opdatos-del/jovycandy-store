/**
 * Dominio de calificaciones de producto. Escala fija 1–5 entera, sin texto
 * libre. Las funciones de este archivo son puras para que el módulo, la API y
 * las pruebas compartan exactamente las mismas reglas de redondeo y resumen.
 */
export const PRODUCT_RATING_MIN = 1
export const PRODUCT_RATING_MAX = 5
export const PRODUCT_RATING_VALUES = [1, 2, 3, 4, 5] as const
export const PRODUCT_RATING_DISTRIBUTION_KEYS = ["1", "2", "3", "4", "5"] as const
export const PRODUCT_RATING_BATCH_LIMIT = 50

export type ProductRatingValue = (typeof PRODUCT_RATING_VALUES)[number]
export type ProductRatingDistributionKey = (typeof PRODUCT_RATING_DISTRIBUTION_KEYS)[number]
export type ProductRatingDistribution = Record<ProductRatingDistributionKey, number>

/** Resumen público y de Admin: promedio redondeado a 1 decimal y conteo entero. */
export type ProductRatingSummary = {
  product_id: string
  average: number | null
  count: number
}

/** Resumen público ampliado con la distribución 1–5 (agregado, sin datos de cliente). */
export type ProductRatingPublicSummary = ProductRatingSummary & {
  distribution: ProductRatingDistribution
}

export type ProductRatingOverview = {
  average: number | null
  count: number
  distribution: ProductRatingDistribution
}

export type ProductRatingGlobalOverview = ProductRatingOverview & {
  products_count: number
}

/** Fila cruda de `AVG/COUNT` de PostgreSQL; `numeric` y `bigint` llegan como texto. */
export type ProductRatingAggregateRow = {
  product_id: string
  average?: unknown
  count?: unknown
}

/** Fila cruda de la distribución agrupada por estrellas. */
export type ProductRatingDistributionRow = {
  rating?: unknown
  count?: unknown
}

/** Fila cruda de la distribución agrupada por producto y estrella. */
export type ProductRatingDistributionAggregateRow = ProductRatingDistributionRow & {
  product_id?: unknown
}

/** Acepta solo enteros dentro de la escala fija. */
export function isValidProductRating(value: unknown): value is ProductRatingValue {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= PRODUCT_RATING_MIN &&
    value <= PRODUCT_RATING_MAX
  )
}

/**
 * Redondea el promedio a 1 decimal con redondeo half-up. Acepta el texto
 * numérico que devuelve PostgreSQL y devuelve `null` cuando no hay un valor
 * numérico válido (por ejemplo, un producto sin calificaciones activas).
 */
export function roundProductRatingAverage(value: unknown): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === "string" && !value.trim()) return null
  const numeric = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(numeric)) return null
  return Math.round((numeric + Number.EPSILON) * 10) / 10
}

export function emptyProductRatingSummary(productId: string): ProductRatingSummary {
  return { product_id: productId, average: null, count: 0 }
}

export function toProductRatingSummary(row: ProductRatingAggregateRow): ProductRatingSummary {
  const numericCount = Number(row.count)
  const count = Number.isFinite(numericCount) && numericCount > 0 ? Math.trunc(numericCount) : 0
  if (count === 0) return emptyProductRatingSummary(row.product_id)
  return {
    product_id: row.product_id,
    average: roundProductRatingAverage(row.average),
    count,
  }
}

/** Conserva el orden y elimina duplicados de la solicitud por lote. */
export function uniqueProductRatingProductIds(productIds: readonly string[]): string[] {
  return [...new Set(productIds)]
}

/**
 * Construye una entrada por producto solicitado. Un producto sin filas activas
 * se representa explícitamente con `average: null` y `count: 0`.
 */
export function buildProductRatingSummaries(
  productIds: readonly string[],
  rows: readonly ProductRatingAggregateRow[],
): ProductRatingSummary[] {
  const byProduct = new Map<string, ProductRatingSummary>()
  for (const row of rows) {
    if (typeof row.product_id === "string" && row.product_id) {
      byProduct.set(row.product_id, toProductRatingSummary(row))
    }
  }
  return uniqueProductRatingProductIds(productIds).map(
    (productId) => byProduct.get(productId) ?? emptyProductRatingSummary(productId),
  )
}

export function emptyProductRatingDistribution(): ProductRatingDistribution {
  return { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 }
}

/**
 * Construye el resumen público de cada producto solicitado agrupando filas
 * `(product_id, rating, count)`. La distribución siempre incluye las cinco
 * estrellas y un producto sin votos conserva `average: null`, `count: 0`.
 */
export function buildProductRatingPublicSummaries(
  productIds: readonly string[],
  rows: readonly ProductRatingDistributionAggregateRow[],
): ProductRatingPublicSummary[] {
  const rowsByProduct = new Map<string, ProductRatingDistributionRow[]>()
  for (const row of rows) {
    if (typeof row.product_id !== "string" || !row.product_id) continue
    const distributionRow = { rating: row.rating, count: row.count }
    const current = rowsByProduct.get(row.product_id)
    if (current) current.push(distributionRow)
    else rowsByProduct.set(row.product_id, [distributionRow])
  }
  return uniqueProductRatingProductIds(productIds).map((productId) => {
    const distribution = buildProductRatingDistribution(rowsByProduct.get(productId) ?? [])
    return {
      product_id: productId,
      ...summarizeProductRatingDistribution(distribution),
    }
  })
}

/** Distribución completa 1–5: las estrellas sin votos se reportan en `0`. */
export function buildProductRatingDistribution(
  rows: readonly ProductRatingDistributionRow[],
): ProductRatingDistribution {
  const distribution = emptyProductRatingDistribution()
  for (const row of rows) {
    const numericRating = Number(row.rating)
    if (!isValidProductRating(numericRating)) continue
    const numericCount = Number(row.count)
    if (!Number.isFinite(numericCount) || numericCount <= 0) continue
    const key = String(numericRating) as ProductRatingDistributionKey
    distribution[key] = Math.trunc(numericCount)
  }
  return distribution
}

/** Resume un conjunto global de calificaciones a partir de su distribución 1–5. */
export function summarizeProductRatingDistribution(
  distribution: ProductRatingDistribution,
): ProductRatingOverview {
  let count = 0
  let total = 0
  for (const key of PRODUCT_RATING_DISTRIBUTION_KEYS) {
    const votes = distribution[key]
    if (!Number.isFinite(votes) || votes <= 0) continue
    const normalized = Math.trunc(votes)
    count += normalized
    total += Number(key) * normalized
  }
  return {
    average: count > 0 ? roundProductRatingAverage(total / count) : null,
    count,
    distribution,
  }
}
