import { notFound } from "next/navigation"

import { PasswordReset } from "@/features/account/password-reset"
import { getDictionary, isLocale } from "@/lib/i18n"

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
  const value = Array.isArray(token) ? token[0] : token
  const dictionary = getDictionary(locale)

  return (
    <main
      id="contenido"
      tabIndex={-1}
      className="min-h-[calc(100svh-6rem)] bg-jovy-cream pb-16 pt-24 sm:pt-28"
    >
      <div className="mx-auto w-full max-w-xl px-4 sm:px-6 lg:px-8">
        <section className="overflow-hidden rounded-jovy-lg border border-jovy-ink-line bg-white p-6 shadow-jovy-card sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-jovy-berry">
            JovyCandy · {locale === "es" ? "Cuenta" : "Account"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-jovy-ink">
            {value ? dictionary.account.resetTitle : dictionary.account.resetRequestTitle}
          </h1>
          <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
            {value ? dictionary.account.resetLead : dictionary.account.resetRequestLead}
          </p>
          <div className="mt-6">
            <PasswordReset token={value ?? ""} locale={locale} dictionary={dictionary} />
          </div>
        </section>
      </div>
    </main>
  )
}

export const instant = false
