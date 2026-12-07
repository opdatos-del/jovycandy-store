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

/**
 * Límite de unidades que la ficha permite añadir. Sin inventario gestionado o
 * con backorder el techo es comercial, no físico; con inventario real se usa
 * la cantidad disponible y se acota al máximo de línea de la tienda.
 */
export function maxPurchasableQuantity(variant: CommerceVariant | undefined): number {
  if (!variant || !variant.manageInventory || variant.allowBackorder) return 99
  return Math.min(99, Math.max(0, Math.floor(variant.inventoryQuantity ?? 0)))
}
