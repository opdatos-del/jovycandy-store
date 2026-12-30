"use client"

import { formatMoney } from "@/lib/commerce/format"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { StoreCart } from "@/lib/medusa/store"

type CartCopy = Dictionary["commerce"]

export function CartSubtotalRow({
  cart,
  copy,
  locale,
}: {
  cart: StoreCart
  copy: CartCopy
  locale: Locale
}) {
  return (
    <div className="flex justify-between gap-4 text-jovy-ink-soft">
      <dt>{copy.subtotal}</dt>
      <dd>{formatMoney(cart.subtotal, cart.currencyCode, locale)}</dd>
    </div>
  )
}

export function CartDiscountRow({
  cart,
  copy,
  locale,
}: {
  cart: StoreCart
  copy: CartCopy
  locale: Locale
}) {
  if (!cart.discountTotal) return null
  return (
    <div className="flex justify-between gap-4 text-jovy-teal-deep">
      <dt>{copy.discount}</dt>
      <dd>-{formatMoney(cart.discountTotal, cart.currencyCode, locale)}</dd>
    </div>
  )
}

export function CartShippingRow({
  cart,
  copy,
  locale,
  checkout,
  pendingShipping,
  spanish,
}: {
  cart: StoreCart
  copy: CartCopy
  locale: Locale
  checkout: boolean
  pendingShipping: boolean
  spanish: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-jovy-ink-soft">
      <dt>
        {copy.shipping}
        {checkout && pendingShipping ? (
          <span className="mt-0.5 block text-xs font-normal text-jovy-ink-soft/80">
            {spanish ? "Se calcula con tu dirección" : "Calculated from your address"}
          </span>
        ) : null}
      </dt>
      <dd>
        {cart.shippingMethodId
          ? (cart.shippingTotal > 0
              ? formatMoney(cart.shippingTotal, cart.currencyCode, locale)
              : copy.freeShipping)
          : copy.shippingPending}
      </dd>
    </div>
  )
}

export function CartTotalRow({
  cart,
  copy,
  locale,
  checkout,
  pendingShipping,
  spanish,
}: {
  cart: StoreCart
  copy: CartCopy
  locale: Locale
  checkout: boolean
  pendingShipping: boolean
  spanish: boolean
}) {
  return (
    <div
      className={
        checkout
          ? "mt-1 flex items-baseline justify-between gap-4 border-t border-jovy-ink-line pt-3 text-jovy-ink"
          : "mt-1 flex justify-between gap-4 border-t border-jovy-ink-line pt-3 text-base font-semibold text-jovy-ink"
      }
    >
      <dt className={checkout ? "text-base font-semibold" : undefined}>
        {checkout && pendingShipping
          ? (spanish ? "Total parcial" : "Partial total")
          : copy.total}
      </dt>
      <dd className={checkout ? "text-xl font-semibold tabular-nums" : undefined}>
        {formatMoney(cart.total, cart.currencyCode, locale)}
      </dd>
    </div>
  )
}
