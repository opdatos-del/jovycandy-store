import type { Dictionary } from "@/lib/i18n"
import type { StoreCartItem } from "@/lib/medusa/store"

export type CommerceCopy = Dictionary["commerce"]

export function lineItemStockMessage(item: StoreCartItem, copy: CommerceCopy): string | null {
  const status = item.availability.status
  if (status === "out_of_stock") return copy.outOfStock
  if (status === "unavailable") return copy.itemUnavailable
  if (status === "not_checked") return copy.inventoryUnverified
  return null
}
