import { notFound } from "next/navigation"

import { AccountAuthSheet, accountTokenFromParam } from "@/features/account/account-auth-sheet"
import { VerificationLink } from "@/features/account/verification-link"
import { getDictionary, isLocale } from "@/lib/i18n"

import "@/styles/account/account.css"

export default async function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const { token } = await searchParams
  const value = accountTokenFromParam(token)
  const dictionary = getDictionary(locale)

  return (
    <AccountAuthSheet
      locale={locale}
      title={dictionary.account.confirmTitle}
      lead={dictionary.account.confirmLead}
    >
      <VerificationLink token={value ?? ""} locale={locale} dictionary={dictionary} />
    </AccountAuthSheet>
  )
}

export const instant = false
