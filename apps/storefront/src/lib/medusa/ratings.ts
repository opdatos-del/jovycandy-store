import "server-only"

import { storeFetch } from "./store"
import type {
  ProductRatingDistribution,
  ProductRatingPublicSummary,
} from "./product-rating-types"

const PRODUCT_ID_PATTERN = /^prod_[A-Za-z0-9]+$/
const BATCH_LIMIT = 50
// La lectura es complementaria: un backend lento no debe retrasar el catálogo.
const RATINGS_TIMEOUT_MS = 3_000

function emptyDistribution(): ProductRatingDistribution {
  return { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 }
}

function normalizeDistribution(value: unknown): ProductRatingDistribution {
  const distribution = emptyDistribution()
  if (!value || typeof value !== "object" || Array.isArray(value)) return distribution
  const record = value as Record<string, unknown>
  for (const key of ["1", "2", "3", "4", "5"] as const) {
    const count = record[key]
    if (typeof count === "number" && Number.isInteger(count) && count > 0) {
      distribution[key] = count
    }
  }
  return distribution
}

function normalizeSummary(value: unknown): ProductRatingPublicSummary | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const raw = value as Record<string, unknown>
  const productId = raw.product_id
  if (typeof productId !== "string" || !PRODUCT_ID_PATTERN.test(productId)) return null
  const count = raw.count
  if (typeof count !== "number" || !Number.isInteger(count) || count < 0) return null
  const distribution = normalizeDistribution(raw.distribution)
  if (count === 0) {
    return { product_id: productId, average: null, count: 0, distribution }
  }
  const average = raw.average
  if (
    typeof average !== "number" ||
    !Number.isFinite(average) ||
    average < 1 ||
    average > 5
  ) {
    return null
  }
  return { product_id: productId, average, count, distribution }
}

/**
 * Resúmenes públicos de calificación para un lote de productos en una sola
 * consulta por lote de 50. Cualquier error o timeout se degrada a un `Map`
 * vacío (o parcial si solo falló un lote): nunca bloquea catálogo ni detalle.
 */
export async function getProductRatingSummaries(
  productIds: readonly string[],
): Promise<Map<string, ProductRatingPublicSummary>> {
  const requested = new Set(
    productIds.filter((id) => typeof id === "string" && PRODUCT_ID_PATTERN.test(id)),
  )
  const uniqueIds = [...requested]
  const summaries = new Map<string, ProductRatingPublicSummary>()
  if (!uniqueIds.length) return summaries

  const chunks: string[][] = []
  for (let index = 0; index < uniqueIds.length; index += BATCH_LIMIT) {
    chunks.push(uniqueIds.slice(index, index + BATCH_LIMIT))
  }

  const responses: unknown[][] = await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const payload = await storeFetch<{ summaries?: unknown }>(
          `/jovy/product-ratings?product_ids=${encodeURIComponent(chunk.join(","))}`,
          { timeoutMs: RATINGS_TIMEOUT_MS, retryOnTimeout: 0 },
        )
        return Array.isArray(payload?.summaries) ? (payload.summaries as unknown[]) : []
      } catch {
        return []
      }
    }),
  )

  for (const raw of responses.flat()) {
    const summary = normalizeSummary(raw)
    if (
      !summary ||
      !requested.has(summary.product_id) ||
      summaries.has(summary.product_id)
    ) {
      continue
    }
    summaries.set(summary.product_id, summary)
  }
  return summaries
}
