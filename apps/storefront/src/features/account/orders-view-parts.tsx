"use client"

import Link from "next/link"

import { Button, EmptyState, LoadingBlock, buttonClass } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

import { OrderCard } from "./order-card"
import type { OrdersPage } from "./orders-view-model"

export function OrdersHeader({ spanish }: { spanish: boolean }) {
  return (
    <header>
      <h2 className="account-heading">{spanish ? "Mis pedidos" : "My orders"}</h2>
      <p className="account-lead">
        {spanish
          ? "Consulta el estado del pedido, del pago y del envío. Los importes son los que registró Medusa."
          : "Check order, payment and fulfillment status. Amounts are the ones recorded by Medusa."}
      </p>
    </header>
  )
}

export function OrdersErrorState({
  spanish,
  error,
  onRetry,
}: {
  spanish: boolean
  error: string
  onRetry: () => void
}) {
  return (
    <div className="grid gap-3">
      <EmptyState
        title={spanish ? "No pudimos cargar tus pedidos" : "We couldn't load your orders"}
        description={error}
        action={<Button variant="secondary" size="sm" onClick={onRetry}>{spanish ? "Reintentar" : "Try again"}</Button>}
      />
    </div>
  )
}

export function OrdersLoading({ spanish }: { spanish: boolean }) {
  return <LoadingBlock label={spanish ? "Cargando pedidos…" : "Loading orders…"} />
}

export function OrdersEmptyState({ spanish, locale }: { spanish: boolean; locale: Locale }) {
  return (
    <EmptyState
      title={spanish ? "Todavía no tienes pedidos" : "No orders yet"}
      description={spanish
        ? "Cuando completes una compra verás aquí su número, importe y estado real."
        : "When you complete a purchase, its number, amount and real status will appear here."}
      action={<Link href={`/${locale}/catalogo`} className={buttonClass("primary", "sm")}>{spanish ? "Explorar catálogo" : "Explore catalog"}</Link>}
    />
  )
}

export function OrdersList({
  orders,
  locale,
}: {
  orders: CustomerOrder[]
  locale: Locale
}) {
  return (
    <ul className="grid gap-4">
      {orders.map((order) => (
        <li key={order.id}>
          <OrderCard order={order} locale={locale} />
        </li>
      ))}
    </ul>
  )
}

export function OrdersPagination({
  spanish,
  page,
  pages,
  current,
  onNavigate,
}: {
  spanish: boolean
  page: OrdersPage
  pages: number
  current: number
  onNavigate: (offset: number) => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-jovy-ink-line pt-4">
      <p className="text-sm text-jovy-ink-soft">
        {spanish ? `Página ${current} de ${pages}` : `Page ${current} of ${pages}`}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={!page.offset} onClick={() => onNavigate(Math.max(0, page.offset - page.limit))}>
          {spanish ? "Anterior" : "Previous"}
        </Button>
        <Button variant="secondary" size="sm" disabled={page.offset + page.limit >= page.count} onClick={() => onNavigate(page.offset + page.limit)}>
          {spanish ? "Siguiente" : "Next"}
        </Button>
      </div>
    </div>
  )
}
