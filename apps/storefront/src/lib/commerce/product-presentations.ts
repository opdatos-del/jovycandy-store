import { formatGrams, parseWeightGrams, weightLabel } from "@/lib/commerce/weight"
import type { CommerceProduct, CommerceVariant } from "@/lib/medusa/store"

export type ProductPresentation = {
  title: string
  label: string
  grams: number
}

export function variantGrams(variant: CommerceVariant): number | null {
  if (typeof variant.grams === "number" && variant.grams > 0) return variant.grams
  return parseWeightGrams(variant.title)
}

export function getProductPresentations(
  commerce: CommerceProduct | null,
): ProductPresentation[] {
  const presentations = new Map<number, ProductPresentation>()

  for (const variant of commerce?.variants ?? []) {
    const grams = variantGrams(variant)
    if (!grams) continue
    presentations.set(grams, {
      title: variant.title,
      label: weightLabel(variant.title) ?? formatGrams(grams) ?? variant.title,
      grams,
    })
  }

  return [...presentations.values()].sort((left, right) => left.grams - right.grams)
}

export function summarizePresentations(
  commerce: CommerceProduct | null,
  fallback: string | null,
): string | null {
  const presentations = getProductPresentations(commerce)
  if (!presentations.length) return fallback
  if (presentations.length === 1) return presentations[0].label
  return `${presentations[0].label} – ${presentations[presentations.length - 1].label}`
}

export function catalogPresentationLabels(
  commerce: CommerceProduct | null,
  fallback: string | null,
): string[] {
  const labels = getProductPresentations(commerce).map((presentation) => presentation.label)
  if (labels.length) return labels
  return fallback?.trim() ? [fallback.trim()] : []
}

export function matchesPresentation(
  commerce: CommerceProduct | null,
  value: string,
  fallback: string | null = null,
): boolean {
  return catalogPresentationLabels(commerce, fallback).includes(value)
}

export function lowestVariantPrice(
  commerce: CommerceProduct | null,
): {
  amount: number
  originalAmount: number | null
  onSale: boolean
  currencyCode: string
  count: number
} | null {
  const priced = (commerce?.variants ?? []).filter(
    (variant): variant is CommerceVariant & { price: number } =>
      typeof variant.price === "number",
  )
  if (!priced.length) return null

  const cheapest = priced.reduce((current, variant) =>
    variant.price < current.price ? variant : current,
  )
  return {
    amount: cheapest.price,
    originalAmount: cheapest.onSale ? cheapest.originalPrice : null,
    onSale: cheapest.onSale,
    currencyCode: cheapest.currencyCode ?? "mxn",
    count: priced.length,
  }
}
