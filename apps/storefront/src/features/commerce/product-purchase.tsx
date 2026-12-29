"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { ContactTrigger } from "@/components/contact-trigger"
import { MessageIcon } from "@/components/icons"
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
import { initialVariantId, resolveAvailability } from "./product-purchase-model"
import {
  CatalogOnlyActions,
  ProductAssurance,
  ProductDemoNote,
  ProductPriceBlock,
  ProductQuantityRow,
  ProductStickyBuy,
  ProductStockNotices,
  ProductVariantPicker,
} from "./product-purchase-parts"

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
  const [variantId, setVariantId] = useState<string>(() => initialVariantId(variants))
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
  const availability = resolveAvailability(variant, copy)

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

  return (
    <div className="product-buy" ref={rootRef}>
      {catalogOnly ? (
        <CatalogOnlyActions dictionary={dictionary} />
      ) : (
        <>
          <ProductPriceBlock
            copy={copy}
            dictionary={dictionary}
            locale={locale}
            variant={variant}
            variants={variants}
            currency={currency}
            price={price}
            selectedWeight={selectedWeight}
            availability={availability.label}
            availabilityTone={availability.tone}
          />
          <ProductVariantPicker
            copy={copy}
            dictionary={dictionary}
            locale={locale}
            variants={variants}
            variant={variant}
            currency={currency}
            onSelect={(nextVariantId) => {
              setVariantId(nextVariantId)
              setQuantity(1)
            }}
          />
          <ProductQuantityRow
            copy={copy}
            locale={locale}
            variant={variant}
            canBuy={canBuy}
            adding={adding}
            justAdded={justAdded}
            quantity={quantity}
            quantityLimit={quantityLimit}
            purchaseQuantity={purchaseQuantity}
            onDecrease={() => setQuantity((value) => Math.max(1, value - 1))}
            onIncrease={() => setQuantity((value) => Math.min(quantityLimit, value + 1))}
            onAdd={() => void add()}
          />
          <ProductStockNotices
            copy={copy}
            locale={locale}
            variant={variant}
            available={available}
            quantityLimit={quantityLimit}
          />
          <ProductAssurance copy={copy} />
          <ProductDemoNote copy={copy} price={price} />
        </>
      )}

      <ContactTrigger className="catalog-secondary-button product-buy__secondary">
        <MessageIcon aria-hidden="true" />
        {dictionary.catalog.askQuestion}
      </ContactTrigger>

      <ProductStickyBuy
        copy={copy}
        locale={locale}
        stickyVisible={stickyVisible}
        canBuy={canBuy}
        selectedWeight={selectedWeight}
        productTitle={productTitle}
        price={price}
        currency={currency}
        adding={adding}
        onAdd={() => void add()}
      />
    </div>
  )
}
