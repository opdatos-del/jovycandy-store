"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { useCommerce } from "@/features/commerce/cart-provider"
import { useToast } from "@/features/commerce/toast-provider"
import { resolveCardVisual } from "@/lib/commerce/card-visual"
import {
  getProductPresentations,
  lowestVariantPrice,
  summarizePresentations,
} from "@/lib/commerce/product-presentations"
import {
  canPurchaseVariant,
  isVariantAvailable,
} from "@/lib/commerce/purchase-availability"
import { visibleVariantTitle } from "@/lib/commerce/variant-label"
import { sortByWeight } from "@/lib/commerce/weight"
import type { CmsProduct } from "@/lib/cms/client"
import type { ProductRatingPublicSummary } from "@/lib/medusa/product-rating-types"
import type { CommerceProduct } from "@/lib/medusa/store"
import type { Dictionary, Locale } from "@/lib/i18n"

import {
  resolveCardImage,
  resolveCardSrcSet,
  resolveQuickAddLabel,
  resolveRatingDisplay,
} from "./product-card-model"
import { CatalogCardAddButton, CatalogCardContent } from "./product-card-parts"

export type ViewableProduct = CmsProduct & { handle: string }
export type CatalogProduct = ViewableProduct & {
  commerce: CommerceProduct | null
  rating?: ProductRatingPublicSummary | null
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
  const image = resolveCardImage(product)
  const srcSet = resolveCardSrcSet(product)
  const visual = resolveCardVisual(product.commerce?.cardVisual ?? null, {
    familyPreset: product.family?.cardPreset ?? null,
  })
  const presentations = getProductPresentations(product.commerce)
  const size = summarizePresentations(product.commerce, product.gramaje)
  const price = lowestVariantPrice(product.commerce)
  const ratingDisplay = resolveRatingDisplay(product, dictionary)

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

  const quickAddLabel = resolveQuickAddLabel(added, product.title, dictionary)

  return (
    <article
      className={`catalog-card${canQuickAdd ? " catalog-card--addable" : ""}`}
      data-card-visual={visual.mode}
    >
      <Link className="catalog-card__link" href={endpoint}>
        <CatalogCardContent
          product={product}
          dictionary={dictionary}
          locale={locale}
          fallbackFamily={fallbackFamily}
          image={image}
          imageSrcSet={srcSet}
          visual={visual}
          priority={priority}
          size={size}
          presentationCount={presentations.length}
          price={price}
          rating={ratingDisplay.rating}
          ratingAverage={ratingDisplay.average}
          ratingLabel={ratingDisplay.label}
          canQuickAdd={canQuickAdd}
        />
      </Link>
      {canQuickAdd ? (
        <CatalogCardAddButton
          added={added}
          adding={adding}
          ariaLabel={quickAddLabel}
          buttonLabel={dictionary.catalog.addToCart}
          onClick={() => void handleQuickAdd()}
        />
      ) : null}
    </article>
  )
}
