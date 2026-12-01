"use client"

import { formatMoney } from "@/lib/commerce/format"
import { visibleVariantTitle } from "@/lib/commerce/variant-label"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { StoreCart } from "@/lib/medusa/store"

import { CartTotals } from "./cart-totals"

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
              <span className="block text-sm font-semibold leading-5 text-jovy-ink">
                {item.productTitle}
              </span>
              {visibleVariantTitle(item.variantTitle) ? (
                <span className="block text-xs text-jovy-ink-soft">{visibleVariantTitle(item.variantTitle)}</span>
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

      <div className="border-t border-jovy-ink-line pt-4">
        <CartTotals cart={cart} dictionary={dictionary} locale={locale} disabled={disabled} syncing={syncing} />
      </div>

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
