import type { StoreCart } from "@/lib/medusa/store"

/**
 * Snapshot mínimo del carrito para detectar cambios comerciales entre visitas.
 *
 * No guarda precios como fuente de verdad: solo sirve para comparar lo que
 * Medusa devolvió la última vez. El precio vigente siempre es el del carrito
 * actual. Sin datos personales.
 */
const KEY_PREFIX = "jovy.cart.snapshot.v1:"
export const CART_SNAPSHOT_RETURN_MS = 30 * 60 * 1000

type SnapshotItem = {
  unitPrice: number
  discountTotal: number
}

export type CartSnapshot = {
  cartId: string
  items: Record<string, SnapshotItem>
  promotions: string[]
  discountTotal: number
  savedAt: number
}

export type CartCommercialChanges = {
  priceChanged: number
  promotionsChanged: boolean
  previousSavedAt: number
}

function storage(): Storage | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function readCartSnapshot(cartId: string, target: Storage | null = storage()): CartSnapshot | null {
  if (!target) return null
  try {
    const raw = target.getItem(`${KEY_PREFIX}${cartId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CartSnapshot> | null
    if (!parsed || parsed.cartId !== cartId || !parsed.items || !Array.isArray(parsed.promotions) ||
        typeof parsed.savedAt !== "number") return null
    return {
      cartId,
      items: parsed.items as Record<string, SnapshotItem>,
      promotions: parsed.promotions.filter((code): code is string => typeof code === "string"),
      discountTotal: typeof parsed.discountTotal === "number" ? parsed.discountTotal : 0,
      savedAt: parsed.savedAt,
    }
  } catch {
    return null
  }
}

export function writeCartSnapshot(cart: StoreCart, target: Storage | null = storage()): CartSnapshot | null {
  if (!target || !cart.id) return null
  const snapshot: CartSnapshot = {
    cartId: cart.id,
    items: Object.fromEntries(
      cart.items.map((item) => [item.id, {
        unitPrice: item.unitPrice,
        discountTotal: item.discountTotal,
      }]),
    ),
    promotions: cart.promotions.map((promotion) => promotion.code.toUpperCase()).sort(),
    discountTotal: cart.discountTotal,
    savedAt: Date.now(),
  }
  try {
    target.setItem(`${KEY_PREFIX}${cart.id}`, JSON.stringify(snapshot))
    return snapshot
  } catch {
    // Almacenamiento lleno o bloqueado: el carrito sigue siendo la verdad.
    return null
  }
}

export function diffCartSnapshot(
  previous: CartSnapshot | null,
  cart: StoreCart,
): CartCommercialChanges | null {
  if (!previous || previous.cartId !== cart.id) return null

  let priceChanged = 0
  for (const item of cart.items) {
    const before = previous.items[item.id]
    if (!before) continue
    if (before.unitPrice !== item.unitPrice || before.discountTotal !== item.discountTotal) {
      priceChanged += 1
    }
  }

  const currentPromotions = cart.promotions.map((promotion) => promotion.code.toUpperCase()).sort()
  const promotionsChanged =
    currentPromotions.length !== previous.promotions.length ||
    currentPromotions.some((code, index) => code !== previous.promotions[index]) ||
    previous.discountTotal !== cart.discountTotal

  if (!priceChanged && !promotionsChanged) return null
  return { priceChanged, promotionsChanged, previousSavedAt: previous.savedAt }
}

/**
 * Solo se compara en la primera hidratación o cuando el snapshot tiene más de
 * 30 minutos. Así un cupón aplicado por el propio comprador no se presenta como
 * un cambio inesperado.
 */
export function shouldCompareSnapshot(previous: CartSnapshot | null, firstHydration: boolean): boolean {
  if (!previous) return false
  return firstHydration || Date.now() - previous.savedAt >= CART_SNAPSHOT_RETURN_MS
}
