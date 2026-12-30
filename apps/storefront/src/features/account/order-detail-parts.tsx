"use client"

import Link from "next/link"

import { Card, EmptyState, LoadingBlock, SectionTitle, StatusBadge, buttonClass } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import { fulfillmentStatus, orderDate, orderNumber, orderStatus, paymentStatus } from "@/lib/commerce/order-status"
import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

import { BuyAgainButton } from "./order-card"

export function OrderDetailLoading({ spanish }: { spanish: boolean }) {
  return <LoadingBlock label={spanish ? "Cargando pedido…" : "Loading order…"} />
}

export function OrderDetailUnavailable({
  locale,
  spanish,
  error,
}: {
  locale: Locale
  spanish: boolean
  error: string
}) {
  return (
    <EmptyState
      title={spanish ? "Pedido no disponible" : "Order unavailable"}
      description={error || (spanish ? "No encontramos este pedido en tu cuenta." : "We couldn't find this order in your account.")}
      action={<Link href={`/${locale}/cuenta/pedidos`} className={buttonClass("primary", "sm")}>{spanish ? "Volver a mis pedidos" : "Back to my orders"}</Link>}
    />
  )
}

export function OrderDetailHeader({
  order,
  locale,
  spanish,
}: {
  order: CustomerOrder
  locale: Locale
  spanish: boolean
}) {
  const date = orderDate(order.createdAt, locale)
  return (
    <div className="account-order-head flex flex-wrap items-start justify-between gap-3">
      <div>
        <Link href={`/${locale}/cuenta/pedidos`} className="account-back-link">
          {spanish ? "← Volver a mis pedidos" : "← Back to my orders"}
        </Link>
        <h2 className="account-heading mt-2">
          {spanish ? "Pedido" : "Order"} {orderNumber(order.displayId, order.id)}
        </h2>
        <p className="mt-1 text-sm text-jovy-ink-soft">
          {date ?? (spanish ? "Fecha no disponible" : "Date unavailable")}
          {order.email ? ` · ${order.email}` : ""}
        </p>
      </div>
      <BuyAgainButton order={order} locale={locale} variant="primary" />
    </div>
  )
}

export function OrderDetailStatuses({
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
      {fulfillment ? <StatusBadge tone={fulfillment.tone}>{fulfillment.label}</StatusBadge> : null}
    </div>
  )
}

export function OrderDetailHint({
  order,
  locale,
}: {
  order: CustomerOrder
  locale: Locale
}) {
  const payment = paymentStatus(order.paymentStatus, locale)
  if (!payment?.hint) return null
  return (
    <p className="account-hint">
      {payment.hint}
    </p>
  )
}

export function OrderDetailItems({
  order,
  locale,
  spanish,
}: {
  order: CustomerOrder
  locale: Locale
  spanish: boolean
}) {
  return (
    <Card className="p-0">
      <div className="border-b border-jovy-ink-line p-5">
        <SectionTitle>{spanish ? "Productos" : "Products"}</SectionTitle>
      </div>
      <ul className="divide-y divide-jovy-ink-line">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-start gap-3 p-4 sm:p-5">
            <span className="account-order-item__thumb">
              {item.thumbnail ? (
                <img src={item.thumbnail} alt="" width={64} height={64} loading="lazy" className="h-full w-full object-contain p-1.5" />
              ) : (
                <span aria-hidden="true" className="h-6 w-6 rounded-full bg-jovy-teal/20" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold leading-5 text-jovy-ink">{item.title}</span>
              {item.variantTitle ? <span className="block text-xs text-jovy-ink-soft">{item.variantTitle}</span> : null}
              <span className="mt-1 block text-xs text-jovy-ink-soft">
                {item.quantity} × {formatMoney(item.unitPrice, order.currencyCode, locale)}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold text-jovy-ink">{formatMoney(item.total, order.currencyCode, locale)}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function OrderDetailTotals({
  order,
  locale,
  spanish,
}: {
  order: CustomerOrder
  locale: Locale
  spanish: boolean
}) {
  return (
    <Card className="p-5">
      <SectionTitle>{spanish ? "Resumen de importes" : "Amount summary"}</SectionTitle>
      <dl className="mt-3 grid gap-2 text-sm">
        <div className="flex justify-between gap-3 text-jovy-ink-soft">
          <dt>{spanish ? "Subtotal" : "Subtotal"}</dt>
          <dd>{formatMoney(order.subtotal, order.currencyCode, locale)}</dd>
        </div>
        {order.discountTotal ? (
          <div className="flex justify-between gap-3 text-jovy-teal-deep">
            <dt>{spanish ? "Descuento" : "Discount"}</dt>
            <dd>-{formatMoney(order.discountTotal, order.currencyCode, locale)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3 text-jovy-ink-soft">
          <dt>{spanish ? "Envío" : "Shipping"}</dt>
          <dd>{order.shippingTotal > 0 ? formatMoney(order.shippingTotal, order.currencyCode, locale) : (spanish ? "Gratis" : "Free")}</dd>
        </div>
        <div className="mt-1 flex justify-between gap-3 border-t border-jovy-ink-line pt-3 text-base font-semibold text-jovy-ink">
          <dt>{spanish ? "Total" : "Total"}</dt>
          <dd>{formatMoney(order.total, order.currencyCode, locale)}</dd>
        </div>
      </dl>
    </Card>
  )
}

export function OrderDetailAddress({
  order,
  spanish,
}: {
  order: CustomerOrder
  spanish: boolean
}) {
  const address = order.shippingAddress
  return (
    <Card className="p-5">
      <SectionTitle>{spanish ? "Dirección de entrega" : "Delivery address"}</SectionTitle>
      {address?.address_1 ? (
        <address className="mt-3 grid gap-0.5 text-sm not-italic leading-6 text-jovy-ink-soft">
          <span className="font-semibold text-jovy-ink">{address.first_name} {address.last_name}</span>
          <span>{address.address_1}{address.address_2 ? `, ${address.address_2}` : ""}</span>
          <span>{address.city}, {address.province} {address.postal_code}</span>
          <span>{address.country_code?.toUpperCase()}</span>
          {address.phone ? <span>{address.phone}</span> : null}
        </address>
      ) : (
        <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
          {spanish ? "Medusa no devolvió la dirección de este pedido." : "Medusa did not return the address for this order."}
        </p>
      )}
    </Card>
  )
}

export function OrderDetailTracking({
  order,
  spanish,
}: {
  order: CustomerOrder
  spanish: boolean
}) {
  return (
    <Card className="p-5">
      <SectionTitle>{spanish ? "Envío y seguimiento" : "Shipping and tracking"}</SectionTitle>
      <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
        {order.fulfillmentStatus && order.fulfillmentStatus !== "not_fulfilled"
          ? (spanish ? "El estado de preparación se muestra arriba." : "The fulfillment status is shown above.")
          : (spanish ? "Aún no hay preparación ni número de guía para este pedido." : "There is no fulfillment or tracking number for this order yet.")}
      </p>
    </Card>
  )
}
