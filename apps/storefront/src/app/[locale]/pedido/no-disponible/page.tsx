import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Card, buttonClass } from "@/components/ui/primitives"
import { isLocale } from "@/lib/i18n"

export const metadata: Metadata = {
  title: "Pedido no disponible | JovyCandy",
  robots: { index: false, follow: false, noarchive: true, nocache: true },
}

type Props = { params: Promise<{ locale: string }> }

/**
 * Estado para enlaces de seguimiento vencidos, manipulados o incompletos. El
 * proxy responde 404 real reescribiendo a esta página antes del streaming.
 */
export default async function GuestOrderUnavailable({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const spanish = locale === "es"

  return (
    <main id="contenido" tabIndex={-1} className="bg-jovy-cream pb-20 pt-28 sm:pt-32">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        <Card className="p-8 text-center sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-jovy-berry">
            {spanish ? "Enlace no disponible" : "Link unavailable"}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-jovy-ink sm:text-4xl">
            {spanish ? "No pudimos abrir este pedido" : "We couldn't open this order"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-jovy-ink-soft">
            {spanish
              ? "El enlace caducó, está incompleto o no corresponde a una compra. No pasa nada: puedes pedir uno nuevo con tu folio y el correo de la compra."
              : "The link expired, is incomplete, or doesn't match a purchase. No problem: request a new one with your order number and purchase email."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/${locale}/pedido/recuperar`} className={buttonClass("primary", "md")}>
              {spanish ? "Recuperar mi pedido" : "Recover my order"}
            </Link>
            <Link href={`/${locale}/catalogo`} className={buttonClass("secondary", "md")}>
              {spanish ? "Volver al catálogo" : "Back to catalog"}
            </Link>
          </div>
          <p className="mt-6 text-xs leading-5 text-jovy-ink-soft">
            {spanish
              ? "Si acabas de pagar, revisa el correo de confirmación: ahí está tu enlace vigente."
              : "If you just paid, check the confirmation email: your current link is there."}
          </p>
        </Card>
      </div>
    </main>
  )
}

export const instant = false
