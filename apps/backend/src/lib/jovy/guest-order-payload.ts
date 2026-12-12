type GuestOrderItem = {
  id?: unknown
  title?: unknown
  product_title?: unknown
  variant_title?: unknown
  variantTitle?: unknown
  quantity?: unknown
  unit_price?: unknown
  total?: unknown
  thumbnail?: unknown
}

type GuestOrder = {
  id?: unknown
  display_id?: unknown
  status?: unknown
  total?: unknown
  currency_code?: unknown
  created_at?: unknown
  subtotal?: unknown
  item_subtotal?: unknown
  shipping_total?: unknown
  discount_total?: unknown
  payment_status?: unknown
  fulfillment_status?: unknown
  items?: unknown
}

export type PublicGuestOrder = {
  id: string
  display_id: number | null
  status: string
  total: number
  currency_code: string
  created_at: string | null
  subtotal: number
  shipping_total: number
  discount_total: number
  payment_status: string | null
  fulfillment_status: string | null
  items: Array<{
    id: string
    title: string
    variant_title: string | null
    quantity: number
    unit_price: number
    total: number
    thumbnail: string | null
  }>
}

function numberOrZero(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

function stringOrNull(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null
}

/**
 * Proyección pública del pedido invitado. No incluye correo, direcciones,
 * customer_id, payment_collections, metadata, raw_* ni IDs de pago.
 */
export function sanitizeGuestOrder(input: unknown): PublicGuestOrder | null {
  if (!input || typeof input !== "object") return null
  const source = input as GuestOrder
  const rawItems = Array.isArray(source.items) ? source.items : []
  const items = rawItems.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return []
    const item = raw as GuestOrderItem
    if (typeof item.id !== "string" || !item.id) return []
    const quantity = numberOrZero(item.quantity)
    const unitPrice = numberOrZero(item.unit_price)
    return [{
      id: item.id,
      title: String(item.title ?? item.product_title ?? ""),
      variant_title: stringOrNull(item.variant_title ?? item.variantTitle),
      quantity,
      unit_price: unitPrice,
      total: numberOrZero(item.total) || unitPrice * quantity,
      thumbnail: stringOrNull(item.thumbnail),
    }]
  })
  const subtotal = numberOrZero(source.subtotal ?? source.item_subtotal) ||
    items.reduce((sum, item) => sum + item.total, 0)

  return {
    id: String(source.id ?? ""),
    display_id:
      typeof source.display_id === "number" && Number.isFinite(source.display_id)
        ? source.display_id
        : null,
    status: String(source.status ?? "pending"),
    total: numberOrZero(source.total),
    currency_code: String(source.currency_code ?? "mxn"),
    created_at: stringOrNull(source.created_at),
    subtotal,
    shipping_total: numberOrZero(source.shipping_total),
    discount_total: numberOrZero(source.discount_total),
    payment_status: stringOrNull(source.payment_status),
    fulfillment_status: stringOrNull(source.fulfillment_status),
    items,
  }
}
