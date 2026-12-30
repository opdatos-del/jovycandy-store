"use client"

import type { Dictionary, Locale } from "@/lib/i18n"
import type { StoreCart } from "@/lib/medusa/store"

import {
  CartDiscountRow,
  CartShippingRow,
  CartSubtotalRow,
  CartTotalRow,
} from "./cart-totals-parts"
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
        <CartSubtotalRow cart={cart} copy={copy} locale={locale} />
        <CartDiscountRow cart={cart} copy={copy} locale={locale} />
        <CartShippingRow
          cart={cart}
          copy={copy}
          locale={locale}
          checkout={checkout}
          pendingShipping={pendingShipping}
          spanish={spanish}
        />
        <CartTotalRow
          cart={cart}
          copy={copy}
          locale={locale}
          checkout={checkout}
          pendingShipping={pendingShipping}
          spanish={spanish}
        />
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
