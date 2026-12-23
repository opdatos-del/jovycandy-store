"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { ContactTrigger } from "@/components/contact-trigger"
import { LockIcon, MessageIcon, TruckIcon } from "@/components/icons"
import { CartIcon, PackageIcon } from "@/components/icons-animated"
import { formatMoney } from "@/lib/commerce/format"
import { variantGrams } from "@/lib/commerce/product-presentations"
import {
  canPurchaseVariant,
  isVariantAvailable,
  maxPurchasableQuantity,
} from "@/lib/commerce/purchase-availability"
import { visibleVariantTitle } from "@/lib/commerce/variant-label"
import { sortByWeight, weightLabel } from "@/lib/commerce/weight"
import type { CommerceProduct } from "@/lib/medusa/store"
import type { Dictionary, Locale } from "@/lib/i18n"

import { useCommerce } from "./cart-provider"
import { useToast } from "./toast-provider"
import { SaveToList } from "./save-to-list"
import { RestockButton } from "./restock-button"

type ProductPurchaseProps = {
  locale: Locale
  dictionary: Dictionary
  commerce: CommerceProduct | null
  catalogOnly: boolean
  productTitle: string
  fallbackWeight?: string | null
}


export function ProductPurchase({
  locale,
  dictionary,
  commerce,
  catalogOnly,
  productTitle,
  fallbackWeight,
}: ProductPurchaseProps) {
  const copy = dictionary.commerce
  const { addItem } = useCommerce()
  const { notify } = useToast()
  const rootRef = useRef<HTMLDivElement>(null)
  const confirmationTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [stickyVisible, setStickyVisible] = useState(false)

  const variants = useMemo(
    () => sortByWeight(commerce?.variants ?? []),
    [commerce],
  )
  const [variantId, setVariantId] = useState<string>(
    variants.find(isVariantAvailable)?.id ?? variants[0]?.id ?? "",
  )
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)
  const [justAdded, setJustAdded] = useState(false)

  const variant = variants.find((item) => item.id === variantId) ?? variants[0]
  const price = variant?.price ?? null
  const currency = variant?.currencyCode ?? "mxn"
  const available = isVariantAvailable(variant)
  const quantityLimit = maxPurchasableQuantity(variant)
  const purchaseQuantity = Math.min(quantity, Math.max(1, quantityLimit))
  const canBuy = canPurchaseVariant(commerce, variant, catalogOnly)
  const selectedWeight = weightLabel(variant?.title) ?? fallbackWeight ?? null
  const selectedGrams = variant ? variantGrams(variant) : null
  const unitPrice =
    price !== null && selectedGrams ? (price / selectedGrams) * 100 : null

  useEffect(() => {
    if (!selectedWeight) return
    window.dispatchEvent(
      new CustomEvent("jovy:variant-weight", { detail: selectedWeight }),
    )
  }, [selectedWeight])

  useEffect(() => {
    const node = rootRef.current
    if (!node || typeof IntersectionObserver === "undefined") return

    const observer = new IntersectionObserver(
      ([entry]) => setStickyVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: "-80px 0px 0px 0px", threshold: 0 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(
    () => () => {
      if (confirmationTimer.current) clearTimeout(confirmationTimer.current)
    },
    [],
  )

  const add = async () => {
    if (!variant || !canBuy || adding) return
    setAdding(true)
    try {
      await addItem(variant.id, purchaseQuantity, {
        productTitle,
        variantTitle: visibleVariantTitle(variant.title),
        thumbnail: commerce?.thumbnail ?? null,
        unitPrice: price ?? 0,
        productHandle: commerce?.handle ?? null,
        productId: commerce?.id ?? null,
      })
      notify({
        title: copy.addedToCart,
        description: `${productTitle}${visibleVariantTitle(variant.title) ? ` · ${weightLabel(variant.title) ?? variant.title}` : ""}`,
      })
      setJustAdded(true)
      confirmationTimer.current = setTimeout(() => setJustAdded(false), 1600)
    } catch (reason) {
      notify({
        title: copy.cartError,
        description: reason instanceof Error ? reason.message : copy.cartErrorLead,
        tone: "error",
      })
    } finally {
      setAdding(false)
    }
  }

  const availability = !variant
    ? copy.unavailable
    : variant.price === null
      ? copy.priceUnavailable
      : !variant.manageInventory
        ? copy.inventoryUnverified
        : variant.allowBackorder
          ? copy.backorder
          : available
            ? copy.available
            : copy.itemUnavailable

  const availabilityTone =
    !variant || variant.price === null || !available
      ? "is-unavailable"
      : !variant.manageInventory
        ? "is-neutral"
        : ""

  return (
    <div className="product-buy" ref={rootRef}>
      {catalogOnly ? (
        <>
          <ContactTrigger className="catalog-primary-button product-buy__primary product-buy__primary--contact">
            {dictionary.catalog.contactToBuy}
          </ContactTrigger>
          <p className="product-buy__note">{dictionary.catalog.catalogOnlyNote}</p>
        </>
      ) : (
        <>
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
              {unitPrice !== null ? (
                <>
                  <span className="product-buy__unit-label">
                    {dictionary.catalog.pricePer100g}
                  </span>
                  <strong className="product-buy__unit-price">
                    {formatMoney(unitPrice, currency, locale)} / 100 g
                  </strong>
                  <span className="product-buy__vat">{dictionary.catalog.vatIncluded}</span>
                </>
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

          {variants.length > 1 ? (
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
                          setVariantId(item.id)
                          setQuantity(1)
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
          ) : null}

          <div className="product-buy__row">
            <div className="product-quantity" role="group" aria-label={copy.quantity}>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={quantity <= 1}
                aria-label={copy.decrease}
              >
                −
              </button>
              <output aria-live="polite">{purchaseQuantity}</output>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(quantityLimit, value + 1))}
                disabled={quantity >= quantityLimit}
                aria-label={copy.increase}
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={() => void add()}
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
          </div>

          {variant?.manageInventory && !variant.allowBackorder ? (
            <p className="product-buy__note">
              {copy.maxQuantity.replace("{{count}}", String(quantityLimit))}
            </p>
          ) : null}

          {!available && variant && variant.manageInventory && !variant.allowBackorder && variant.price !== null ? (
            <RestockButton locale={locale} variantId={variant.id} />
          ) : null}

          {variant ? <SaveToList key={variant.id} variantId={variant.id} locale={locale} /> : null}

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

          <p className="product-buy__note product-buy__note--demo">
            {price === null ? copy.priceUnavailable : copy.demoNote}
          </p>
        </>
      )}

      <ContactTrigger className="catalog-secondary-button product-buy__secondary">
        <MessageIcon aria-hidden="true" />
        {dictionary.catalog.askQuestion}
      </ContactTrigger>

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
          onClick={() => void add()}
          disabled={!canBuy || adding}
          className="product-sticky-buy__action"
        >
          {adding ? copy.adding : copy.addToCart}
        </button>
      </div>
    </div>
  )
}
