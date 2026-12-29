"use client"

import { StatusBadge } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import { fulfillmentStatus, orderDate, orderNumber, orderStatus, paymentStatus } from "@/lib/commerce/order-status"
import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

export function OrderCardHeader({
  order,
  locale,
  spanish,
  units,
}: {
  order: CustomerOrder
  locale: Locale
  spanish: boolean
  units: number
}) {
  const date = orderDate(order.createdAt, locale)
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-base font-semibold text-jovy-ink">
          {spanish ? "Pedido" : "Order"} {orderNumber(order.displayId, order.id)}
        </p>
        <p className="mt-0.5 text-sm text-jovy-ink-soft">
          {date ?? (spanish ? "Fecha no disponible" : "Date unavailable")}
          {units ? ` · ${units} ${units === 1 ? (spanish ? "unidad" : "unit") : (spanish ? "unidades" : "units")}` : ""}
        </p>
      </div>
      <p className="text-lg font-semibold text-jovy-ink">{formatMoney(order.total, order.currencyCode, locale)}</p>
    </div>
  )
}

export function OrderCardStatuses({
  order,
  locale,
}: {
  order: CustomerOrder
  locale: Locale
}) {
  const status = orderStatus(order.status, locale)
  const payment = paymentStatus(order.paymentStatus, locale)
  const fulfillment = fulfillmentStatus(order.fulfillmentStatus, locale)
  return (
    <div className="flex flex-wrap gap-2">
      {status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : null}
      {payment ? <StatusBadge tone={payment.tone}>{payment.label}</StatusBadge> : null}
      {fulfillment && order.fulfillmentStatus !== "not_fulfilled" ? (
        <StatusBadge tone={fulfillment.tone}>{fulfillment.label}</StatusBadge>
      ) : null}
    </div>
  )
}

export function OrderCardItems({ order }: { order: CustomerOrder }) {
  if (!order.items.length) return null
  return (
    <div className="flex items-center gap-3">
      <div className="account-order-thumbs" aria-hidden="true">
        {order.items.slice(0, 4).map((item) => (
          <span key={item.id} className="account-order-thumb">
            {item.thumbnail ? (
              <img src={item.thumbnail} alt="" width={44} height={44} loading="lazy" className="h-full w-full object-contain p-1" />
            ) : (
              <span className="h-4 w-4 rounded-full bg-jovy-teal/20" />
            )}
          </span>
        ))}
      </div>
      <p className="min-w-0 text-sm text-jovy-ink-soft">
        {order.items.slice(0, 3).map((item) => item.title).join(" · ")}
        {order.items.length > 3 ? ` +${order.items.length - 3}` : ""}
      </p>
    </div>
  )
}

export function OrderCardPaymentHint({
  order,
  locale,
}: {
  order: CustomerOrder
  locale: Locale
}) {
  const payment = paymentStatus(order.paymentStatus, locale)
  if (!payment?.hint) return null
  return <p className="text-xs leading-5 text-jovy-ink-soft">{payment.hint}</p>
}
