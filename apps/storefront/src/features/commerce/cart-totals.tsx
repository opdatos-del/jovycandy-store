"use client"

import { formatMoney } from "@/lib/commerce/format"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { StoreCart } from "@/lib/medusa/store"

import { CouponForm } from "./coupon-form"

/**
 * Totales y cupón compartidos por carrito, drawer y resumen del checkout.
 * No calcula importes: refleja el carrito que devolvió Medusa.
 */
export function CartTotals({
  cart,
  dictionary,
  locale,
  disabled = false,
  showCoupon = true,
  syncing = false,
  className,
}: {
  cart: StoreCart
  dictionary: Dictionary
  locale: Locale
  disabled?: boolean
  showCoupon?: boolean
  syncing?: boolean
  className?: string
}) {
  const copy = dictionary.commerce

  return (
    <div className={`grid gap-5 ${className ?? ""}`}>
      {showCoupon ? (
        <fieldset disabled={disabled} className="border-b border-jovy-ink-line pb-5">
          <CouponForm dictionary={dictionary} compact />
        </fieldset>
      ) : null}
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between gap-4 text-jovy-ink-soft">
          <dt>{copy.subtotal}</dt>
          <dd>{formatMoney(cart.subtotal, cart.currencyCode, locale)}</dd>
        </div>
        {cart.discountTotal ? (
          <div className="flex justify-between gap-4 text-jovy-teal-deep">
            <dt>{copy.discount}</dt>
            <dd>-{formatMoney(cart.discountTotal, cart.currencyCode, locale)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-4 text-jovy-ink-soft">
          <dt>{copy.shipping}</dt>
          <dd>
            {cart.shippingMethodId
              ? (cart.shippingTotal > 0
                  ? formatMoney(cart.shippingTotal, cart.currencyCode, locale)
                  : copy.freeShipping)
              : copy.shippingPending}
          </dd>
        </div>
        <div className="mt-1 flex justify-between gap-4 border-t border-jovy-ink-line pt-3 text-base font-semibold text-jovy-ink">
          <dt>{copy.total}</dt>
          <dd>{formatMoney(cart.total, cart.currencyCode, locale)}</dd>
        </div>
      </dl>
      {syncing ? (
        <p role="status" className="text-xs text-jovy-ink-soft">{copy.totalUpdating}</p>
      ) : null}
    </div>
  )
}
