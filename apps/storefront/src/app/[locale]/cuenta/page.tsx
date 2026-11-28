import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AccountDashboard } from "@/features/account/dashboard"
import { isLocale } from "@/lib/i18n"

type AccountRouteProps = { params: Promise<{ locale: string }> }

export const metadata: Metadata = {
  title: "Mi cuenta | JovyCandy",
  robots: { index: false, follow: false },
}

export default async function AccountRoute({ params }: AccountRouteProps) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <AccountDashboard locale={locale} />
}

export const instant = false
