import { notFound } from "next/navigation"
import type { ReactNode } from "react"

import { AccountAuthSheet, accountTokenFromParam } from "@/features/account/account-auth-sheet"
import { getDictionary, isLocale, type Locale } from "@/lib/i18n"

import "@/styles/account/account.css"

type TokenPageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ token?: string | string[] }>
}

type TokenPageContext = {
  locale: Locale
  token: string
  dictionary: ReturnType<typeof getDictionary>
}

type TokenPageContent = {
  title: string
  lead: string
  content: ReactNode
}

/** Comparte la validación de locale/token y el marco de las páginas con token de cuenta. */
export async function renderAccountTokenPage(
  { params, searchParams }: TokenPageProps,
  render: (context: TokenPageContext) => TokenPageContent,
) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const { token } = await searchParams
  const value = accountTokenFromParam(token)
  const dictionary = getDictionary(locale)
  const { title, lead, content } = render({
    locale,
    token: value ?? "",
    dictionary,
  })

  return (
    <AccountAuthSheet locale={locale} title={title} lead={lead}>
      {content}
    </AccountAuthSheet>
  )
}
