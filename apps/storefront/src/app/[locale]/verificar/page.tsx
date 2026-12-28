import { notFound } from "next/navigation"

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
  const value = Array.isArray(token) ? token[0] : token
  const dictionary = getDictionary(locale)

  return (
    <main
      id="contenido"
      tabIndex={-1}
      className="jovy-account min-h-[calc(100svh-6rem)] bg-jovy-cream pb-16 pt-24 sm:pt-28"
    >
      <div className="mx-auto w-full max-w-xl px-4 sm:px-6 lg:px-8">
        <section className="account-sheet">
          <span className="account-kicker account-kicker--berry">
            JovyCandy · {locale === "es" ? "Cuenta" : "Account"}
          </span>
          <h1 className="account-title">
            {dictionary.account.confirmTitle}
          </h1>
          <p className="account-lead">
            {dictionary.account.confirmLead}
          </p>
          <div className="account-sheet__body">
            <VerificationLink token={value ?? ""} locale={locale} dictionary={dictionary} />
          </div>
        </section>
      </div>
    </main>
  )
}

export const instant = false
