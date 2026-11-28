import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AccountNoticesView } from "@/features/account/notices-view"
import { isLocale } from "@/lib/i18n"

type Props = { params: Promise<{ locale: string }> }

export const metadata: Metadata = {
  title: "Notificaciones | JovyCandy",
  robots: { index: false, follow: false },
}

export default async function AccountNoticesRoute({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <AccountNoticesView locale={locale} />
}

export const instant = false
