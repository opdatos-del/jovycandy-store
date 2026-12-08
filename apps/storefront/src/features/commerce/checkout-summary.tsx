"use client"

import { formatMoney } from "@/lib/commerce/format"
import { visibleVariantTitle } from "@/lib/commerce/variant-label"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { StoreCart } from "@/lib/medusa/store"

import { CartTotals } from "./cart-totals"
import { CouponForm } from "./coupon-form"

/**
 * Resumen del pedido del checkout. Solo pinta lo que Medusa devolvió: no
 * recalcula descuentos, envío ni total. Se reutiliza en escritorio y en el
 * bloque expandible de móvil.
 */
export function CheckoutSummary({
  locale,
  dictionary,
  cart,
  disabled,
  syncing,
}: {
  locale: Locale
  dictionary: Dictionary
  cart: StoreCart
  disabled?: boolean
  syncing?: boolean
}) {
  const copy = dictionary.commerce
  const spanish = locale === "es"

  return (
    <div className="grid gap-5">
      <ul className="grid gap-3" aria-label={copy.orderSummary}>
        {cart.items.map((item) => (
          <li key={item.id} className="flex items-start gap-3">
            <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-jovy-ink-line bg-white">
              {item.thumbnail ? (
                <img src={item.thumbnail} alt="" width={56} height={56} loading="lazy" className="h-full w-full object-contain p-1" />
              ) : (
                <span aria-hidden="true" className="h-6 w-6 rounded-full bg-jovy-teal/20" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 block text-sm font-semibold leading-5 text-jovy-ink">
                {item.productTitle}
              </span>
              {visibleVariantTitle(item.variantTitle) ? (
                <span className="mt-0.5 block text-xs text-jovy-ink-soft">{visibleVariantTitle(item.variantTitle)}</span>
              ) : null}
              <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-jovy-ink-soft">
                <span className="inline-flex items-center rounded-full bg-jovy-cream px-2 py-0.5 font-semibold text-jovy-ink">
                  {item.quantity}×
                </span>
                <span>{formatMoney(item.unitPrice, cart.currencyCode, locale)} c/u</span>
              </span>
            </span>
            <span className="shrink-0 pt-0.5 text-sm font-semibold tabular-nums text-jovy-ink">
              {formatMoney(item.total, cart.currencyCode, locale)}
            </span>
          </li>
        ))}
      </ul>

      <div className="rounded-xl bg-jovy-cream px-4 py-4">
        <CartTotals
          cart={cart}
          dictionary={dictionary}
          locale={locale}
          disabled={disabled}
          syncing={syncing}
          showCoupon={false}
          variant="checkout"
        />
      </div>

      <details
        open={cart.promotions.length > 0}
        className="group min-w-0 rounded-xl border border-jovy-ink-line bg-white"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-sm font-medium text-jovy-ink">
          <span>{spanish ? "¿Tienes un cupón?" : "Have a coupon?"}</span>
          <span aria-hidden="true" className="text-jovy-ink-soft transition-transform group-open:rotate-180">
            ⌄
          </span>
        </summary>
        <div className="min-w-0 border-t border-jovy-ink-line px-4 py-3">
          <fieldset disabled={disabled} className="min-w-0">
            <CouponForm dictionary={dictionary} compact />
          </fieldset>
        </div>
      </details>
    </div>
  )
}
