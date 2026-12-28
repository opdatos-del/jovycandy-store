import { notFound } from "next/navigation"

import { AccountShell } from "@/features/account/account-shell"
import { getDictionary, isLocale } from "@/lib/i18n"

import "@/styles/account/account.css"

export default async function AccountLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return (
    <main id="contenido" tabIndex={-1} className="jovy-account min-h-[calc(100svh-6rem)] bg-jovy-cream pb-16 pt-24 sm:pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <AccountShell locale={locale} dictionary={getDictionary(locale)}>
          {children}
        </AccountShell>
      </div>
    </main>
  )
}

export const instant = false
