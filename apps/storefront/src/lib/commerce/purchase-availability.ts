import type { CommerceProduct, CommerceVariant } from "@/lib/medusa/store"

export function isVariantAvailable(variant: CommerceVariant | undefined): boolean {
  if (!variant || variant.price === null) return false
  if (!variant.manageInventory || variant.allowBackorder) return true
  return (variant.inventoryQuantity ?? 0) > 0
}

export function canPurchaseVariant(
  commerce: CommerceProduct | null,
  variant: CommerceVariant | undefined,
  catalogOnly: boolean,
): boolean {
  const ownedVariant = commerce?.variants.find((item) => item.id === variant?.id)
  return Boolean(
    commerce && !catalogOnly && ownedVariant && isVariantAvailable(ownedVariant),
  )
}
