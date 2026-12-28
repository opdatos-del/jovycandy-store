"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"

import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons-animated"
import type { Dictionary, Locale } from "@/lib/i18n"

import { CatalogCard, type CatalogProduct } from "./product-card"

/**
 * Carrusel de recomendados con scroll horizontal nativo y scroll-snap.
 * Los controles solo aparecen cuando hay contenido desplazable y se
 * deshabilitan en los extremos; el ancho de cada tarjeta lo fija el CSS
 * por breakpoint para evitar huérfanas y tarjetas estiradas.
 */
export function RelatedProducts({
  related,
  locale,
  dictionary,
  fallbackFamily,
}: {
  related: CatalogProduct[]
  locale: Locale
  dictionary: Dictionary
  fallbackFamily?: string | null
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)

  const updateScrollState = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const maxScroll = track.scrollWidth - track.clientWidth
    setCanScrollPrev(track.scrollLeft > 2)
    setCanScrollNext(track.scrollLeft < maxScroll - 2)
  }, [])

  useEffect(() => {
    updateScrollState()
    const track = trackRef.current
    if (!track) return

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateScrollState)
      return () => window.removeEventListener("resize", updateScrollState)
    }

    const observer = new ResizeObserver(updateScrollState)
    observer.observe(track)
    return () => observer.disconnect()
  }, [updateScrollState])

  const scrollByCard = (direction: -1 | 1) => {
    const track = trackRef.current
    if (!track) return
    const firstCard = track.firstElementChild
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0
    const distance =
      (firstCard instanceof HTMLElement ? firstCard.getBoundingClientRect().width : track.clientWidth) + gap
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    track.scrollBy({
      left: direction * distance,
      behavior: reducedMotion ? "auto" : "smooth",
    })
  }

  if (!related.length) return null

  const hasOverflow = canScrollPrev || canScrollNext

  return (
    <section className="product-related rec-related" aria-labelledby="related-title">
      <div className="product-related__heading">
        <div>
          <p className="product-eyebrow-plain">{dictionary.catalog.relatedEyebrow}</p>
          <h2 id="related-title">
            {dictionary.catalog.relatedTitleLead}{" "}
            <em>{dictionary.catalog.relatedTitleEmphasis}</em>
          </h2>
        </div>
        <div className="product-related__aside">
          {hasOverflow ? (
            <div className="product-related__controls">
              <button
                type="button"
                className="product-related__nav"
                onClick={() => scrollByCard(-1)}
                disabled={!canScrollPrev}
                aria-label={dictionary.catalog.relatedPrev}
                title={dictionary.catalog.relatedPrev}
              >
                <ArrowLeftIcon className="product-related__nav-icon" />
              </button>
              <button
                type="button"
                className="product-related__nav"
                onClick={() => scrollByCard(1)}
                disabled={!canScrollNext}
                aria-label={dictionary.catalog.relatedNext}
                title={dictionary.catalog.relatedNext}
              >
                <ArrowRightIcon className="product-related__nav-icon" />
              </button>
            </div>
          ) : null}
          <Link className="product-related__link" href={`/${locale}/catalogo`}>
            {dictionary.catalog.viewAllCatalog}
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div
        ref={trackRef}
        className="product-related__grid"
        role="group"
        onScroll={updateScrollState}
        aria-label={dictionary.catalog.relatedCarousel}
      >
        {related.map((item) => (
          <CatalogCard
            key={item.id}
            product={item}
            locale={locale}
            dictionary={dictionary}
            fallbackFamily={fallbackFamily}
          />
        ))}
      </div>
    </section>
  )
}
