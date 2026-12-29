"use client"

import Link from "next/link"

import { StarGlyph, StarRating } from "@/components/star-rating"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { ProductRatingPublicSummary } from "@/lib/medusa/product-rating-types"

import { ratingDistributionRowLabel } from "./product-rating-model"

const DISTRIBUTION_STARS = ["5", "4", "3", "2", "1"] as const
const RATING_VALUES = [1, 2, 3, 4, 5] as const

export function RatingSummaryBlock({
  dictionary,
  count,
  currentSummary,
  averageLabel,
  countLabel,
  ariaLabel,
  distribution,
}: {
  dictionary: Dictionary
  count: number
  currentSummary: ProductRatingPublicSummary | null
  averageLabel: string
  countLabel: string
  ariaLabel: string
  distribution: ProductRatingPublicSummary["distribution"] | null
}) {
  if (count <= 0) {
    return <p className="product-rating__empty">{dictionary.catalog.ratingEmpty}</p>
  }
  return (
    <>
      <div className="product-rating__summary">
        <StarRating average={currentSummary?.average ?? null} label={ariaLabel} size="md" />
        <strong className="product-rating__value" aria-hidden="true">
          {dictionary.catalog.ratingValueOfFive.replace("{{average}}", averageLabel)}
        </strong>
        <span className="product-rating__count" aria-hidden="true">
          {countLabel}
        </span>
      </div>
      {distribution ? (
        <ul
          className="product-rating__distribution"
          aria-label={dictionary.catalog.ratingDistribution}
        >
          {DISTRIBUTION_STARS.map((star) => {
            const votes = distribution[star]
            const percent = count > 0 ? Math.round((votes / count) * 100) : 0
            const width = Math.min(100, Math.max(0, percent))
            const rowLabel = ratingDistributionRowLabel(dictionary, star, votes)
            return (
              <li key={star}>
                <span className="product-rating__distribution-label" aria-hidden="true">
                  {star} <span className="product-rating__distribution-star">★</span>
                </span>
                <span className="product-rating__distribution-track" aria-hidden="true">
                  <span
                    className="product-rating__distribution-bar"
                    style={{ width: `${width}%` }}
                  />
                </span>
                <span className="product-rating__distribution-count" aria-hidden="true">
                  {votes}
                </span>
                <span className="product-rating__sr-only">{rowLabel}</span>
              </li>
            )
          })}
        </ul>
      ) : null}
    </>
  )
}

export function RatingActions({
  dictionary,
  locale,
  productId,
  viewerSignedIn,
  myRating,
  pending,
  status,
  error,
  nextPath,
  onRate,
  onClear,
}: {
  dictionary: Dictionary
  locale: Locale
  productId: string | null
  viewerSignedIn: boolean
  myRating: number | null
  pending: boolean
  status: string
  error: string
  nextPath: string
  onRate: (value: number) => void
  onClear: () => void
}) {
  if (!productId) return null
  if (!viewerSignedIn) {
    return (
      <div className="product-rating__guest">
        <Link
          className="product-rating__login"
          href={`/${locale}/cuenta?next=${encodeURIComponent(nextPath)}`}
        >
          {dictionary.catalog.ratingSignIn}
        </Link>
      </div>
    )
  }
  return (
    <div className="product-rating__actions">
      <fieldset
        className="product-rating__picker"
        aria-busy={pending}
      >
        <legend className="product-rating__picker-label">
          {dictionary.catalog.ratingPrompt}
        </legend>
        <div className="product-rating__options">
          {RATING_VALUES.map((value) => {
            const selected = myRating === value
            const filled = value <= (myRating ?? 0)
            return (
              <label key={value} className="product-rating__option">
                <input
                  type="radio"
                  name={`product-rating-${productId}`}
                  value={value}
                  checked={selected}
                  onChange={() => onRate(value)}
                  className="product-rating__input"
                />
                <span
                  className={`product-rating__option-star${filled ? " is-filled" : ""}`}
                  aria-hidden="true"
                >
                  <StarGlyph filled={filled} />
                </span>
                <span className="product-rating__sr-only">
                  {dictionary.catalog.ratingStarsOption.replace("{{stars}}", String(value))}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>
      {myRating !== null ? (
        <button
          type="button"
          className="product-rating__remove"
          disabled={pending}
          onClick={onClear}
        >
          {dictionary.catalog.ratingRemove}
        </button>
      ) : null}
      <p className="product-rating__status" role="status" aria-live="polite">
        {pending ? dictionary.catalog.ratingSaving : status}
      </p>
      {error ? (
        <p className="product-rating__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
