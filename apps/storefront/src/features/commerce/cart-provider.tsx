"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { withRequestedQuantity } from "@/lib/commerce/cart-availability"
import {
  diffCartSnapshot,
  readCartSnapshot,
  shouldCompareSnapshot,
  writeCartSnapshot,
  type CartCommercialChanges,
} from "@/lib/commerce/cart-snapshot"
import type { StoreCart } from "@/lib/medusa/store"

type PendingLine =
  | { kind: "quantity"; quantity: number }
  | { kind: "remove" }

type LineWaiter = {
  kind: "quantity" | "remove"
  quantity?: number
  resolve: (cart: StoreCart) => void
  reject: (reason: unknown) => void
}

export type AddPreview = {
  productTitle: string
  variantTitle: string
  thumbnail: string | null
  unitPrice: number
  productHandle: string | null
  productId: string | null
}

type PendingAdd = { token: string; variantId: string; quantity: number; preview: AddPreview }

type CommerceContextValue = {
  cart: StoreCart | null
  loading: boolean
  /** Hay cambios aún no confirmados por Medusa. */
  syncing: boolean
  syncingItemIds: string[]
  /** Compatibilidad con cupones/formularios que deben esperar una mutación. */
  mutating: boolean
  error: string | null
  lineErrors: Record<string, string>
  /** Cambios comerciales detectados al volver a un carrito abandonado. */
  cartChanges: CartCommercialChanges | null
  open: boolean
  itemCount: number
  setOpen: (open: boolean) => void
  refresh: () => Promise<StoreCart | null>
  revalidate: () => Promise<StoreCart | null>
  addItem: (variantId: string, quantity?: number, preview?: AddPreview) => Promise<StoreCart>
  updateItem: (itemId: string, quantity: number) => Promise<StoreCart>
  stepItem: (itemId: string, delta: number) => Promise<StoreCart>
  removeItem: (itemId: string) => Promise<StoreCart>
  applyPromotion: (code: string) => Promise<StoreCart>
  removePromotion: (code: string) => Promise<StoreCart>
  clearError: () => void
  clearLineError: (itemId: string) => void
  dismissCartChanges: () => void
}

const CommerceContext = createContext<CommerceContextValue | null>(null)

type ApiPayload = { cart?: StoreCart | null; message?: string }

async function requestCart(path: string, init?: RequestInit): Promise<StoreCart | null> {
  const response = await fetch(path, {
    ...init,
    headers: {
      accept: "application/json",
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
    cache: "no-store",
  })
  const payload = (await response.json().catch(() => null)) as ApiPayload | null
  if (!response.ok) {
    throw new Error(payload?.message ?? "No se pudo completar la operación.")
  }
  return payload?.cart ?? null
}

/** Tiempo corto para unir clics rápidos; se validó con 5 clics seguidos. */
const LINE_DEBOUNCE_MS = 180

function applyPending(
  cart: StoreCart | null,
  pending: Record<string, PendingLine>,
  pendingAdds: PendingAdd[],
): StoreCart | null {
  if (!cart) return null
  if (!Object.keys(pending).length && !pendingAdds.length) return cart

  const items = cart.items.flatMap((item) => {
    const operation = pending[item.id]
    if (operation?.kind === "remove") return []
    if (operation?.kind !== "quantity") return [item]
    return [{
      ...item,
      quantity: operation.quantity,
      // Subtotal visual provisional. El total definitivo sigue siendo el de
      // Medusa y se marca como «actualizando» hasta reconciliar.
      total: item.unitPrice * operation.quantity,
      availability: withRequestedQuantity(item.availability, operation.quantity),
    }]
  })

  const existingVariants = new Set(items.map((item) => item.variantId).filter(Boolean))
  for (const addition of pendingAdds) {
    if (existingVariants.has(addition.variantId)) continue
    existingVariants.add(addition.variantId)
    items.push({
      id: `temp-${addition.token}`,
      variantId: addition.variantId,
      productId: addition.preview.productId,
      productHandle: addition.preview.productHandle,
      productTitle: addition.preview.productTitle,
      variantTitle: addition.preview.variantTitle,
      thumbnail: addition.preview.thumbnail,
      quantity: addition.quantity,
      unitPrice: addition.preview.unitPrice,
      total: addition.preview.unitPrice * addition.quantity,
      discountTotal: 0,
      availability: withRequestedQuantity(undefined, addition.quantity),
      provisional: true,
    })
  }

  return {
    ...cart,
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.total, 0),
  }
}

