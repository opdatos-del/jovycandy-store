import type { Locale } from "@/lib/i18n"
import type { CustomerOrder } from "@/lib/medusa/customer"

import {
  GuestOrderHeader,
  GuestOrderItems,
  GuestOrderLinks,
  GuestOrderNotices,
  GuestOrderStatuses,
  GuestOrderTotals,
} from "./guest-order-detail-parts"

/**
 * Detalle de un pedido invitado. Solo muestra lo necesario para entender la
 * compra: no expone correo, teléfono ni dirección.
 */
export function GuestOrderDetail({
  locale,
  order,
}: {
  locale: Locale
  order: CustomerOrder
}) {
  const spanish = locale === "es"

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-5">
      <GuestOrderHeader locale={locale} order={order} spanish={spanish} />
      <GuestOrderStatuses locale={locale} order={order} />
      <GuestOrderNotices locale={locale} order={order} spanish={spanish} />
      <GuestOrderItems locale={locale} order={order} spanish={spanish} />
      <GuestOrderTotals locale={locale} order={order} spanish={spanish} />
      <GuestOrderLinks locale={locale} spanish={spanish} />
    </div>
  )
}
