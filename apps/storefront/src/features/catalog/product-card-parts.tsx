"use client"

import { ArrowRightIcon, CartIcon, CheckIcon } from "@/components/icons-animated"
import { NewSticker } from "@/components/new-sticker"
import { StarRating } from "@/components/star-rating"
import type { CardVisual } from "@/lib/commerce/card-visual"
import { formatMoney } from "@/lib/commerce/format"
import { lowestVariantPrice } from "@/lib/commerce/product-presentations"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { ProductRatingPublicSummary } from "@/lib/medusa/product-rating-types"

import type { CatalogProduct } from "./product-card"
import { ProductCardVisual } from "./product-card-visual"

type ProductPrice = NonNullable<ReturnType<typeof lowestVariantPrice>>

function CatalogCardIdentity({
  product,
  fallbackFamily,
  dictionary,
}: {
  product: CatalogProduct
  fallbackFamily?: string | null
  dictionary: Dictionary
}) {
  return (
    <>
      <div className="catalog-card__heading">
        <p className="catalog-card__family">{product.family?.name ?? fallbackFamily ?? ""}</p>
        {product.isNew ? (
          <NewSticker label={dictionary.catalog.newBadge} className="catalog-card__new" />
        ) : null}
      </div>
      <h2 className="catalog-card__title">{product.title}</h2>
    </>
  )
}

function CatalogCardRating({
  rating,
  average,
  label,
}: {
  rating: ProductRatingPublicSummary | null
  average: string
  label: string
}) {
  if (!rating) return null
  return (
    <span className="catalog-card__rating">
      <StarRating average={rating.average} label={label} size="sm" />
      <span className="catalog-card__rating-value" aria-hidden="true">
        {average} ({rating.count})
      </span>
    </span>
  )
}

function CatalogCardNote({
  size,
  presentationCount,
  dictionary,
}: {
  size: string | null
  presentationCount: number
  dictionary: Dictionary
}) {
  if (!size && presentationCount <= 1) return null
  return (
    <p className="catalog-card__note">
      {size ? <span>{size}</span> : null}
      {size && presentationCount > 1 ? <span aria-hidden="true"> · </span> : null}
      {presentationCount > 1 ? (
        <span>
          {dictionary.catalog.presentationCount.replace(
            "{{count}}",
            String(presentationCount),
          )}
        </span>
      ) : null}
    </p>
  )
}

function CatalogCardPrice({
  price,
  dictionary,
  locale,
}: {
  price: ProductPrice | null
  dictionary: Dictionary
  locale: Locale
}) {
  return (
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
    </div>
  )
}

function CatalogCardCertifications({ certifications }: { certifications: string[] }) {
  if (!certifications.length) return null
  return (
    <span className="catalog-card__meta">
      {certifications.map((certification) => (
        <span key={certification}>{certification}</span>
      ))}
    </span>
  )
}

export function CatalogCardContent({
  product,
  dictionary,
  locale,
  fallbackFamily,
  image,
  imageSrcSet,
  visual,
  priority,
  size,
  presentationCount,
  price,
  rating,
  ratingAverage,
  ratingLabel,
  canQuickAdd,
}: {
  product: CatalogProduct
  dictionary: Dictionary
  locale: Locale
  fallbackFamily?: string | null
  image: string | null
  imageSrcSet?: string
  visual: CardVisual
  priority: boolean
  size: string | null
  presentationCount: number
  price: ProductPrice | null
  rating: ProductRatingPublicSummary | null
  ratingAverage: string
  ratingLabel: string
  canQuickAdd: boolean
}) {
  return (
    <>
      <span className="catalog-card__image">
        {product.commercialMode === "CATALOG_ONLY" ? (
          <span className="catalog-badges" role="group" aria-label={dictionary.catalog.productBadges}>
            <span className="catalog-badge catalog-badge--catalog">{dictionary.catalog.modeCatalogOnly}</span>
          </span>
        ) : null}
        <ProductCardVisual
          title={product.title}
          image={image}
          imageSrcSet={imageSrcSet}
          visual={visual}
          priority={priority}
          noImageLabel={dictionary.catalog.noImage}
        />
      </span>
      <div className="catalog-card__body">
        <CatalogCardIdentity product={product} fallbackFamily={fallbackFamily} dictionary={dictionary} />
        <CatalogCardRating rating={rating} average={ratingAverage} label={ratingLabel} />
        <CatalogCardNote
          size={size}
          presentationCount={presentationCount}
          dictionary={dictionary}
        />
        <CatalogCardPrice price={price} dictionary={dictionary} locale={locale} />
        <CatalogCardCertifications certifications={product.certifications} />
        {!canQuickAdd ? (
          <span className="catalog-card__action" aria-hidden="true">
            <ArrowRightIcon />
          </span>
        ) : null}
      </div>
    </>
  )
}

export function CatalogCardAddButton({
  added,
  adding,
  ariaLabel,
  buttonLabel,
  onClick,
}: {
  added: boolean
  adding: boolean
  ariaLabel: string
  buttonLabel: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={adding}
      aria-busy={adding}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`catalog-card__add${added ? " is-added" : ""}`}
    >
      {added ? (
        <CheckIcon className="catalog-card__add-icon catalog-card__add-icon--check" />
      ) : (
        <CartIcon className="catalog-card__add-icon catalog-card__add-icon--cart" />
      )}
      <span className="catalog-card__add-label">{buttonLabel}</span>
    </button>
  )
}
