"use client"

import Link from "next/link"
import { useState } from "react"

import { StarGlyph, StarRating } from "@/components/star-rating"
import {
  formatRatingAverage,
  updateRatingDistribution,
} from "@/lib/commerce/product-rating"
import type { Dictionary, Locale } from "@/lib/i18n"
import type {
  ProductRatingMutationResult,
  ProductRatingPublicSummary,
} from "@/lib/medusa/product-rating-types"

const DISTRIBUTION_STARS = ["5", "4", "3", "2", "1"] as const
const RATING_VALUES = [1, 2, 3, 4, 5] as const

type ProductRatingProps = {
  dictionary: Dictionary
  locale: Locale
  /** ID de Medusa (`prod_...`); sin él no se puede calificar. */
  productId: string | null
  summary?: ProductRatingPublicSummary | null
  signedIn?: boolean
  initialRating?: number | null
  /** Ruta interna del producto para volver después de iniciar sesión. */
  nextPath: string
}

function normalizeRating(value: number | null | undefined): number | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
    ? value
    : null
}

/**
 * Bloque de calificaciones del detalle: resumen público, distribución 1–5 y
 * selector para clientes autenticados. Un invitado ve el promedio y el acceso
 * a iniciar sesión con retorno al producto.
 */
export function ProductRating({
  dictionary,
  locale,
  productId,
  summary = null,
  signedIn = false,
  initialRating = null,
  nextPath,
}: ProductRatingProps) {
  const [currentSummary, setCurrentSummary] = useState<ProductRatingPublicSummary | null>(
    summary,
  )
  const [viewerSignedIn, setViewerSignedIn] = useState(Boolean(signedIn))
  const [myRating, setMyRating] = useState<number | null>(normalizeRating(initialRating))
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState("")
  const [error, setError] = useState("")

  const count = currentSummary && currentSummary.count > 0 ? currentSummary.count : 0
  const averageLabel = formatRatingAverage(currentSummary?.average ?? null)
  const countLabel =
    count === 1
      ? dictionary.catalog.ratingCountOne
      : dictionary.catalog.ratingCount.replace("{{count}}", String(count))
  const ariaLabel =
    count === 1
      ? dictionary.catalog.ratingSummaryAriaOne.replace("{{average}}", averageLabel)
      : dictionary.catalog.ratingSummaryAria
          .replace("{{average}}", averageLabel)
          .replace("{{count}}", String(count))
  const distribution = currentSummary?.distribution ?? null

  async function mutate(action: "rate" | "clear", rating?: number) {
    if (!productId || pending) return
    setPending(true)
    setStatus("")
    setError("")
    try {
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
      if (response.status === 401) {
        // La sesión expiró: se vuelve al estado de invitado sin perder el resumen.
        setViewerSignedIn(false)
        return
      }
      if (!response.ok || !payload?.summary) {
        throw new Error(payload?.message ?? dictionary.catalog.ratingError)
      }

      const nextRating = action === "rate" ? payload.rating?.value ?? null : null
      const nextDistribution = updateRatingDistribution(
        currentSummary?.distribution,
        myRating,
        nextRating,
      )
      setCurrentSummary({
        product_id: payload.summary.product_id,
        average: payload.summary.average,
        count: payload.summary.count,
        distribution: nextDistribution,
      })
      setMyRating(nextRating)
      setStatus(
        action === "rate"
          ? dictionary.catalog.ratingSaved
          : dictionary.catalog.ratingRemoved,
      )
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : dictionary.catalog.ratingError,
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="product-rating" aria-labelledby="product-rating-title">
      <h2 id="product-rating-title" className="product-rating__title">
        {dictionary.catalog.ratingTitle}
      </h2>
      {count > 0 ? (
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
                const rowLabel =
                  votes === 1
                    ? dictionary.catalog.ratingDistributionRowOne.replace("{{stars}}", star)
                    : dictionary.catalog.ratingDistributionRow
                        .replace("{{stars}}", star)
                        .replace("{{count}}", String(votes))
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
      ) : (
        <p className="product-rating__empty">{dictionary.catalog.ratingEmpty}</p>
      )}

      {productId ? (
        viewerSignedIn ? (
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
                        onChange={() => void mutate("rate", value)}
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
                onClick={() => void mutate("clear")}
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
        ) : (
          <div className="product-rating__guest">
            <Link
              className="product-rating__login"
              href={`/${locale}/cuenta?next=${encodeURIComponent(nextPath)}`}
            >
              {dictionary.catalog.ratingSignIn}
            </Link>
          </div>
        )
      ) : null}
    </section>
  )
}
