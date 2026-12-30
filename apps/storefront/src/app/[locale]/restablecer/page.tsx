import { notFound } from "next/navigation"

import { AccountAuthSheet, accountTokenFromParam } from "@/features/account/account-auth-sheet"
import { PasswordReset } from "@/features/account/password-reset"
import { getDictionary, isLocale } from "@/lib/i18n"

import "@/styles/account/account.css"

export default async function PasswordResetPage({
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
      title={value ? dictionary.account.resetTitle : dictionary.account.resetRequestTitle}
      lead={value ? dictionary.account.resetLead : dictionary.account.resetRequestLead}
    >
      <PasswordReset token={value ?? ""} locale={locale} dictionary={dictionary} />
    </AccountAuthSheet>
  )
}

export const instant = false
