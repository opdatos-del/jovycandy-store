export type ProductRatingDistributionKey = "1" | "2" | "3" | "4" | "5"

export type ProductRatingDistribution = Record<ProductRatingDistributionKey, number>

/** Resumen de calificación usado en mutaciones y en el BFF de cuenta. */
export type ProductRatingSummary = {
  product_id: string
  average: number | null
  count: number
}

/** Resumen público de lectura con la distribución 1–5. */
export type ProductRatingPublicSummary = ProductRatingSummary & {
  distribution: ProductRatingDistribution
}

export type CustomerProductRating = {
  product_id: string
  rating: number | null
}

export type ProductRatingMutationResult = {
  rating: { product_id: string; value: number } | null
  summary: ProductRatingSummary
}
