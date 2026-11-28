"use client"

import Link from "next/link"
import { useRef, useState } from "react"

import { Button, StatusBadge } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import { fulfillmentStatus, orderDate, orderNumber, orderStatus, paymentStatus } from "@/lib/commerce/order-status"
import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"
import { useToast } from "@/features/commerce/toast-provider"

type ReorderReport = {
  added: number
  skipped: Array<{ id: string; title: string; reason: "unavailable" | "unverified" }>
}

export function BuyAgainButton({
  order,
  locale,
  variant = "secondary",
}: {
  order: CustomerOrder
  locale: Locale
  variant?: "primary" | "secondary"
}) {
  const spanish = locale === "es"
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState<ReorderReport | null>(null)
  const inFlight = useRef(false)
  const { refresh } = useCommerce()
  const { notify } = useToast()

  async function buyAgain() {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setReport(null)
    try {
      const result = await jsonRequest<ReorderReport>(
        `/api/account/orders/${encodeURIComponent(order.id)}`,
        { method: "POST" },
      )
      setReport(result)
      await refresh()
      notify({
        title: result.added
          ? (spanish ? "Productos agregados al carrito" : "Products added to your cart")
          : (spanish ? "No se pudo agregar ningún producto" : "No products could be added"),
        description: result.added
          ? (spanish ? `${result.added} unidades disponibles.` : `${result.added} available units.`)
          : (spanish ? "Revisa disponibilidad y precios actuales." : "Check current availability and prices."),
        tone: result.added ? "success" : "info",
      })
    } catch (reason) {
      notify({
        title: spanish ? "No se pudo repetir la compra" : "Could not buy again",
        description: reason instanceof Error ? reason.message : undefined,
        tone: "error",
      })
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-2">
      <Button variant={variant} size="sm" onClick={() => void buyAgain()} disabled={busy}>
        {busy ? (spanish ? "Agregando…" : "Adding…") : (spanish ? "Volver a comprar" : "Buy again")}
      </Button>
      {report ? (
        <div className="text-xs leading-5 text-jovy-ink-soft" role="status">
          <p>{spanish ? `${report.added} unidades en tu carrito.` : `${report.added} units in your cart.`}</p>
          {report.skipped.length ? (
            <p>
              {spanish ? "No disponibles: " : "Unavailable: "}
              {report.skipped.map((item) => item.title).join(", ")}
            </p>
          ) : null}
          <Link href={`/${locale}/carrito`} className="font-semibold text-jovy-ink underline underline-offset-4">
            {spanish ? "Ver carrito" : "View cart"}
          </Link>
        </div>
      ) : null}
    </div>
  )
}

export function OrderCard({ order, locale }: { order: CustomerOrder; locale: Locale }) {
  const spanish = locale === "es"
  const status = orderStatus(order.status, locale)
  const payment = paymentStatus(order.paymentStatus, locale)
  const fulfillment = fulfillmentStatus(order.fulfillmentStatus, locale)
  const date = orderDate(order.createdAt, locale)
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <article className="grid gap-4 rounded-jovy border border-jovy-ink-line bg-white p-4 shadow-jovy-card sm:p-5">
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

      <div className="flex flex-wrap gap-2">
        {status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : null}
        {payment ? <StatusBadge tone={payment.tone}>{payment.label}</StatusBadge> : null}
        {fulfillment && order.fulfillmentStatus !== "not_fulfilled" ? (
          <StatusBadge tone={fulfillment.tone}>{fulfillment.label}</StatusBadge>
        ) : null}
      </div>

      {order.items.length ? (
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2" aria-hidden="true">
            {order.items.slice(0, 4).map((item) => (
              <span key={item.id} className="grid h-11 w-11 place-items-center overflow-hidden rounded-full border-2 border-white bg-jovy-sand">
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
      ) : null}

      {payment?.hint ? <p className="text-xs leading-5 text-jovy-ink-soft">{payment.hint}</p> : null}

      <div className="flex flex-wrap items-center gap-3 border-t border-jovy-ink-line pt-4">
        <Link href={`/${locale}/cuenta/pedidos/${encodeURIComponent(order.id)}`} className="text-sm font-semibold text-jovy-ink underline underline-offset-4">
          {spanish ? "Ver detalle" : "View details"}
        </Link>
        <BuyAgainButton order={order} locale={locale} />
      </div>
    </article>
  )
}
