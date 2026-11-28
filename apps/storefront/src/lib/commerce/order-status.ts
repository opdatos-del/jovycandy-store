import type { Locale } from "@/lib/i18n"

/**
 * Traduce los estados de Medusa a lenguaje de comprador. Nunca se muestra un
 * código técnico en la interfaz; `payment_status = authorized` se explica como
 * autorización pendiente de captura, jamás como pago cobrado.
 */

export type StatusTone = "neutral" | "success" | "warning" | "danger" | "info"

type Entry = { es: string; en: string; tone: StatusTone; hintEs?: string; hintEn?: string }

const ORDER_STATUS: Record<string, Entry> = {
  pending: { es: "Pendiente de preparación", en: "Preparing", tone: "warning" },
  completed: { es: "Completado", en: "Completed", tone: "success" },
  canceled: { es: "Cancelado", en: "Canceled", tone: "danger" },
  draft: { es: "Borrador", en: "Draft", tone: "neutral" },
  archived: { es: "Archivado", en: "Archived", tone: "neutral" },
  requires_action: { es: "Requiere una acción", en: "Action required", tone: "warning" },
}

const PAYMENT_STATUS: Record<string, Entry> = {
  not_paid: { es: "Sin pago", en: "Not paid", tone: "neutral" },
  awaiting: { es: "Esperando pago", en: "Awaiting payment", tone: "warning" },
  authorized: {
    es: "Pago autorizado",
    en: "Payment authorized",
    tone: "warning",
    hintEs: "Tu banco aprobó el importe; se cargará cuando preparemos el pedido.",
    hintEn: "Your bank approved the amount; it will be charged when we prepare the order.",
  },
  partially_authorized: { es: "Autorización parcial", en: "Partially authorized", tone: "warning" },
  captured: { es: "Pagado", en: "Paid", tone: "success" },
  partially_captured: { es: "Pagado en parte", en: "Partially paid", tone: "info" },
  refunded: { es: "Reembolsado", en: "Refunded", tone: "info" },
  partially_refunded: { es: "Reembolso parcial", en: "Partially refunded", tone: "info" },
  canceled: { es: "Pago cancelado", en: "Payment canceled", tone: "danger" },
  failed: { es: "Pago rechazado", en: "Payment failed", tone: "danger" },
  requires_action: { es: "Pago pendiente de autenticación", en: "Payment needs authentication", tone: "warning" },
}

const FULFILLMENT_STATUS: Record<string, Entry> = {
  not_fulfilled: { es: "Sin preparar", en: "Not prepared", tone: "neutral" },
  partially_fulfilled: { es: "Preparado en parte", en: "Partially prepared", tone: "info" },
  fulfilled: { es: "Preparado", en: "Prepared", tone: "success" },
  partially_shipped: { es: "Enviado en parte", en: "Partially shipped", tone: "info" },
  shipped: { es: "Enviado", en: "Shipped", tone: "success" },
  partially_delivered: { es: "Entregado en parte", en: "Partially delivered", tone: "info" },
  delivered: { es: "Entregado", en: "Delivered", tone: "success" },
  canceled: { es: "Envío cancelado", en: "Fulfillment canceled", tone: "danger" },
  requires_action: { es: "Envío requiere una acción", en: "Fulfillment needs action", tone: "warning" },
}

function lookup(table: Record<string, Entry>, status: string | null | undefined, locale: Locale) {
  if (!status) return null
  const entry = table[status]
  const spanish = locale === "es"
  return {
    label: entry ? (spanish ? entry.es : entry.en) : status.replaceAll("_", " "),
    tone: entry?.tone ?? "neutral",
    hint: entry ? (spanish ? entry.hintEs : entry.hintEn) ?? null : null,
  } as const
}

export const orderStatus = (status: string | null | undefined, locale: Locale) =>
  lookup(ORDER_STATUS, status, locale)

export const paymentStatus = (status: string | null | undefined, locale: Locale) =>
  lookup(PAYMENT_STATUS, status, locale)

export const fulfillmentStatus = (status: string | null | undefined, locale: Locale) =>
  lookup(FULFILLMENT_STATUS, status, locale)

export function orderDate(value: string | null | undefined, locale: Locale) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en", {
    timeZone: "America/Mexico_City",
    dateStyle: "medium",
  }).format(date)
}

export function orderNumber(displayId: number | null | undefined, fallback: string) {
  return displayId ? `#${displayId}` : fallback
}
