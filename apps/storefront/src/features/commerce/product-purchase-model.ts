import { isVariantAvailable } from "@/lib/commerce/purchase-availability"
import type { Dictionary } from "@/lib/i18n"
import type { CommerceVariant } from "@/lib/medusa/store"

export function initialVariantId(variants: readonly CommerceVariant[]): string {
  return variants.find(isVariantAvailable)?.id ?? variants[0]?.id ?? ""
}

export function resolveAvailability(
  variant: CommerceVariant | undefined,
  copy: Dictionary["commerce"],
): { label: string; tone: string } {
  if (!variant) return { label: copy.unavailable, tone: "is-unavailable" }
  if (variant.price === null) return { label: copy.priceUnavailable, tone: "is-unavailable" }
  if (!isVariantAvailable(variant)) return { label: copy.itemUnavailable, tone: "is-unavailable" }
  if (!variant.manageInventory) return { label: copy.inventoryUnverified, tone: "is-neutral" }
  if (variant.allowBackorder) return { label: copy.backorder, tone: "" }
  return { label: copy.available, tone: "" }
}
