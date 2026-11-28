"use client"

import { Alert } from "@/components/ui/primitives"
import type { CartCommercialChanges } from "@/lib/commerce/cart-snapshot"
import type { Locale } from "@/lib/i18n"

/**
 * Aviso de cambios comerciales al recuperar un carrito abandonado.
 * No modifica precios ni promociones: solo explica lo que Medusa devolvió.
 */
export function CartChangesNotice({
  locale,
  changes,
  onDismiss,
}: {
  locale: Locale
  changes: CartCommercialChanges
  onDismiss: () => void
}) {
  const spanish = locale === "es"
  const details: string[] = []
  if (changes.priceChanged > 0) {
    details.push(
      spanish
        ? `${changes.priceChanged} ${changes.priceChanged === 1 ? "producto cambió" : "productos cambiaron"} de precio o descuento.`
        : `${changes.priceChanged} ${changes.priceChanged === 1 ? "product changed" : "products changed"} in price or discount.`,
    )
  }
  if (changes.promotionsChanged) {
    details.push(spanish
      ? "Las promociones aplicadas al carrito cambiaron."
      : "The promotions applied to the cart changed.")
  }

  return (
    <Alert tone="warning" title={spanish ? "Actualizamos tu carrito" : "We updated your cart"} className="mb-4">
      <p>
        {spanish
          ? "El precio vigente es el que muestra Medusa ahora. Revisa el resumen antes de pagar."
          : "The current price is the one Medusa shows now. Review the summary before paying."}
      </p>
      {details.length ? <p className="mt-1 font-medium">{details.join(" ")}</p> : null}
      <button
        type="button"
        onClick={onDismiss}
        className="mt-2 min-h-8 text-xs font-semibold underline underline-offset-4"
      >
        {spanish ? "Entendido" : "Got it"}
      </button>
    </Alert>
  )
}
