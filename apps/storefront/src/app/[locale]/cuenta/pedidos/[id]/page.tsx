import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AccountOrderDetail } from "@/features/account/order-detail"
import { isLocale, type Locale } from "@/lib/i18n"

type Props = { params: Promise<{ locale: string; id: string }> }

export const metadata: Metadata = {
  title: "Detalle del pedido | JovyCandy",
  robots: { index: false, follow: false },
}

export default async function AccountOrderRoute({ params }: Props) {
  const { locale, id } = await params
  if (!isLocale(locale)) notFound()
  return <AccountOrderDetail locale={locale as Locale} orderId={id} />
}

export const instant = false
