import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"

import { Card } from "@/components/ui/primitives"
import {
  ConfirmationActions,
  ConfirmationHeader,
  ConfirmationItems,
  ConfirmationMeta,
  ConfirmationMissing,
  ConfirmationTotals,
} from "@/features/checkout/confirmation-sections"
import { getDictionary, isLocale } from "@/lib/i18n"
import { readCompletedOrderCookie } from "@/lib/medusa/cart-session"
import { getCustomerToken } from "@/lib/medusa/customer-session"

type ConfirmRouteProps = { params: Promise<{ locale: string }> }

export const metadata: Metadata = {
  title: "Pedido confirmado | JovyCandy",
  robots: { index: false, follow: false, noarchive: true, nocache: true },
}

export default async function ConfirmationRoute({ params }: ConfirmRouteProps) {
  // La cookie incluye caducidad: se evalúa en cada solicitud, no al prerender.
  await connection()
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const dictionary = getDictionary(locale)
  const copy = dictionary.commerce
  const spanish = locale === "es"
  const completed = await readCompletedOrderCookie()
  const order = completed?.order
  const hasSession = Boolean(await getCustomerToken())

  if (!order) {
    return <ConfirmationMissing locale={locale} spanish={spanish} copy={copy} />
  }

  return (
    <main id="contenido" tabIndex={-1} className="bg-white pb-20 pt-24 sm:pt-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Card className="jovy-animate-in p-6 sm:p-8">
          <ConfirmationHeader spanish={spanish} copy={copy} />
          <ConfirmationMeta locale={locale} spanish={spanish} copy={copy} order={order} />
          <ConfirmationItems locale={locale} spanish={spanish} copy={copy} order={order} />
          <ConfirmationTotals locale={locale} spanish={spanish} copy={copy} order={order} />
          <p className="mt-4 text-xs leading-5 text-jovy-ink-soft">
            {spanish
              ? "Si el pago aparece como autorizado, todavía falta la captura. Guarda este enlace o recupéralo con tu folio y correo."
              : "If the payment is shown as authorized, capture is still pending. Save this link or recover it with your order number and email."}
          </p>
          <ConfirmationActions
            locale={locale}
            spanish={spanish}
            copy={copy}
            order={order}
            accessToken={completed?.accessToken ?? null}
            hasSession={hasSession}
          />
        </Card>
      </div>
    </main>
  )
}

export const instant = false
