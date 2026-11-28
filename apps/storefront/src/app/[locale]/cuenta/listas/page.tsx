import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AccountListsView } from "@/features/account/lists-view"
import { isLocale } from "@/lib/i18n"

type Props = { params: Promise<{ locale: string }> }

export const metadata: Metadata = {
  title: "Mis listas | JovyCandy",
  robots: { index: false, follow: false },
}

export default async function AccountListsRoute({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <AccountListsView locale={locale} />
}

export const instant = false
