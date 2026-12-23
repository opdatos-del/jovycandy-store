import type {
  ProductRatingDistribution,
  ProductRatingDistributionKey,
} from "@/lib/medusa/product-rating-types"

export type RatingFill = {
  full: number
  half: boolean
}

/**
 * Redondea a mitades la representación visual del promedio en la escala 1–5.
 * El valor numérico mostrado siempre conserva el promedio real de 1 decimal.
 */
export function ratingFill(average: number | null | undefined): RatingFill {
  if (typeof average !== "number" || !Number.isFinite(average)) {
    return { full: 0, half: false }
  }
  const clamped = Math.min(5, Math.max(0, average))
  const halves = Math.round(clamped * 2)
  return { full: Math.floor(halves / 2), half: halves % 2 === 1 }
}

/** Formatea el promedio con un decimal fijo; `null` se muestra como `0.0`. */
export function formatRatingAverage(average: number | null | undefined): string {
  if (typeof average !== "number" || !Number.isFinite(average)) return "0.0"
  const clamped = Math.min(5, Math.max(0, average))
  return clamped.toFixed(1)
}

function ratingDistributionKey(
  value: number | null | undefined,
): ProductRatingDistributionKey | null {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 5
  ) {
    return null
  }
  return String(value) as ProductRatingDistributionKey
}

export function emptyRatingDistribution(): ProductRatingDistribution {
  return { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 }
}

/**
 * Actualiza la distribución local al cambiar o quitar la calificación propia.
 * La respuesta de mutación solo trae promedio y conteo; la distribución se
 * ajusta con la calificación previa y la nueva.
 */
export function updateRatingDistribution(
  distribution: ProductRatingDistribution | null | undefined,
  previousRating: number | null | undefined,
  nextRating: number | null | undefined,
): ProductRatingDistribution {
  const result = emptyRatingDistribution()
  if (distribution) {
    for (const key of ["1", "2", "3", "4", "5"] as const) {
      const count = distribution[key]
      if (typeof count === "number" && Number.isFinite(count) && count > 0) {
        result[key] = Math.trunc(count)
      }
    }
  }
  const previousKey = ratingDistributionKey(previousRating)
  if (previousKey && result[previousKey] > 0) result[previousKey] -= 1
  const nextKey = ratingDistributionKey(nextRating)
  if (nextKey) result[nextKey] += 1
  return result
}
