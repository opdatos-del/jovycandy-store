"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { Card, EmptyState, LoadingBlock, SectionTitle, StatusBadge, buttonClass } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import { fulfillmentStatus, orderDate, orderNumber, orderStatus, paymentStatus } from "@/lib/commerce/order-status"
import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"

import { BuyAgainButton } from "./order-card"

export function AccountOrderDetail({ locale, orderId }: { locale: Locale; orderId: string }) {
  const spanish = locale === "es"
  const [order, setOrder] = useState<CustomerOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    void jsonRequest<{ order: CustomerOrder }>(`/api/account/orders/${encodeURIComponent(orderId)}`, { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setOrder(result.order) })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo cargar el pedido." : "We couldn't load the order."))
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [orderId, spanish])

  if (loading) return <LoadingBlock label={spanish ? "Cargando pedido…" : "Loading order…"} />

  if (error || !order) {
    return (
      <EmptyState
        title={spanish ? "Pedido no disponible" : "Order unavailable"}
        description={error || (spanish ? "No encontramos este pedido en tu cuenta." : "We couldn't find this order in your account.")}
        action={<Link href={`/${locale}/cuenta/pedidos`} className={buttonClass("primary", "sm")}>{spanish ? "Volver a mis pedidos" : "Back to my orders"}</Link>}
      />
    )
  }

  const status = orderStatus(order.status, locale)
  const payment = paymentStatus(order.paymentStatus, locale)
  const fulfillment = fulfillmentStatus(order.fulfillmentStatus, locale)
  const date = orderDate(order.createdAt, locale)
  const address = order.shippingAddress

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={`/${locale}/cuenta/pedidos`} className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4">
            {spanish ? "← Volver a mis pedidos" : "← Back to my orders"}
          </Link>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-jovy-ink">
            {spanish ? "Pedido" : "Order"} {orderNumber(order.displayId, order.id)}
          </h2>
          <p className="mt-1 text-sm text-jovy-ink-soft">
            {date ?? (spanish ? "Fecha no disponible" : "Date unavailable")}
            {order.email ? ` · ${order.email}` : ""}
          </p>
        </div>
        <BuyAgainButton order={order} locale={locale} variant="primary" />
      </div>

      <div className="flex flex-wrap gap-2">
        {status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : null}
        {payment ? <StatusBadge tone={payment.tone}>{payment.label}</StatusBadge> : null}
        {fulfillment ? <StatusBadge tone={fulfillment.tone}>{fulfillment.label}</StatusBadge> : null}
      </div>

      {payment?.hint ? (
        <p className="rounded-xl border border-jovy-ink-line bg-jovy-sand px-4 py-3 text-sm leading-6 text-jovy-ink-soft">
          {payment.hint}
        </p>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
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
                <span className="shrink-0 text-sm font-semibold text-jovy-ink">{formatMoney(item.total, order.currencyCode, locale)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-4">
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

          <Card className="p-5">
            <SectionTitle>{spanish ? "Envío y seguimiento" : "Shipping and tracking"}</SectionTitle>
            <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
              {order.fulfillmentStatus && order.fulfillmentStatus !== "not_fulfilled"
                ? (spanish ? "El estado de preparación se muestra arriba." : "The fulfillment status is shown above.")
                : (spanish ? "Aún no hay preparación ni número de guía para este pedido." : "There is no fulfillment or tracking number for this order yet.")}
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
