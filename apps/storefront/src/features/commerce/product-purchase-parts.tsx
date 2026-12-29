"use client"

import { ContactTrigger } from "@/components/contact-trigger"
import { LockIcon, TruckIcon } from "@/components/icons"
import { CartIcon, PackageIcon } from "@/components/icons-animated"
import { formatMoney } from "@/lib/commerce/format"
import { isVariantAvailable } from "@/lib/commerce/purchase-availability"
import { weightLabel } from "@/lib/commerce/weight"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { CommerceVariant } from "@/lib/medusa/store"

import { RestockButton } from "./restock-button"
import { SaveToList } from "./save-to-list"

type Copy = Dictionary["commerce"]

export function CatalogOnlyActions({ dictionary }: { dictionary: Dictionary }) {
  return (
    <>
      <ContactTrigger className="catalog-primary-button product-buy__primary product-buy__primary--contact">
        {dictionary.catalog.contactToBuy}
      </ContactTrigger>
      <p className="product-buy__note">{dictionary.catalog.catalogOnlyNote}</p>
    </>
  )
}

export function ProductPriceBlock({
  copy,
  dictionary,
  locale,
  variant,
  variants,
  currency,
  price,
  selectedWeight,
  availability,
  availabilityTone,
}: {
  copy: Copy
  dictionary: Dictionary
  locale: Locale
  variant: CommerceVariant | undefined
  variants: readonly CommerceVariant[]
  currency: string
  price: number | null
  selectedWeight: string | null
  availability: string
  availabilityTone: string
}) {
  return (
    <div className="product-buy__price">
      <div className="product-buy__price-main">
        <small className="product-buy__label">{copy.total}</small>
        {variant?.onSale && variant.originalPrice !== null ? (
          <s className="product-buy__original">
            {formatMoney(variant.originalPrice, currency, locale)}
          </s>
        ) : null}
        <span key={variant?.id} className="product-buy__amount jovy-pop">
          {price === null
            ? copy.priceUnavailable
            : formatMoney(price, currency, locale)}
        </span>
        {variant?.onSale ? <span className="product-buy__sale">{copy.onSale}</span> : null}
      </div>
      <div className="product-buy__price-meta">
        {price !== null ? (
          <span className="product-buy__vat">{dictionary.catalog.vatIncluded}</span>
        ) : null}
        <span className={`product-buy__availability ${availabilityTone}`.trim()}>
          {availability}
        </span>
        {selectedWeight || variants.length > 1 ? (
          <span className="product-buy__meta-line">
            {selectedWeight ? <strong>{selectedWeight}</strong> : null}
            {selectedWeight && variants.length > 1 ? <span aria-hidden="true"> · </span> : null}
            {variants.length > 1
              ? dictionary.catalog.presentationCount.replace("{{count}}", String(variants.length))
              : null}
          </span>
        ) : null}
      </div>
    </div>
  )
}

