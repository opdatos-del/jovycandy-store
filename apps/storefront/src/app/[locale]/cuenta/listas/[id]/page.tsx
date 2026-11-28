import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AccountListDetail } from "@/features/account/list-detail"
import { isLocale, type Locale } from "@/lib/i18n"

type Props = { params: Promise<{ locale: string; id: string }> }

export const metadata: Metadata = {
  title: "Lista personal | JovyCandy",
  robots: { index: false, follow: false },
}

export default async function AccountListRoute({ params }: Props) {
  const { locale, id } = await params
  if (!isLocale(locale)) notFound()
  return <AccountListDetail locale={locale as Locale} listId={id} />
}

export const instant = false
