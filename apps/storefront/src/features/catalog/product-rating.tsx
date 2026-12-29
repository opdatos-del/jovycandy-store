"use client"

import { useState } from "react"

import {
  formatRatingAverage,
  updateRatingDistribution,
} from "@/lib/commerce/product-rating"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { ProductRatingPublicSummary } from "@/lib/medusa/product-rating-types"

import {
  ratingCountLabel,
  ratingSummaryAriaLabel,
  requestRatingMutation,
} from "./product-rating-model"
import { RatingActions, RatingSummaryBlock } from "./product-rating-parts"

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

  const count = Math.max(0, currentSummary?.count ?? 0)
  const averageLabel = formatRatingAverage(currentSummary?.average ?? null)
  const countLabel = ratingCountLabel(dictionary, count)
  const ariaLabel = ratingSummaryAriaLabel(dictionary, count, averageLabel)
  const distribution = currentSummary?.distribution ?? null

  async function mutate(action: "rate" | "clear", rating?: number) {
    if (!productId || pending) return
    setPending(true)
    setStatus("")
    setError("")
    try {
      const outcome = await requestRatingMutation(
        productId,
        action,
        rating,
        dictionary.catalog.ratingError,
      )
      if (outcome.unauthorized) {
        // La sesión expiró: se vuelve al estado de invitado sin perder el resumen.
        setViewerSignedIn(false)
        return
      }
      const { payload } = outcome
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
      <RatingSummaryBlock
        dictionary={dictionary}
        count={count}
        currentSummary={currentSummary}
        averageLabel={averageLabel}
        countLabel={countLabel}
        ariaLabel={ariaLabel}
        distribution={distribution}
      />
      <RatingActions
        dictionary={dictionary}
        locale={locale}
        productId={productId}
        viewerSignedIn={viewerSignedIn}
        myRating={myRating}
        pending={pending}
        status={status}
        error={error}
        nextPath={nextPath}
        onRate={(value) => void mutate("rate", value)}
        onClear={() => void mutate("clear")}
      />
    </section>
  )
}
