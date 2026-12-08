import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { OrderRecoveryForm } from "@/features/commerce/order-recovery-form"
import { isLocale, type Locale } from "@/lib/i18n"

export const metadata: Metadata = {
  title: "Recuperar pedido | JovyCandy",
  robots: { index: false, follow: false, noarchive: true, nocache: true },
}

type Props = { params: Promise<{ locale: string }> }

export default async function RecoverOrderRoute({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  return (
    <main id="contenido" tabIndex={-1} className="bg-jovy-cream pb-20 pt-28 sm:pt-32">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        <OrderRecoveryForm locale={locale as Locale} />
      </div>
    </main>
  )
}

export const instant = false
