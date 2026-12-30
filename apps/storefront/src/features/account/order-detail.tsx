"use client"

import { useEffect, useState } from "react"

import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"

import { orderDetailErrorMessage } from "./order-detail-model"
import {
  OrderDetailAddress,
  OrderDetailHeader,
  OrderDetailHint,
  OrderDetailItems,
  OrderDetailLoading,
  OrderDetailStatuses,
  OrderDetailTotals,
  OrderDetailTracking,
  OrderDetailUnavailable,
} from "./order-detail-parts"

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
        if (!controller.signal.aborted) setError(orderDetailErrorMessage(reason, spanish))
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [orderId, spanish])

  if (loading) return <OrderDetailLoading spanish={spanish} />

  if (error || !order) {
    return <OrderDetailUnavailable locale={locale} spanish={spanish} error={error} />
  }

  return (
    <div className="grid gap-5">
      <OrderDetailHeader order={order} locale={locale} spanish={spanish} />
      <OrderDetailStatuses order={order} locale={locale} />
      <OrderDetailHint order={order} locale={locale} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
        <OrderDetailItems order={order} locale={locale} spanish={spanish} />
        <div className="grid gap-4">
          <OrderDetailTotals order={order} locale={locale} spanish={spanish} />
          <OrderDetailAddress order={order} spanish={spanish} />
          <OrderDetailTracking order={order} spanish={spanish} />
        </div>
      </div>
    </div>
  )
}
