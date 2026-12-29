"use client"

import Link from "next/link"
import { useRef, useState } from "react"

import { Button } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"
import { useToast } from "@/features/commerce/toast-provider"

import {
  OrderCardHeader,
  OrderCardItems,
  OrderCardPaymentHint,
  OrderCardStatuses,
} from "./order-card-parts"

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
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <article className="grid gap-4 jovy-card p-4 sm:p-5">
      <OrderCardHeader order={order} locale={locale} spanish={spanish} units={units} />
      <OrderCardStatuses order={order} locale={locale} />
      <OrderCardItems order={order} />
      <OrderCardPaymentHint order={order} locale={locale} />

      <div className="flex flex-wrap items-center gap-3 border-t border-jovy-ink-line pt-4">
        <Link href={`/${locale}/cuenta/pedidos/${encodeURIComponent(order.id)}`} className="text-sm font-semibold text-jovy-ink underline underline-offset-4">
          {spanish ? "Ver detalle" : "View details"}
        </Link>
        <BuyAgainButton order={order} locale={locale} />
      </div>
    </article>
  )
}
