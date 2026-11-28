"use client"

import { formatMoney } from "@/lib/commerce/format"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { StoreCart } from "@/lib/medusa/store"

import { CouponForm } from "./coupon-form"
import { useCommerce } from "./cart-provider"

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
}: {
  locale: Locale
  dictionary: Dictionary
  cart: StoreCart
  disabled?: boolean
}) {
  const copy = dictionary.commerce
  const { mutating } = useCommerce()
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
              <span className="block text-sm font-semibold leading-5 text-jovy-ink">
                {item.productTitle}
              </span>
              {item.variantTitle ? (
                <span className="block text-xs text-jovy-ink-soft">{item.variantTitle}</span>
              ) : null}
              <span className="mt-0.5 block text-xs text-jovy-ink-soft">
                {item.quantity} × {formatMoney(item.unitPrice, cart.currencyCode, locale)}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold text-jovy-ink">
              {formatMoney(item.total, cart.currencyCode, locale)}
            </span>
          </li>
        ))}
      </ul>

      <fieldset disabled={disabled || mutating} className="border-t border-jovy-ink-line pt-4">
        <CouponForm dictionary={dictionary} compact />
      </fieldset>

      <dl className="grid gap-2 border-t border-jovy-ink-line pt-4 text-sm">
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
                  : (spanish ? "Gratis" : "Free"))
              : (spanish ? "Por calcular" : "Calculated next")}
          </dd>
        </div>
        <div className="mt-1 flex justify-between gap-4 border-t border-jovy-ink-line pt-3 text-base font-semibold text-jovy-ink">
          <dt>{copy.total}</dt>
          <dd>{formatMoney(cart.total, cart.currencyCode, locale)}</dd>
        </div>
      </dl>
      {!cart.shippingMethodId ? (
        <p className="text-xs leading-5 text-jovy-ink-soft">
          {spanish
            ? "El envío se confirma en el siguiente paso antes de pagar."
            : "Shipping is confirmed in the next step before payment."}
        </p>
      ) : null}
    </div>
  )
}
