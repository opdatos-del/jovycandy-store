import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AccountProfileView } from "@/features/account/profile-view"
import { isLocale } from "@/lib/i18n"

type Props = { params: Promise<{ locale: string }> }

export const metadata: Metadata = {
  title: "Mi perfil | JovyCandy",
  robots: { index: false, follow: false },
}

export default async function AccountProfileRoute({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <AccountProfileView locale={locale} />
}

export const instant = false