export function ProductVariantPicker({
  copy,
  dictionary,
  locale,
  variants,
  variant,
  currency,
  onSelect,
}: {
  copy: Copy
  dictionary: Dictionary
  locale: Locale
  variants: readonly CommerceVariant[]
  variant: CommerceVariant | undefined
  currency: string
  onSelect: (variantId: string) => void
}) {
  if (variants.length <= 1) return null
  return (
    <fieldset className="product-variants">
      <legend>{dictionary.catalog.choosePresentation}</legend>
      <div className="product-variants__options">
        {variants.map((item) => {
          const selected = item.id === variant?.id
          const itemAvailable = isVariantAvailable(item)
          return (
            <label
              key={item.id}
              className={`product-variant${selected ? " is-selected" : ""}${itemAvailable ? "" : " is-unavailable"}`}
            >
              <input
                type="radio"
                name="product-variant"
                value={item.id}
                checked={selected}
                aria-disabled={!itemAvailable}
                onChange={() => {
                  if (!itemAvailable) return
                  onSelect(item.id)
                }}
              />
              {item.onSale && item.originalPrice !== null ? (
                <span className="product-variant__flag">{copy.onSale}</span>
              ) : null}
              <span className="product-variant__weight">
                {weightLabel(item.title) ?? item.title}
              </span>
              <small className="product-variant__price">
                {item.price === null
                  ? copy.priceUnavailable
                  : formatMoney(item.price, item.currencyCode ?? currency, locale)}
                {item.onSale && item.originalPrice !== null ? (
                  <s className="product-variant__original">
                    {formatMoney(item.originalPrice, item.currencyCode ?? currency, locale)}
                  </s>
                ) : null}
              </small>
              {!itemAvailable ? (
                <span className="product-variant__unavailable">{copy.unavailable}</span>
              ) : null}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function ProductQuantityRow({
  copy,
  locale,
  variant,
  canBuy,
  adding,
  justAdded,
  quantity,
  quantityLimit,
  purchaseQuantity,
  onDecrease,
  onIncrease,
  onAdd,
}: {
  copy: Copy
  locale: Locale
  variant: CommerceVariant | undefined
  canBuy: boolean
  adding: boolean
  justAdded: boolean
  quantity: number
  quantityLimit: number
  purchaseQuantity: number
  onDecrease: () => void
  onIncrease: () => void
  onAdd: () => void
}) {
  return (
    <div className="product-buy__row">
      <div className="product-quantity" role="group" aria-label={copy.quantity}>
        <button
          type="button"
          onClick={onDecrease}
          disabled={quantity <= 1}
          aria-label={copy.decrease}
        >
          −
        </button>
        <output aria-live="polite">{purchaseQuantity}</output>
        <button
          type="button"
          onClick={onIncrease}
          disabled={quantity >= quantityLimit}
          aria-label={copy.increase}
        >
          +
        </button>
      </div>
      <button
        type="button"
        onClick={onAdd}
        disabled={!canBuy || adding}
        aria-busy={adding}
        className={`catalog-primary-button product-buy__primary ${justAdded ? "is-confirmed" : ""}`}
      >
        {adding ? (
          <>
            <span className="jovy-spinner" aria-hidden="true" />
            <span>{copy.adding}</span>
          </>
        ) : justAdded ? (
          <>✓ {copy.added}</>
        ) : (
          <>
            <CartIcon className="product-buy__cta-icon" aria-hidden="true" />
            <span>{copy.addToCart}</span>
          </>
        )}
      </button>
      {variant ? <SaveToList key={variant.id} variantId={variant.id} locale={locale} /> : null}
    </div>
  )
}

export function ProductStockNotices({
  copy,
  locale,
  variant,
  available,
  quantityLimit,
}: {
  copy: Copy
  locale: Locale
  variant: CommerceVariant | undefined
  available: boolean
  quantityLimit: number
}) {
  return (
    <>
      {variant?.manageInventory && !variant.allowBackorder ? (
        <p className="product-buy__note">
          {copy.maxQuantity.replace("{{count}}", String(quantityLimit))}
        </p>
      ) : null}
      {!available && variant && variant.manageInventory && !variant.allowBackorder && variant.price !== null ? (
        <RestockButton locale={locale} variantId={variant.id} />
      ) : null}
    </>
  )
}

export function ProductAssurance({ copy }: { copy: Copy }) {
  return (
    <div className="product-assurance">
      <div className="product-assurance__item" title={copy.assuranceMadeInDetail}>
        <PackageIcon />
        <span>
          <strong>{copy.madeIn}</strong>
          <span className="product-assurance__detail">{copy.assuranceMadeInDetail}</span>
        </span>
      </div>
      <div className="product-assurance__item" title={copy.assuranceSecureDetail}>
        <LockIcon />
        <span>
          <strong>{copy.assuranceSecureTitle}</strong>
          <span className="product-assurance__detail">{copy.assuranceSecureDetail}</span>
        </span>
      </div>
      <div className="product-assurance__item" title={copy.assuranceShippingDetail}>
        <TruckIcon />
        <span>
          <strong>{copy.assuranceShippingTitle}</strong>
          <span className="product-assurance__detail">{copy.assuranceShippingDetail}</span>
        </span>
      </div>
    </div>
  )
}

export function ProductDemoNote({ copy, price }: { copy: Copy; price: number | null }) {
  return (
    <p className="product-buy__note product-buy__note--demo">
      {price === null ? copy.priceUnavailable : copy.demoNote}
    </p>
  )
}

export function ProductStickyBuy({
  copy,
  locale,
  stickyVisible,
  canBuy,
  selectedWeight,
  productTitle,
  price,
  currency,
  adding,
  onAdd,
}: {
  copy: Copy
  locale: Locale
  stickyVisible: boolean
  canBuy: boolean
  selectedWeight: string | null
  productTitle: string
  price: number | null
  currency: string
  adding: boolean
  onAdd: () => void
}) {
  return (
    <div
      className={`product-sticky-buy ${stickyVisible && canBuy ? "is-visible" : ""}`}
      hidden={!(stickyVisible && canBuy)}
    >
      <span className="product-sticky-buy__price">
        {selectedWeight ?? productTitle}
        <strong>
          {price === null ? copy.priceUnavailable : formatMoney(price, currency, locale)}
        </strong>
      </span>
      <button
        type="button"
        onClick={onAdd}
        disabled={!canBuy || adding}
        className="product-sticky-buy__action"
      >
        {adding ? copy.adding : copy.addToCart}
      </button>
    </div>
  )
}
