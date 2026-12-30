import type { ReactNode } from "react"

import type { Locale } from "@/lib/i18n"

/** Primer valor de un query param que puede llegar repetido. */
export function accountTokenFromParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** Marco compartido por las pantallas públicas de cuenta (verificación y restablecimiento). */
export function AccountAuthSheet({
  locale,
  title,
  lead,
  children,
}: {
  locale: Locale
  title: string
  lead: string
  children: ReactNode
}) {
  return (
    <main
      id="contenido"
      tabIndex={-1}
      className="jovy-account min-h-[calc(100svh-6rem)] bg-white pb-16 pt-24 sm:pt-28"
    >
      <div className="mx-auto w-full max-w-xl px-4 sm:px-6 lg:px-8">
        <section className="account-sheet">
          <span className="account-kicker account-kicker--berry">
            JovyCandy · {locale === "es" ? "Cuenta" : "Account"}
          </span>
          <h1 className="account-title">
            {title}
          </h1>
          <p className="account-lead">
            {lead}
          </p>
          <div className="account-sheet__body">
            {children}
          </div>
        </section>
      </div>
    </main>
  )
}
