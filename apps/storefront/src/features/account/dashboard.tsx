"use client"

import { useEffect, useState } from "react"

import type { Locale } from "@/lib/i18n"
import type { CustomerList, CustomerNotice } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"

import { useAccount } from "./account-context"
import { accountAliasTarget, dashboardDerived, type OrdersPage } from "./dashboard-model"
import {
  CartSummaryCard,
  DashboardError,
  DashboardLoading,
  DashboardStats,
  FavoritesCard,
  LatestOrderSection,
  QuickLinksCard,
} from "./dashboard-parts"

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
    const target = accountAliasTarget(locale, window.location.hash)
    if (target) window.location.replace(target)
  }, [locale])

  const { loading, ordersCount, unread, customLists, favorites, lastOrder } =
    dashboardDerived(orders, lists, notices)

  const retry = () => {
    setFailed(false)
    setReloadKey((value) => value + 1)
  }

  return (
    <div className="grid gap-6">
      {loading && !failed ? <DashboardLoading spanish={spanish} /> : null}
      {failed ? <DashboardError spanish={spanish} onRetry={retry} /> : null}

      {!loading && !failed ? (
        <>
          <DashboardStats
            locale={locale}
            spanish={spanish}
            ordersCount={ordersCount}
            customLists={customLists}
            addressesCount={customer.addresses.length}
            unread={unread}
          />

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
            <div className="grid gap-5">
              <LatestOrderSection locale={locale} spanish={spanish} lastOrder={lastOrder} />
            </div>

            <div className="grid gap-5">
              <CartSummaryCard locale={locale} spanish={spanish} cart={cart} />
              <FavoritesCard locale={locale} spanish={spanish} favorites={favorites} />
              <QuickLinksCard locale={locale} spanish={spanish} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