export function CommerceProvider({ children }: { children: ReactNode }) {
  const [confirmedCart, setConfirmedCart] = useState<StoreCart | null>(null)
  const [pending, setPending] = useState<Record<string, PendingLine>>({})
  const [pendingAdds, setPendingAdds] = useState<PendingAdd[]>([])
  const pendingAddsRef = useRef<PendingAdd[]>([])
  const [syncingItemIds, setSyncingItemIds] = useState<string[]>([])
  const [addingVariants, setAddingVariants] = useState<string[]>([])
  const [promoting, setPromoting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lineErrors, setLineErrors] = useState<Record<string, string>>({})
  const [cartChanges, setCartChanges] = useState<CartCommercialChanges | null>(null)
  const [open, setOpen] = useState(false)

  const confirmedRef = useRef<StoreCart | null>(null)
  const pendingRef = useRef<Record<string, PendingLine>>({})
  const inFlightRef = useRef<Set<string>>(new Set())
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
  const waitersRef = useRef<Map<string, LineWaiter[]>>(new Map())
  const channelRef = useRef<BroadcastChannel | null>(null)
  const requestId = useRef(0)
  const snapshotHydratedRef = useRef(false)

  const setPendingOperation = useCallback((itemId: string, operation: PendingLine | null) => {
    const next = { ...pendingRef.current }
    if (operation) next[itemId] = operation
    else delete next[itemId]
    pendingRef.current = next
    setPending(next)
  }, [])

  const updatePendingAdds = useCallback((updater: (current: PendingAdd[]) => PendingAdd[]) => {
    setPendingAdds((current) => {
      const next = updater(current)
      pendingAddsRef.current = next
      return next
    })
  }, [])

  const resolveWaiters = useCallback((cart: StoreCart) => {
    for (const [itemId, waiters] of waitersRef.current) {
      const item = cart.items.find((entry) => entry.id === itemId)
      const remaining: LineWaiter[] = []
      for (const waiter of waiters) {
        const done = waiter.kind === "remove" ? !item : Boolean(item)
        if (done) waiter.resolve(cart)
        else remaining.push(waiter)
      }
      if (remaining.length) waitersRef.current.set(itemId, remaining)
      else waitersRef.current.delete(itemId)
    }
  }, [])

  const rejectWaiters = useCallback((itemId: string, reason: unknown) => {
    const waiters = waitersRef.current.get(itemId)
    if (!waiters) return
    waitersRef.current.delete(itemId)
    for (const waiter of waiters) waiter.reject(reason)
  }, [])

  const applyServerCart = useCallback((next: StoreCart | null) => {
    if (!next) {
      confirmedRef.current = null
      setConfirmedCart(null)
      return true
    }
    const current = confirmedRef.current
    if (current && current.id === next.id && current.updatedAt && next.updatedAt &&
        Date.parse(next.updatedAt) < Date.parse(current.updatedAt)) {
      // Una respuesta vieja nunca debe revertir una confirmación más nueva.
      return false
    }
    confirmedRef.current = next
    setConfirmedCart(next)

    // Comparación comercial solo al volver al carrito (primera hidratación o
    // tras 30 minutos). El snapshot nunca sustituye el precio de Medusa.
    const firstHydration = !snapshotHydratedRef.current
    snapshotHydratedRef.current = true
    const previousSnapshot = readCartSnapshot(next.id)
    if (shouldCompareSnapshot(previousSnapshot, firstHydration)) {
      const changes = diffCartSnapshot(previousSnapshot, next)
      if (changes) setCartChanges(changes)
    }
    writeCartSnapshot(next)

    const itemIds = new Set(next.items.map((item) => item.id))
    setLineErrors((current) => {
      const entries = Object.entries(current).filter(([itemId]) => itemIds.has(itemId))
      return entries.length === Object.keys(current).length ? current : Object.fromEntries(entries)
    })

    const nextPending = { ...pendingRef.current }
    for (const [itemId, operation] of Object.entries(nextPending)) {
      const item = next.items.find((entry) => entry.id === itemId)
      if ((operation.kind === "remove" && !item) ||
          (operation.kind === "quantity" && item?.quantity === operation.quantity)) {
        delete nextPending[itemId]
      }
    }
    pendingRef.current = nextPending
    setPending(nextPending)
    resolveWaiters(next)
    return true
  }, [resolveWaiters])

  const revalidate = useCallback(async () => {
    const id = requestId.current + 1
    requestId.current = id
    try {
      const next = await requestCart("/api/cart")
      if (requestId.current === id) applyServerCart(next)
      return next
    } catch {
      return null
    }
  }, [applyServerCart])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      return await revalidate()
    } finally {
      setLoading(false)
    }
  }, [revalidate])

  useEffect(() => {
    let cancelled = false
    void requestCart("/api/cart")
      .then((next) => { if (!cancelled) applyServerCart(next) })
      .catch(() => { if (!cancelled) setConfirmedCart(null) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [applyServerCart])

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return
    const channel = new BroadcastChannel("jovy-cart")
    channel.onmessage = () => { void revalidate() }
    channelRef.current = channel
    return () => {
      channel.close()
      channelRef.current = null
    }
  }, [revalidate])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void revalidate()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [revalidate])

  useEffect(() => () => {
    for (const timer of timersRef.current.values()) clearTimeout(timer)
    timersRef.current.clear()
  }, [])

  const broadcastMutation = useCallback(() => {
    channelRef.current?.postMessage({ type: "cart-mutated", at: Date.now() })
  }, [])

  const drainLine = useCallback(async (itemId: string) => {
    if (inFlightRef.current.has(itemId)) return
    inFlightRef.current.add(itemId)
    setSyncingItemIds([...inFlightRef.current])
    try {
      while (true) {
        const operation = pendingRef.current[itemId]
        if (!operation) break
        try {
          const next = operation.kind === "remove"
            ? await requestCart(`/api/cart/items/${encodeURIComponent(itemId)}`, { method: "DELETE" })
            : await requestCart(`/api/cart/items/${encodeURIComponent(itemId)}`, {
                method: "PATCH",
                body: JSON.stringify({ quantity: operation.quantity }),
              })
          if (!next) throw new Error("No se pudo actualizar el carrito.")

          const applied = applyServerCart(next)
          if (!applied) {
            // Respuesta fuera de orden: la verdad se relee antes de continuar.
            await revalidate()
          }

          const confirmedItem = confirmedRef.current?.items.find((item) => item.id === itemId)
          const done = operation.kind === "remove" ? !confirmedItem : confirmedItem?.quantity === operation.quantity
          if (done) {
            setLineErrors((current) => {
              if (!current[itemId]) return current
              const copy = { ...current }
              delete copy[itemId]
              return copy
            })
          } else if (pendingRef.current[itemId] === operation) {
            // Medusa ajustó la cantidad (por stock u otra regla): no insistir
            // en un bucle; se muestra el valor real y se explica.
            setPendingOperation(itemId, null)
            setLineErrors((current) => ({
              ...current,
              [itemId]: "Medusa ajustó la cantidad disponible. Revisa el carrito.",
            }))
          }
          broadcastMutation()
        } catch (reason) {
          // Resultado incierto: reconciliar con la verdad del servidor antes
          // de permitir otro intento, para no duplicar ni perder líneas.
          await revalidate()
          if (pendingRef.current[itemId] === operation) setPendingOperation(itemId, null)
          const message = reason instanceof Error ? reason.message : "No se pudo actualizar el carrito."
          setLineErrors((current) => ({ ...current, [itemId]: message }))
          rejectWaiters(itemId, reason)
          break
        }
      }
    } finally {
      inFlightRef.current.delete(itemId)
      setSyncingItemIds([...inFlightRef.current])
    }
  }, [applyServerCart, broadcastMutation, rejectWaiters, revalidate, setPendingOperation])

  const scheduleLine = useCallback((itemId: string, delay: number) => {
    const existing = timersRef.current.get(itemId)
    if (existing) clearTimeout(existing)
    const timer = setTimeout(() => {
      timersRef.current.delete(itemId)
      void drainLine(itemId)
    }, delay)
    timersRef.current.set(itemId, timer)
  }, [drainLine])

  const waitForLine = useCallback((itemId: string, operation: PendingLine) => {
    return new Promise<StoreCart>((resolve, reject) => {
      const waiters = waitersRef.current.get(itemId) ?? []
      waiters.push({
        kind: operation.kind,
        quantity: operation.kind === "quantity" ? operation.quantity : undefined,
        resolve,
        reject,
      })
      waitersRef.current.set(itemId, waiters)
    })
  }, [])

  const updateItem = useCallback((itemId: string, quantity: number) => {
    const normalized = Math.min(99, Math.max(1, Math.trunc(quantity)))
    const confirmed = confirmedRef.current?.items.find((item) => item.id === itemId)
    if (!confirmed) return Promise.reject(new Error("El producto ya no está en el carrito."))
    const operation: PendingLine = { kind: "quantity", quantity: normalized }
    setPendingOperation(itemId, operation)
    setLineErrors((current) => {
      if (!current[itemId]) return current
      const copy = { ...current }
      delete copy[itemId]
      return copy
    })
    const result = waitForLine(itemId, operation)
    scheduleLine(itemId, LINE_DEBOUNCE_MS)
    return result
  }, [scheduleLine, setPendingOperation, waitForLine])

  const stepItem = useCallback((itemId: string, delta: number) => {
    // Se parte de la intención pendiente, no de la cantidad renderizada: dos
    // clics en el mismo frame deben sumar dos, no perder el primero.
    const pendingQuantity = pendingRef.current[itemId]
    const base = pendingQuantity?.kind === "quantity"
      ? pendingQuantity.quantity
      : confirmedRef.current?.items.find((item) => item.id === itemId)?.quantity
    if (typeof base !== "number") return Promise.reject(new Error("El producto ya no está en el carrito."))
    return updateItem(itemId, base + delta)
  }, [updateItem])

  const removeItem = useCallback((itemId: string) => {    const operation: PendingLine = { kind: "remove" }
    setPendingOperation(itemId, operation)
    const result = waitForLine(itemId, operation)
    scheduleLine(itemId, 0)
    return result
  }, [scheduleLine, setPendingOperation, waitForLine])

  const addItem = useCallback(async (variantId: string, quantity = 1, preview?: AddPreview) => {
    setAddingVariants((current) => current.includes(variantId) ? current : [...current, variantId])
    setError(null)
    const token = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const existing = confirmedRef.current?.items.some((item) => item.variantId === variantId)
    const pending = pendingAddsRef.current.some((item) => item.variantId === variantId)
    const optimistic = Boolean(preview && preview.unitPrice > 0 && !existing && !pending)
    if (optimistic && preview) {
      updatePendingAdds((current) => [...current, { token, variantId, quantity, preview }])
    }
    try {
      const next = await requestCart("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ variant_id: variantId, quantity }),
      })
      if (!next) throw new Error("No se pudo actualizar el carrito.")
      updatePendingAdds((current) => current.filter((item) => item.token !== token))
      applyServerCart(next)
      broadcastMutation()
      return next
    } catch (reason) {
      // La línea provisional nunca es verdad comercial: se retira y se relee
      // el carrito para no duplicar un alta cuyo resultado sea incierto.
      updatePendingAdds((current) => current.filter((item) => item.token !== token))
      await revalidate()
      const message = reason instanceof Error ? reason.message : "No se pudo agregar el producto."
      setError(message)
      throw reason
    } finally {
      setAddingVariants((current) => current.filter((id) => id !== variantId))
      updatePendingAdds((current) => current.filter((item) => item.token !== token))
    }
  }, [applyServerCart, broadcastMutation, revalidate, updatePendingAdds])

  const applyPromotion = useCallback(async (code: string) => {
    setPromoting(true)
    setError(null)
    try {
      const next = await requestCart("/api/cart/promotions", {
        method: "POST",
        body: JSON.stringify({ code }),
      })
      if (!next) throw new Error("No se pudo aplicar el cupón.")
      applyServerCart(next)
      broadcastMutation()
      return next
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "No se pudo aplicar el cupón."
      setError(message)
      throw reason
    } finally {
      setPromoting(false)
    }
  }, [applyServerCart, broadcastMutation])

  const removePromotion = useCallback(async (code: string) => {
    setPromoting(true)
    setError(null)
    try {
      const next = await requestCart("/api/cart/promotions", {
        method: "DELETE",
        body: JSON.stringify({ code }),
      })
      if (!next) throw new Error("No se pudo retirar el cupón.")
      applyServerCart(next)
      broadcastMutation()
      return next
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "No se pudo retirar el cupón."
      setError(message)
      throw reason
    } finally {
      setPromoting(false)
    }
  }, [applyServerCart, broadcastMutation])

  const cart = useMemo(() => applyPending(confirmedCart, pending, pendingAdds), [confirmedCart, pending, pendingAdds])
  const syncing = Object.keys(pending).length > 0 || syncingItemIds.length > 0 || addingVariants.length > 0 || pendingAdds.length > 0 || promoting
  const mutating = syncing

  const value = useMemo<CommerceContextValue>(
    () => ({
      cart,
      loading,
      syncing,
      syncingItemIds,
      mutating,
      error,
      lineErrors,
      cartChanges,
      open,
      itemCount: cart?.itemCount ?? 0,
      setOpen,
      refresh,
      revalidate,
      addItem,
      updateItem,
      stepItem,
      removeItem,
      applyPromotion,
      removePromotion,
      clearError: () => setError(null),
      clearLineError: (itemId: string) => setLineErrors((current) => {
        if (!current[itemId]) return current
        const copy = { ...current }
        delete copy[itemId]
        return copy
      }),
      dismissCartChanges: () => setCartChanges(null),
    }),
    [
      cart, loading, syncing, syncingItemIds, mutating, error, lineErrors, cartChanges, open,
      refresh, revalidate, addItem, updateItem, stepItem, removeItem, applyPromotion, removePromotion,
    ],
  )

  return <CommerceContext.Provider value={value}>{children}</CommerceContext.Provider>
}

export function useCommerce() {
  const context = useContext(CommerceContext)
  if (!context) throw new Error("useCommerce debe usarse dentro de CommerceProvider")
  return context
}
