"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { ArrowRightIcon } from "@/components/icons"
import { NewSticker } from "@/components/new-sticker"
import { StarRating } from "@/components/star-rating"
import { useCommerce } from "@/features/commerce/cart-provider"
import { useToast } from "@/features/commerce/toast-provider"
import { resolveCardVisual } from "@/lib/commerce/card-visual"
import { formatMoney } from "@/lib/commerce/format"
import { formatRatingAverage } from "@/lib/commerce/product-rating"
import {
  getProductPresentations,
  lowestVariantPrice,
  summarizePresentations,
  variantGrams,
} from "@/lib/commerce/product-presentations"
import {
  canPurchaseVariant,
  isVariantAvailable,
} from "@/lib/commerce/purchase-availability"
import { visibleVariantTitle } from "@/lib/commerce/variant-label"
import { sortByWeight } from "@/lib/commerce/weight"
import type { ProductRatingPublicSummary } from "@/lib/medusa/product-rating-types"
import type {
  CommerceProduct,
  CommerceVariant,
} from "@/lib/medusa/store"
import type { CmsProduct } from "@/lib/cms/client"
import { responsiveSrcSet } from "@/lib/images"
import type { Dictionary, Locale } from "@/lib/i18n"

import { ProductCardVisual } from "./product-card-visual"

export type ViewableProduct = CmsProduct & { handle: string }
export type CatalogProduct = ViewableProduct & {
  commerce: CommerceProduct | null
  rating?: ProductRatingPublicSummary | null
}

function CartIcon() {
  return (
    <svg
      className="catalog-card__add-icon catalog-card__add-icon--cart"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 4h2l2.3 10.1a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.3L20 7H6.2" />
      <circle cx="9.2" cy="19.4" r="1.3" />
      <circle cx="17.2" cy="19.4" r="1.3" />
      <path d="M12.5 8.3v4.1M10.45 10.35h4.1" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      className="catalog-card__add-icon catalog-card__add-icon--check"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12.5 4.2 4.2L19 7" />
    </svg>
  )
}

