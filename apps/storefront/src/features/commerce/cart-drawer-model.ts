import type { Dictionary } from "@/lib/i18n"
import type { StoreCart } from "@/lib/medusa/store"

export function cartDrawerTitle(cart: StoreCart | null, copy: Dictionary["commerce"]): string {
  if (cart?.itemCount) {
    return `${cart.itemCount} ${cart.itemCount === 1 ? copy.item : copy.items}`
  }
  return copy.emptyCart
}

export function cartErrorMessage(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback
}
