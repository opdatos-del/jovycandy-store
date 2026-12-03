"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { Card, EmptyState, SectionTitle, Skeleton, buttonClass } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import type { Locale } from "@/lib/i18n"
import type { CustomerList, CustomerNotice, CustomerOrder } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"

import { useAccount } from "./account-context"
import { OrderCard } from "./order-card"

type OrdersPage = { orders: CustomerOrder[]; count: number }

export function AccountDashboard({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const { customer } = useAccount()
  const { cart } = useCommerce()
  const [orders, setOrders] = useState<OrdersPage | null>(null)
  const [lists, setLists] = useState<CustomerList[] | null>(null)
  const [notices, setNotices] = useState<CustomerNotice[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      jsonRequest<OrdersPage>("/api/account/orders?limit=1", { signal: controller.signal }),
      jsonRequest<{ lists: CustomerList[] }>("/api/account/lists", { signal: controller.signal }),
    ])
      .then(([ordersPage, listsPage]) => {
        if (controller.signal.aborted) return
        setOrders(ordersPage)
        setLists(listsPage.lists)
        // Los avisos se consultan en su página dedicada. Lanzarlos aquí y
        // abortarlos al navegar deja una petición servidor→Medusa a medio
        // cerrar que puede agotar conexiones del proceso.
        setNotices([])
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [])

  // Enlaces antiguos por ancla: /cuenta#pedidos pasa a la ruta dedicada.
  useEffect(() => {
    const alias: Record<string, string> = {
      pedidos: "/pedidos",
      listas: "/listas",
      direcciones: "/direcciones",
      perfil: "/perfil",
      notificaciones: "/notificaciones",
    }
    const hash = window.location.hash.replace("#", "")
    if (alias[hash]) window.location.replace(`/${locale}/cuenta${alias[hash]}`)
  }, [locale])

  const unread = notices?.filter((notice) => !notice.read_at).length ?? 0
  const customLists = lists?.filter((list) => list.name).length ?? 0
  const lastOrder = orders?.orders[0] ?? null
  const loading = !orders || !lists

  return (
    <div className="grid gap-6">
      {loading ? (
        <div className="grid gap-6" aria-busy="true">
          <span className="sr-only">{spanish ? "Cargando tu resumen…" : "Loading your overview…"}</span>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[74px] w-full" />
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
            <div className="grid gap-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-40 w-full" />
            </div>
            <div className="grid gap-4">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-56 w-full" />
            </div>
          </div>
        </div>
      ) : null}
      {failed ? (
        <EmptyState
          title={spanish ? "No pudimos cargar tu resumen" : "We couldn't load your overview"}
          description={spanish ? "Revisa tu conexión y vuelve a cargar la página." : "Check your connection and reload the page."}
        />
      ) : null}

      {!loading && !failed ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label={spanish ? "Pedidos" : "Orders"} value={orders?.count ?? 0} href={`/${locale}/cuenta/pedidos`} />
            <StatCard label={spanish ? "Listas propias" : "Custom lists"} value={customLists} href={`/${locale}/cuenta/listas`} />
            <StatCard label={dictionaryAddresses(spanish)} value={customer.addresses.length} href={`/${locale}/cuenta/direcciones`} />
            <StatCard label={spanish ? "Avisos sin leer" : "Unread notices"} value={unread} href={`/${locale}/cuenta/notificaciones`} highlight={unread > 0} />
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
            <div className="grid gap-4">
              <div className="flex items-center justify-between gap-3">
                <SectionTitle>{spanish ? "Tu último pedido" : "Your latest order"}</SectionTitle>
                <Link href={`/${locale}/cuenta/pedidos`} className="text-sm font-semibold text-jovy-ink underline underline-offset-4">
                  {spanish ? "Ver todos" : "View all"}
                </Link>
              </div>
              {lastOrder ? (
                <OrderCard order={lastOrder} locale={locale} />
              ) : (
                <EmptyState
                  title={spanish ? "Todavía no hay pedidos" : "No orders yet"}
                  description={spanish
                    ? "Cuando hagas tu primera compra, aquí verás su estado real y podrás repetirla."
                    : "When you place your first order, its real status will appear here and you can repeat it."}
                  action={<Link href={`/${locale}/catalogo`} className={buttonClass("primary", "sm")}>{spanish ? "Explorar catálogo" : "Explore catalog"}</Link>}
                />
              )}
            </div>

            <div className="grid gap-4">
              <Card className="p-5">
                <SectionTitle>{spanish ? "Tu carrito" : "Your cart"}</SectionTitle>
                {cart?.items.length ? (
                  <>
                    <p className="mt-3 text-sm text-jovy-ink-soft">
                      {cart.itemCount} {cart.itemCount === 1 ? (spanish ? "producto" : "item") : (spanish ? "productos" : "items")}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-jovy-ink">
                      {formatMoney(cart.total, cart.currencyCode, locale)}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link href={`/${locale}/carrito`} className={buttonClass("secondary", "sm")}>{spanish ? "Ver carrito" : "View cart"}</Link>
                      <Link href={`/${locale}/checkout`} className={buttonClass("primary", "sm")}>{spanish ? "Finalizar compra" : "Checkout"}</Link>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
                      {spanish ? "No tienes productos pendientes. Tu próximo antojo está en el catálogo." : "No pending items. Your next treat is in the catalog."}
                    </p>
                    <Link href={`/${locale}/catalogo`} className={`${buttonClass("primary", "sm")} mt-4`}>
                      {spanish ? "Ir al catálogo" : "Go to catalog"}
                    </Link>
                  </>
                )}
              </Card>

              <Card className="grid gap-2 p-5">
                <SectionTitle>{spanish ? "Accesos rápidos" : "Quick links"}</SectionTitle>
                {[
                  { href: `/${locale}/cuenta/listas`, label: spanish ? "Mis listas y favoritos" : "My lists and favorites" },
                  { href: `/${locale}/cuenta/direcciones`, label: spanish ? "Administrar direcciones" : "Manage addresses" },
                  { href: `/${locale}/cuenta/perfil`, label: spanish ? "Editar mi perfil" : "Edit my profile" },
                  { href: `/${locale}/cuenta/notificaciones`, label: spanish ? "Centro de avisos" : "Notification center" },
                ].map((item) => (
                  <Link key={item.href} href={item.href} className="flex min-h-10 items-center justify-between gap-2 rounded-lg px-1 text-sm font-medium text-jovy-ink hover:bg-jovy-sand">
                    {item.label}
                    <span aria-hidden="true">→</span>
                  </Link>
                ))}
              </Card>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

function dictionaryAddresses(spanish: boolean) {
  return spanish ? "Direcciones" : "Addresses"
}

function StatCard({ label, value, href, highlight }: { label: string; value: number; href: string; highlight?: boolean }) {
  return (
    <Link href={href} className="rounded-jovy border border-jovy-ink-line bg-white p-4 shadow-jovy-card transition hover:border-jovy-ink/30">
      <p className="text-xs font-medium text-jovy-ink-soft">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${highlight ? "text-jovy-berry" : "text-jovy-ink"}`}>{value}</p>
    </Link>
  )
}
