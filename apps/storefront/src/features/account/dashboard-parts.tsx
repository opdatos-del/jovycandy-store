"use client"

import Link from "next/link"
import type { ReactNode } from "react"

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
import type { CustomerList, CustomerOrder } from "@/lib/medusa/customer"
import type { StoreCart } from "@/lib/medusa/store"

import { AccountSectionHeading, ListCover } from "./account-visuals"
import { OrderCard } from "./order-card"

type StatTone = "ink" | "teal" | "berry"

export function DashboardLoading({ spanish }: { spanish: boolean }) {
  return (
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
  )
}

export function DashboardError({
  spanish,
  onRetry,
}: {
  spanish: boolean
  onRetry: () => void
}) {
  return (
    <EmptyState
      icon={<PackageIcon className="h-6 w-6" />}
      title={spanish ? "No pudimos cargar tu resumen" : "We couldn't load your overview"}
      description={spanish ? "Revisa tu conexión y vuelve a intentarlo." : "Check your connection and try again."}
      action={(
        <button
          type="button"
          className={buttonClass("primary", "sm")}
          onClick={onRetry}
        >
          {spanish ? "Reintentar" : "Try again"}
        </button>
      )}
    />
  )
}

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
  return (
    <Link
      href={href}
      className="account-stat group"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="account-stat__label">{label}</p>
          <p className={`account-stat__value mt-1.5 text-3xl font-semibold ${highlight ? "text-jovy-berry" : "text-jovy-ink"}`}>{value}</p>
        </div>
        <span aria-hidden="true" className={`account-stat__icon account-stat__icon--${tone} grid h-10 w-10 shrink-0 place-items-center rounded-full`}>
          {icon}
        </span>
      </div>
    </Link>
  )
}

export function DashboardStats({
  locale,
  spanish,
  ordersCount,
  customLists,
  addressesCount,
  unread,
}: {
  locale: Locale
  spanish: boolean
  ordersCount: number
  customLists: number
  addressesCount: number
  unread: number
}) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard
        label={spanish ? "Pedidos" : "Orders"}
        value={ordersCount}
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
        value={addressesCount}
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
  )
}

export function LatestOrderSection({
  locale,
  spanish,
  lastOrder,
}: {
  locale: Locale
  spanish: boolean
  lastOrder: CustomerOrder | null
}) {
  return (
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
  )
}

export function CartSummaryCard({
  locale,
  spanish,
  cart,
}: {
  locale: Locale
  spanish: boolean
  cart: StoreCart | null
}) {
  return (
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
  )
}

export function FavoritesCard({
  locale,
  spanish,
  favorites,
}: {
  locale: Locale
  spanish: boolean
  favorites: CustomerList | null
}) {
  if (!favorites) return null
  const count = favorites.items.length
  const description = count
    ? (count === 1
      ? (spanish ? "1 producto guardado" : "1 saved product")
      : (spanish ? `${count} productos guardados` : `${count} saved products`))
    : (spanish ? "Toca el corazón en cualquier producto para verlo aquí." : "Tap the heart on any product to see it here.")
  return (
    <Card className="grid gap-3 p-5">
      <AccountSectionHeading
        icon={<HeartIcon className="h-5 w-5" />}
        title={spanish ? "Tus favoritos" : "Your favorites"}
        description={description}
      />
      {favorites.items.length ? <ListCover list={favorites} locale={locale} /> : null}
      <Link href={`/${locale}/cuenta/listas/favorites`} className={`${buttonClass("secondary", "sm")} w-full`}>
        {spanish ? "Ver mis favoritos" : "View my favorites"}
      </Link>
    </Card>
  )
}

export function QuickLinksCard({
  locale,
  spanish,
}: {
  locale: Locale
  spanish: boolean
}) {
  const links = [
    { href: `/${locale}/cuenta/listas`, label: spanish ? "Mis listas y favoritos" : "My lists and favorites", icon: <HeartIcon className="h-4 w-4" /> },
    { href: `/${locale}/cuenta/direcciones`, label: spanish ? "Administrar direcciones" : "Manage addresses", icon: <MapPinIcon className="h-4 w-4" /> },
    { href: `/${locale}/cuenta/perfil`, label: spanish ? "Editar mi perfil" : "Edit my profile", icon: <UserIcon className="h-4 w-4" /> },
    { href: `/${locale}/cuenta/notificaciones`, label: spanish ? "Centro de avisos" : "Notification center", icon: <BellIcon className="h-4 w-4" /> },
  ]
  return (
    <Card className="grid gap-1.5 p-5">
      <AccountSectionHeading
        icon={<ListIcon className="h-5 w-5" />}
        title={spanish ? "Accesos rápidos" : "Quick links"}
      />
      <div className="mt-1 grid gap-1">
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="account-quick-link group"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span aria-hidden="true" className="account-quick-link__icon grid h-8 w-8 shrink-0 place-items-center rounded-full">
                {item.icon}
              </span>
              <span className="min-w-0 truncate">{item.label}</span>
            </span>
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-jovy-ink-soft transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </Card>
  )
}
