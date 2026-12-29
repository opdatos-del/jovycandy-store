import type { Dictionary } from "@/lib/i18n"
import type { ProductRatingMutationResult } from "@/lib/medusa/product-rating-types"

export type RatingAction = "rate" | "clear"

export type RatingMutationOutcome =
  | { unauthorized: true }
  | { unauthorized: false; payload: ProductRatingMutationResult }

export async function requestRatingMutation(
  productId: string,
  action: RatingAction,
  rating: number | undefined,
  errorFallback: string,
): Promise<RatingMutationOutcome> {
  const response = await fetch("/api/account/ratings", {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    body: JSON.stringify(
      action === "rate"
        ? { action, product_id: productId, rating }
        : { action, product_id: productId },
    ),
  })
  const payload = (await response.json().catch(() => null)) as
    | (ProductRatingMutationResult & { message?: string })
    | null
  if (response.status === 401) return { unauthorized: true }
  if (!response.ok || !payload?.summary) {
    throw new Error(payload?.message ?? errorFallback)
  }
  return { unauthorized: false, payload }
}

export function ratingSummaryAriaLabel(
  dictionary: Dictionary,
  count: number,
  averageLabel: string,
) {
  if (count === 1) {
    return dictionary.catalog.ratingSummaryAriaOne.replace("{{average}}", averageLabel)
  }
  return dictionary.catalog.ratingSummaryAria
    .replace("{{average}}", averageLabel)
    .replace("{{count}}", String(count))
}

export function ratingCountLabel(dictionary: Dictionary, count: number) {
  return count === 1
    ? dictionary.catalog.ratingCountOne
    : dictionary.catalog.ratingCount.replace("{{count}}", String(count))
}

export function ratingDistributionRowLabel(
  dictionary: Dictionary,
  star: string,
  votes: number,
) {
  return votes === 1
    ? dictionary.catalog.ratingDistributionRowOne.replace("{{stars}}", star)
    : dictionary.catalog.ratingDistributionRow
      .replace("{{stars}}", star)
      .replace("{{count}}", String(votes))
}
