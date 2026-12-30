import Link from "next/link"

import { Card, SectionTitle, StatusBadge, buttonClass } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import {
  fulfillmentStatus,
  orderDate,
  orderNumber,
  orderStatus,
  paymentStatus,
} from "@/lib/commerce/order-status"
import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

export function GuestOrderHeader({
  locale,
  order,
  spanish,
}: {
  locale: Locale
  order: CustomerOrder
  spanish: boolean
}) {
  const date = orderDate(order.createdAt, locale)
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-jovy-teal-deep">
        {spanish ? "Estado de tu pedido" : "Your order status"}
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-jovy-ink sm:text-4xl">
        {spanish ? "Pedido" : "Order"} {orderNumber(order.displayId, order.id)}
      </h1>
      <p className="mt-1 text-sm text-jovy-ink-soft">
        {date ?? (spanish ? "Fecha no disponible" : "Date unavailable")}
      </p>
    </div>
  )
}

export function GuestOrderStatuses({
  locale,
  order,
}: {
  locale: Locale
  order: CustomerOrder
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

export function GuestOrderNotices({
  locale,
  order,
  spanish,
}: {
  locale: Locale
  order: CustomerOrder
  spanish: boolean
}) {
  const payment = paymentStatus(order.paymentStatus, locale)
  const canceled = order.status === "canceled"
  return (
    <>
      {canceled ? (
        <p className="rounded-xl border border-jovy-berry/30 bg-white px-4 py-3 text-sm leading-6 text-jovy-ink">
          {spanish
            ? "Este pedido fue cancelado. Si había un pago autorizado, ya no se cobrará; los importes mostrados son el histórico del pedido."
            : "This order was canceled. Any authorized payment will not be charged; the amounts shown are the order history."}
        </p>
      ) : null}

      {payment?.hint ? (
        <p className="rounded-xl border border-jovy-ink-line bg-jovy-sand px-4 py-3 text-sm leading-6 text-jovy-ink-soft">
          {payment.hint}
        </p>
      ) : null}
    </>
  )
}

export function GuestOrderItems({
  locale,
  order,
  spanish,
}: {
  locale: Locale
  order: CustomerOrder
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
            <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-jovy-ink-line bg-white">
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
            <span className="shrink-0 text-sm font-semibold text-jovy-ink">
              {formatMoney(item.total, order.currencyCode, locale)}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function GuestOrderTotals({
  locale,
  order,
  spanish,
}: {
  locale: Locale
  order: CustomerOrder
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
          <dd>
            {order.shippingTotal > 0
              ? formatMoney(order.shippingTotal, order.currencyCode, locale)
              : spanish ? "Gratis" : "Free"}
          </dd>
        </div>
        <div className="mt-1 flex justify-between gap-3 border-t border-jovy-ink-line pt-3 text-base font-semibold text-jovy-ink">
          <dt>{spanish ? "Total" : "Total"}</dt>
          <dd>{formatMoney(order.total, order.currencyCode, locale)}</dd>
        </div>
      </dl>
    </Card>
  )
}

export function GuestOrderLinks({
  locale,
  spanish,
}: {
  locale: Locale
  spanish: boolean
}) {
  return (
    <div className="flex flex-wrap gap-3">
      <Link href={`/${locale}/catalogo`} className={buttonClass("primary", "md")}>
        {spanish ? "Volver al catálogo" : "Back to catalog"}
      </Link>
      <Link href={`/${locale}/pedido/recuperar`} className={buttonClass("secondary", "md")}>
        {spanish ? "Recuperar otro pedido" : "Recover another order"}
      </Link>
    </div>
  )
}
