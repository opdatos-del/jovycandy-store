import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AccountOrdersView } from "@/features/account/orders-view"
import { isLocale } from "@/lib/i18n"

type Props = { params: Promise<{ locale: string }> }

export const metadata: Metadata = {
  title: "Mis pedidos | JovyCandy",
  robots: { index: false, follow: false },
}

export default async function AccountOrdersRoute({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <AccountOrdersView locale={locale} />
}

export const instant = false
