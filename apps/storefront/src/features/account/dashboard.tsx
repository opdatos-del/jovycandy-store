"use client"

import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"

import { ListIcon, MapPinIcon } from "@/components/icons"
import {
  ArrowRightIcon,
  BellIcon,
  CartIcon,
  HeartIcon,
  PackageIcon,
  UserIcon,
} from "@/components/icons-animated"
import { Card, EmptyState, Skeleton, buttonClass } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import type { Locale } from "@/lib/i18n"
import type { CustomerList, CustomerNotice, CustomerOrder } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"

import { useAccount } from "./account-context"
import { AccountSectionHeading, ListCover } from "./account-visuals"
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
  const [reloadKey, setReloadKey] = useState(0)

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
  }, [reloadKey])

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
  const favorites = lists?.find((list) => list.id === "favorites") ?? null
  const lastOrder = orders?.orders[0] ?? null
  const loading = !orders || !lists

  return (
    <div className="grid gap-6">
      {loading && !failed ? (
        <div className="grid gap-6" aria-busy="true">
          <span className="sr-only">{spanish ? "Cargando tu resumen…" : "Loading your overview…"}</span>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[82px] w-full" />
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
            <div className="grid gap-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-44 w-full" />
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
          icon={<PackageIcon className="h-6 w-6" />}
          title={spanish ? "No pudimos cargar tu resumen" : "We couldn't load your overview"}
          description={spanish ? "Revisa tu conexión y vuelve a intentarlo." : "Check your connection and try again."}
          action={(
            <button
              type="button"
              className={buttonClass("primary", "sm")}
              onClick={() => { setFailed(false); setReloadKey((value) => value + 1) }}
            >
              {spanish ? "Reintentar" : "Try again"}
            </button>
          )}
        />
      ) : null}

      {!loading && !failed ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label={spanish ? "Pedidos" : "Orders"}
              value={orders?.count ?? 0}
              href={`/${locale}/cuenta/pedidos`}
              icon={<PackageIcon className="h-5 w-5" />}
              tone="ink"
            />
            <StatCard
              label={spanish ? "Listas propias" : "Custom lists"}
              value={customLists}
              href={`/${locale}/cuenta/listas`}
              icon={<HeartIcon className="h-5 w-5" />}
              tone="berry"
            />
            <StatCard
              label={spanish ? "Direcciones" : "Addresses"}
              value={customer.addresses.length}
              href={`/${locale}/cuenta/direcciones`}
              icon={<MapPinIcon className="h-5 w-5" />}
              tone="teal"
            />
            <StatCard
              label={spanish ? "Avisos sin leer" : "Unread notices"}
              value={unread}
              href={`/${locale}/cuenta/notificaciones`}
              icon={<BellIcon className="h-5 w-5" />}
              tone={unread > 0 ? "berry" : "teal"}
              highlight={unread > 0}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
            <div className="grid gap-5">
              <div className="grid gap-4">
                <AccountSectionHeading
                  as="h2"
                  icon={<PackageIcon className="h-5 w-5" />}
                  title={spanish ? "Tu último pedido" : "Your latest order"}
                  action={(
                    <Link href={`/${locale}/cuenta/pedidos`} className="inline-flex min-h-10 items-center text-sm font-semibold text-jovy-ink underline underline-offset-4">
                      {spanish ? "Ver todos" : "View all"}
                    </Link>
                  )}
                />
                {lastOrder ? (
                  <OrderCard order={lastOrder} locale={locale} />
                ) : (
                  <EmptyState
                    icon={<PackageIcon className="h-6 w-6" />}
                    title={spanish ? "Todavía no hay pedidos" : "No orders yet"}
                    description={spanish
                      ? "Cuando hagas tu primera compra, aquí verás su estado real y podrás repetirla."
                      : "When you place your first order, its real status will appear here and you can repeat it."}
                    action={<Link href={`/${locale}/catalogo`} className={buttonClass("primary", "sm")}>{spanish ? "Explorar catálogo" : "Explore catalog"}</Link>}
                  />
                )}
              </div>
            </div>

            <div className="grid gap-5">
              <Card className="grid gap-3 p-5">
                <AccountSectionHeading
                  icon={<CartIcon className="h-5 w-5" />}
                  title={spanish ? "Tu carrito" : "Your cart"}
                />
                {cart?.items.length ? (
                  <>
                    <p className="text-sm text-jovy-ink-soft">
                      {cart.itemCount} {cart.itemCount === 1 ? (spanish ? "producto" : "item") : (spanish ? "productos" : "items")}
                    </p>
                    <p className="text-2xl font-semibold text-jovy-ink">
                      {formatMoney(cart.total, cart.currencyCode, locale)}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <Link href={`/${locale}/carrito`} className={buttonClass("secondary", "sm")}>{spanish ? "Ver carrito" : "View cart"}</Link>
                      <Link href={`/${locale}/checkout`} className={buttonClass("primary", "sm")}>{spanish ? "Finalizar compra" : "Checkout"}</Link>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm leading-6 text-jovy-ink-soft">
                      {spanish ? "No tienes productos pendientes. Tu próximo antojo está en el catálogo." : "No pending items. Your next treat is in the catalog."}
                    </p>
                    <Link href={`/${locale}/catalogo`} className={`${buttonClass("primary", "sm")} justify-self-start`}>
                      {spanish ? "Ir al catálogo" : "Go to catalog"}
                    </Link>
                  </>
                )}
              </Card>

              {favorites ? (
                <Card className="grid gap-3 p-5">
                  <AccountSectionHeading
                    icon={<HeartIcon className="h-5 w-5" />}
                    title={spanish ? "Tus favoritos" : "Your favorites"}
                    description={favorites.items.length
                      ? (favorites.items.length === 1
                          ? (spanish ? "1 producto guardado" : "1 saved product")
                          : (spanish ? `${favorites.items.length} productos guardados` : `${favorites.items.length} saved products`))
                      : (spanish ? "Toca el corazón en cualquier producto para verlo aquí." : "Tap the heart on any product to see it here.")}
                  />
                  <ListCover list={favorites} locale={locale} />
                  <Link href={`/${locale}/cuenta/listas/favorites`} className={`${buttonClass("secondary", "sm")} w-full`}>
                    {spanish ? "Ver mis favoritos" : "View my favorites"}
                  </Link>
                </Card>
              ) : null}

              <Card className="grid gap-1.5 p-5">
                <AccountSectionHeading
                  icon={<ListIcon className="h-5 w-5" />}
                  title={spanish ? "Accesos rápidos" : "Quick links"}
                />
                <div className="mt-1 grid gap-1">
                  {[
                    { href: `/${locale}/cuenta/listas`, label: spanish ? "Mis listas y favoritos" : "My lists and favorites", icon: <HeartIcon className="h-4 w-4" /> },
                    { href: `/${locale}/cuenta/direcciones`, label: spanish ? "Administrar direcciones" : "Manage addresses", icon: <MapPinIcon className="h-4 w-4" /> },
                    { href: `/${locale}/cuenta/perfil`, label: spanish ? "Editar mi perfil" : "Edit my profile", icon: <UserIcon className="h-4 w-4" /> },
                    { href: `/${locale}/cuenta/notificaciones`, label: spanish ? "Centro de avisos" : "Notification center", icon: <BellIcon className="h-4 w-4" /> },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 text-sm font-medium text-jovy-ink transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-jovy-ink-soft shadow-sm group-hover:text-jovy-teal-deep">
                          {item.icon}
                        </span>
                        <span className="min-w-0 truncate">{item.label}</span>
                      </span>
                      <ArrowRightIcon className="h-4 w-4 shrink-0 text-jovy-ink-soft transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

type StatTone = "ink" | "teal" | "berry"

function StatCard({
  label,
  value,
  href,
  icon,
  tone = "ink",
  highlight,
}: {
  label: string
  value: number
  href: string
  icon: ReactNode
  tone?: StatTone
  highlight?: boolean
}) {
  const tones: Record<StatTone, string> = {
    ink: "bg-jovy-cream text-jovy-ink",
    teal: "bg-jovy-teal-soft text-jovy-teal-deep",
    berry: "bg-jovy-danger-soft text-jovy-berry",
  }
  return (
    <Link
      href={href}
      className="group jovy-card jovy-card--lift p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[0.7rem] font-semibold uppercase leading-4 tracking-[0.1em] text-jovy-ink-soft">{label}</p>
          <p className={`mt-1.5 text-3xl font-semibold leading-none ${highlight ? "text-jovy-berry" : "text-jovy-ink"}`}>{value}</p>
        </div>
        <span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${tones[tone]}`}>
          {icon}
        </span>
      </div>
    </Link>
  )
}
