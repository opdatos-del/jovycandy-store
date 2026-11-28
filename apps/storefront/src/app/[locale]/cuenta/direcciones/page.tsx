import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AccountAddressesView } from "@/features/account/addresses-view"
import { isLocale } from "@/lib/i18n"

type Props = { params: Promise<{ locale: string }> }

export const metadata: Metadata = {
  title: "Mis direcciones | JovyCandy",
  robots: { index: false, follow: false },
}

export default async function AccountAddressesRoute({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <AccountAddressesView locale={locale} />
}

export const instant = false
