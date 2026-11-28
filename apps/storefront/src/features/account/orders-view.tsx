"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { Button, EmptyState, LoadingBlock, buttonClass } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"

import { useAccount } from "./account-context"
import { OrderCard } from "./order-card"

type OrdersPage = { orders: CustomerOrder[]; count: number; limit: number; offset: number }

const PAGE_SIZE = 6

export function AccountOrdersView({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const { customer } = useAccount()
  const [page, setPage] = useState<OrdersPage | null>(null)
  const [offset, setOffset] = useState(0)
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void jsonRequest<OrdersPage>(`/api/account/orders?offset=${offset}&limit=${PAGE_SIZE}`, { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setPage(result) })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : (spanish ? "No se pudieron cargar tus pedidos." : "We couldn't load your orders."))
      })
    return () => controller.abort()
  }, [offset, retry, spanish, customer.id])

  function navigate(next: number) {
    setPage(null)
    setError("")
    setOffset(next)
  }

  const pages = page ? Math.max(1, Math.ceil(page.count / page.limit)) : 1
  const current = page ? Math.floor(page.offset / page.limit) + 1 : 1

  return (
    <div className="grid gap-5">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight text-jovy-ink">{spanish ? "Mis pedidos" : "My orders"}</h2>
        <p className="mt-1 text-sm leading-6 text-jovy-ink-soft">
          {spanish
            ? "Consulta el estado del pedido, del pago y del envío. Los importes son los que registró Medusa."
            : "Check order, payment and fulfillment status. Amounts are the ones recorded by Medusa."}
        </p>
      </header>

      {error ? (
        <div className="grid gap-3">
          <EmptyState
            title={spanish ? "No pudimos cargar tus pedidos" : "We couldn't load your orders"}
            description={error}
            action={<Button variant="secondary" size="sm" onClick={() => { setError(""); setRetry(retry + 1) }}>{spanish ? "Reintentar" : "Try again"}</Button>}
          />
        </div>
      ) : null}

      {!page && !error ? <LoadingBlock label={spanish ? "Cargando pedidos…" : "Loading orders…"} /> : null}

      {page && !page.orders.length ? (
        <EmptyState
          title={spanish ? "Todavía no tienes pedidos" : "No orders yet"}
          description={spanish
            ? "Cuando completes una compra verás aquí su número, importe y estado real."
            : "When you complete a purchase, its number, amount and real status will appear here."}
          action={<Link href={`/${locale}/catalogo`} className={buttonClass("primary", "sm")}>{spanish ? "Explorar catálogo" : "Explore catalog"}</Link>}
        />
      ) : null}

      {page?.orders.length ? (
        <ul className="grid gap-4">
          {page.orders.map((order) => (
            <li key={order.id}>
              <OrderCard order={order} locale={locale} />
            </li>
          ))}
        </ul>
      ) : null}

      {page && page.count > page.limit ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-jovy-ink-line pt-4">
          <p className="text-sm text-jovy-ink-soft">
            {spanish ? `Página ${current} de ${pages}` : `Page ${current} of ${pages}`}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={!page.offset} onClick={() => navigate(Math.max(0, page.offset - page.limit))}>
              {spanish ? "Anterior" : "Previous"}
            </Button>
            <Button variant="secondary" size="sm" disabled={page.offset + page.limit >= page.count} onClick={() => navigate(page.offset + page.limit)}>
              {spanish ? "Siguiente" : "Next"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
