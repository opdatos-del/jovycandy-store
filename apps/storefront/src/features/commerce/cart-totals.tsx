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
  variant = "default",
}: {
  cart: StoreCart
  dictionary: Dictionary
  locale: Locale
  disabled?: boolean
  showCoupon?: boolean
  syncing?: boolean
  className?: string
  /** `checkout` agrupa totales y aclara que el envío aún no está incluido. */
  variant?: "default" | "checkout"
}) {
  const copy = dictionary.commerce
  const spanish = locale === "es"
  const checkout = variant === "checkout"
  const pendingShipping = !cart.shippingMethodId

  return (
    <div className={`grid gap-5 ${className ?? ""}`}>
      {showCoupon ? (
        <fieldset disabled={disabled} className="min-w-0 border-b border-jovy-ink-line pb-5">
          <CouponForm dictionary={dictionary} compact />
        </fieldset>
      ) : null}
      <dl className={checkout ? "grid gap-2.5 text-sm" : "grid gap-2 text-sm"}>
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
        {checkout && pendingShipping ? (
          <p className="text-xs leading-5 text-jovy-ink-soft">
            {spanish
              ? "El envío se suma al elegir el método de entrega."
              : "Shipping is added once you choose a delivery method."}
          </p>
        ) : null}
      </dl>
      {syncing ? (
        <p role="status" className="text-xs text-jovy-ink-soft">{copy.totalUpdating}</p>
      ) : null}
    </div>
  )
}
