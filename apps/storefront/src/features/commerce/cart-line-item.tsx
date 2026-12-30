"use client"

import type { Dictionary, Locale } from "@/lib/i18n"
import type { StoreCartItem } from "@/lib/medusa/store"

import { lineItemStockMessage } from "./cart-line-item-model"
import {
  LineItemAvailability,
  LineItemFooter,
  LineItemMedia,
  LineItemPrice,
  LineItemQuantity,
  LineItemTitle,
} from "./cart-line-item-parts"

type Props = {
  item: StoreCartItem
  currencyCode: string
  locale: Locale
  copy: Dictionary["commerce"]
  disabled?: boolean
  pending?: boolean
  compact?: boolean
  onStep: (itemId: string, delta: number) => void
  onRemove: (itemId: string) => void
  onAdjust?: (itemId: string, quantity: number) => void
  onNavigate?: () => void
}

/**
 * Línea de carrito compartida por la página y el drawer.
 * La cantidad y el total siempre provienen del carrito devuelto por Medusa.
 */
export function CartLineItem({
  item,
  currencyCode,
  locale,
  copy,
  disabled = false,
  pending = false,
  compact = false,
  onStep,
  onRemove,
  onAdjust,
  onNavigate,
}: Props) {
  const productHref = item.productHandle
    ? `/${locale}/productos/${encodeURIComponent(item.productHandle)}`
    : null
  const locked = disabled || Boolean(item.provisional)
  const availability = item.availability
  const availableQuantity = availability.availableQuantity
  const limited = availability.status === "limited" && availableQuantity !== null
  const stockMessage = lineItemStockMessage(item, copy)

  return (
    <article
      className={`grid ${compact ? "grid-cols-[64px_minmax(0,1fr)] gap-3 py-4" : "grid-cols-[80px_minmax(0,1fr)] gap-4 py-5"}`}
      aria-busy={pending}
    >
      <LineItemMedia item={item} compact={compact} />

      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <LineItemTitle item={item} productHref={productHref} onNavigate={onNavigate} />
            <LineItemAvailability
              item={item}
              locale={locale}
              copy={copy}
              limited={limited}
              availableQuantity={availableQuantity}
              stockMessage={stockMessage}
              onAdjust={onAdjust}
            />
          </div>
          <LineItemPrice
            item={item}
            currencyCode={currencyCode}
            locale={locale}
            copy={copy}
            pending={pending}
          />
        </div>

        <LineItemQuantity
          item={item}
          currencyCode={currencyCode}
          locale={locale}
          copy={copy}
          locked={locked}
          onStep={onStep}
        />

        <LineItemFooter
          item={item}
          currencyCode={currencyCode}
          locale={locale}
          copy={copy}
          pending={pending}
          locked={locked}
          onRemove={onRemove}
        />
      </div>
    </article>
  )
}