export function CatalogCard({
  product,
  locale,
  dictionary,
  fallbackFamily,
  priority = false,
}: {
  product: CatalogProduct
  locale: Locale
  dictionary: Dictionary
  fallbackFamily?: string | null
  priority?: boolean
}) {
  const { addItem } = useCommerce()
  const { notify } = useToast()
  const endpoint = `/${locale}/productos/${product.handle}`
  const image =
    product.commerce?.thumbnail &&
    product.commerce.thumbnail.startsWith("/assets/catalog/products/")
      ? product.commerce.thumbnail.replace(/\.webp$/, "-640.webp")
      : product.commerce?.thumbnail ?? product.thumbnail
  const srcSet =
    product.commerce?.thumbnail?.startsWith("/assets/catalog/products/")
      ? responsiveSrcSet(product.commerce.thumbnail, [400, 640])
      : undefined
  const visual = resolveCardVisual(product.commerce?.cardVisual ?? null, {
    familyPreset: product.family?.cardPreset ?? null,
  })
  const presentations = getProductPresentations(product.commerce)
  const size = summarizePresentations(product.commerce, product.gramaje)
  const price = lowestVariantPrice(product.commerce)
  const cheapestVariant = (product.commerce?.variants ?? []).reduce<CommerceVariant | null>(
    (best, item) => {
      if (typeof item.price !== "number") return best
      if (!best || (typeof best.price === "number" && item.price < best.price)) return item
      return best
    },
    null,
  )
  const unitGrams = cheapestVariant ? variantGrams(cheapestVariant) : null
  const unitPrice =
    price && unitGrams ? (price.amount / unitGrams) * 100 : null

  const catalogOnly = product.commercialMode !== "SELLABLE"
  const variants = sortByWeight(product.commerce?.variants ?? [])
  const quickVariant =
    variants.find((item) => isVariantAvailable(item)) ?? variants[0]
  const canQuickAdd = Boolean(
    quickVariant && canPurchaseVariant(product.commerce, quickVariant, catalogOnly),
  )

  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (addedTimer.current) clearTimeout(addedTimer.current)
    },
    [],
  )

  const handleQuickAdd = async () => {
    if (!quickVariant || !canQuickAdd || adding) return
    setAdding(true)
    try {
      await addItem(quickVariant.id, 1, {
        productTitle: product.title,
        variantTitle: visibleVariantTitle(quickVariant.title),
        thumbnail: product.commerce?.thumbnail ?? null,
        unitPrice: quickVariant.price ?? 0,
        productHandle: product.commerce?.handle ?? product.handle,
        productId: product.commerce?.id ?? null,
      })
      notify({
        title: dictionary.commerce.addedToCart,
        description: product.title,
      })
      setAdded(true)
      if (addedTimer.current) clearTimeout(addedTimer.current)
      addedTimer.current = setTimeout(() => setAdded(false), 1400)
    } catch (reason) {
      notify({
        title: dictionary.commerce.cartError,
        description:
          reason instanceof Error ? reason.message : dictionary.commerce.cartErrorLead,
        tone: "error",
      })
    } finally {
      setAdding(false)
    }
  }

  const quickAddLabel = added
    ? dictionary.catalog.quickAddedLabel.replace("{{title}}", product.title)
    : dictionary.catalog.quickAddLabel.replace("{{title}}", product.title)
  const rating = product.rating && product.rating.count > 0 ? product.rating : null
  const ratingAverage = rating ? formatRatingAverage(rating.average) : ""
  const ratingLabel = rating
    ? rating.count === 1
      ? dictionary.catalog.ratingSummaryAriaOne.replace("{{average}}", ratingAverage)
      : dictionary.catalog.ratingSummaryAria
          .replace("{{average}}", ratingAverage)
          .replace("{{count}}", String(rating.count))
    : ""

  return (
    <article
      className={`catalog-card${canQuickAdd ? " catalog-card--addable" : ""}`}
      data-card-visual={visual.mode}
    >
      <Link className="catalog-card__link" href={endpoint}>
        <span className="catalog-card__image">
          <span className="catalog-badges" role="group" aria-label={dictionary.catalog.productBadges}>
            {product.isNew ? (
              <NewSticker
                label={dictionary.catalog.newBadge}
                className="catalog-badge catalog-badge--new"
              />
            ) : null}
            {product.commercialMode === "CATALOG_ONLY" ? (
              <span className="catalog-badge catalog-badge--catalog">{dictionary.catalog.modeCatalogOnly}</span>
            ) : null}
          </span>
          <ProductCardVisual
            title={product.title}
            image={image}
            imageSrcSet={srcSet}
            visual={visual}
            priority={priority}
            noImageLabel={dictionary.catalog.noImage}
          />
        </span>
        <div className="catalog-card__body">
          <p className="catalog-card__family">{product.family?.name ?? fallbackFamily ?? ""}</p>
          <h2 className="catalog-card__title">{product.title}</h2>
          {rating ? (
            <span className="catalog-card__rating">
              <StarRating average={rating.average} label={ratingLabel} size="sm" />
              <span className="catalog-card__rating-value" aria-hidden="true">
                {ratingAverage} ({rating.count})
              </span>
            </span>
          ) : null}
          {size || presentations.length > 1 ? (
            <p className="catalog-card__note">
              {size ? <span>{size}</span> : null}
              {size && presentations.length > 1 ? <span aria-hidden="true"> · </span> : null}
              {presentations.length > 1 ? (
                <span>
                  {dictionary.catalog.presentationCount.replace(
                    "{{count}}",
                    String(presentations.length),
                  )}
                </span>
              ) : null}
            </p>
          ) : null}
          <div className="catalog-card__price-row">
            {price ? (
              <span className={`catalog-card__price${price.onSale ? " is-sale" : ""}`}>
                {price.onSale && price.originalAmount !== null ? (
                  <s className="catalog-card__price-original">
                    {formatMoney(price.originalAmount, price.currencyCode, locale)}
                  </s>
                ) : null}
                <span>
                  {price.count > 1 ? `${dictionary.catalog.fromPrice} ` : ""}
                  {formatMoney(price.amount, price.currencyCode, locale)}
                </span>
                {price.onSale ? (
                  <span className="catalog-card__sale">{dictionary.catalog.onSale}</span>
                ) : null}
              </span>
            ) : (
              <span className="catalog-card__price catalog-card__price--unavailable">
                {dictionary.commerce.priceUnavailable}
              </span>
            )}
            {unitPrice !== null && price ? (
              <small className="catalog-card__unit">
                {formatMoney(unitPrice, price.currencyCode, locale)} / 100 g
              </small>
            ) : null}
          </div>
          {product.certifications.length ? (
            <span className="catalog-card__meta">
              {product.certifications.map((certification) => (
                <span key={certification}>{certification}</span>
              ))}
            </span>
          ) : null}
          {!canQuickAdd ? (
            <span className="catalog-card__action" aria-hidden="true">
              <ArrowRightIcon />
            </span>
          ) : null}
        </div>
      </Link>
      {canQuickAdd ? (
        <button
          type="button"
          onClick={() => void handleQuickAdd()}
          disabled={adding}
          aria-busy={adding}
          aria-label={quickAddLabel}
          title={quickAddLabel}
          className={`catalog-card__add${added ? " is-added" : ""}`}
        >
          <CartIcon />
          <CheckIcon />
          <span className="catalog-card__add-label">{dictionary.catalog.addToCart}</span>
        </button>
      ) : null}
    </article>
  )
}
