import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"

import { GuestOrderDetail } from "@/features/commerce/guest-order-detail"
import { isLocale, type Locale } from "@/lib/i18n"
import { getGuestOrder } from "@/lib/medusa/customer"
import { verifyGuestOrderAccess } from "@/lib/medusa/order-access"

type Props = {
  params: Promise<{ locale: string; id: string }>
  searchParams: Promise<{ token?: string | string[] }>
}

export const metadata: Metadata = {
  title: "Estado del pedido | JovyCandy",
  robots: { index: false, follow: false, noarchive: true, nocache: true },
}

export default async function GuestOrderRoute({ params, searchParams }: Props) {
  // El token caduca: la verificación usa la hora real en cada solicitud.
  await connection()
  const { locale, id } = await params
  if (!isLocale(locale)) notFound()
  const query = await searchParams
  const token = typeof query.token === "string" ? query.token : null
  // Mismo 404 para token ausente, inválido, vencido o de otro pedido: no se
  // confirma si el ID existe.
  if (!token || !verifyGuestOrderAccess(token, id)) notFound()
  const order = await getGuestOrder(id, token).catch(() => null)
  if (!order) notFound()

  return (
    <main className="bg-jovy-cream pb-20 pt-28 sm:pt-32">
      <div className="px-4 sm:px-6">
        <GuestOrderDetail locale={locale as Locale} order={order} />
      </div>
    </main>
  )
}

export const instant = false
