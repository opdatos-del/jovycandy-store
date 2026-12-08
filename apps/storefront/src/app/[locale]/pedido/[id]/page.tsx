import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { GuestOrderDetail } from "@/features/commerce/guest-order-detail"
import { isLocale, type Locale } from "@/lib/i18n"
import { getGuestOrder } from "@/lib/medusa/customer"

type Props = {
  params: Promise<{ locale: string; id: string }>
  searchParams: Promise<{ token?: string | string[] }>
}

export const metadata: Metadata = {
  title: "Estado del pedido | JovyCandy",
  robots: { index: false, follow: false, noarchive: true, nocache: true },
}

export default async function GuestOrderRoute({ params, searchParams }: Props) {
  const { locale, id } = await params
  if (!isLocale(locale)) notFound()
  const query = await searchParams
  const token = typeof query.token === "string" ? query.token : null
  if (!token) notFound()

  // La autorización y la caducidad las valida el middleware del backend; la
  // página solo renderiza si la lectura oficial devuelve el pedido.
  const order = await getGuestOrder(id, token).catch(() => null)
  if (!order) notFound()

  return (
    <main id="contenido" tabIndex={-1} className="bg-jovy-cream pb-20 pt-28 sm:pt-32">
      <div className="px-4 sm:px-6">
        <GuestOrderDetail locale={locale as Locale} order={order} />
      </div>
    </main>
  )
}

export const instant = false
