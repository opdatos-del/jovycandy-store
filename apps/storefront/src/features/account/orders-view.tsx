"use client"

import { useEffect, useState } from "react"

import type { Locale } from "@/lib/i18n"

import { jsonRequest } from "@/features/commerce/account-request"

import { useAccount } from "./account-context"
import {
  ordersErrorMessage,
  ordersPagination,
  type OrdersPage,
} from "./orders-view-model"
import {
  OrdersEmptyState,
  OrdersErrorState,
  OrdersHeader,
  OrdersList,
  OrdersLoading,
  OrdersPagination,
} from "./orders-view-parts"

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
        if (!controller.signal.aborted) setError(ordersErrorMessage(reason, spanish))
      })
    return () => controller.abort()
  }, [offset, retry, spanish, customer.id])

  function navigate(next: number) {
    setPage(null)
    setError("")
    setOffset(next)
  }

  const { pages, current } = ordersPagination(page)

  return (
    <div className="grid gap-5">
      <OrdersHeader spanish={spanish} />

      {error ? (
        <OrdersErrorState
          spanish={spanish}
          error={error}
          onRetry={() => { setError(""); setRetry(retry + 1) }}
        />
      ) : null}

      {!page && !error ? <OrdersLoading spanish={spanish} /> : null}

      {page && !page.orders.length ? (
        <OrdersEmptyState spanish={spanish} locale={locale} />
      ) : null}

      {page?.orders.length ? (
        <OrdersList orders={page.orders} locale={locale} />
      ) : null}

      {page && page.count > page.limit ? (
        <OrdersPagination
          spanish={spanish}
          page={page}
          pages={pages}
          current={current}
          onNavigate={navigate}
        />
      ) : null}
    </div>
  )
}
