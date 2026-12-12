import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"

import { Card, StatusBadge, buttonClass } from "@/components/ui/primitives"
import { orderAccessPath } from "@/lib/commerce/order-access"
import { formatMoney } from "@/lib/commerce/format"
import { orderDate, orderNumber, orderStatus } from "@/lib/commerce/order-status"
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
    return (
      <main id="contenido" tabIndex={-1} className="bg-jovy-cream pb-20 pt-28 sm:pt-32">
        <div className="mx-auto grid max-w-xl place-items-center gap-5 px-4 py-24 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-jovy-ink">
            {spanish ? "No hay un pedido confirmado" : "No confirmed order"}
          </h1>
          <p className="text-sm leading-7 text-jovy-ink-soft">{spanish
            ? "No encontramos una confirmación reciente en esta sesión."
            : "We couldn't find a recent confirmation in this session."}</p>
          <Link href={`/${locale}/catalogo`} className={buttonClass("primary", "md")}>
            {copy.backToCatalog}
          </Link>
        </div>
      </main>
    )
  }

  const status = orderStatus(order.status, locale)
  const date = orderDate(order.createdAt, locale)

  return (
    <main id="contenido" tabIndex={-1} className="bg-jovy-cream pb-20 pt-24 sm:pt-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Card className="jovy-animate-in p-6 sm:p-8">
          <div className="flex flex-wrap items-start gap-4">
            <span className="confirmation-check" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" width="34" height="34">
                <path d="m5 12.5 4.2 4.2L19 6.5" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-3xl font-semibold tracking-tight text-jovy-ink sm:text-4xl">
                {copy.orderConfirmed}
              </h1>
              <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
                {spanish
                  ? "Guardamos tu pedido en JovyCandy. Este es el comprobante de la compra."
                  : "We saved your order at JovyCandy. This is your purchase receipt."}
              </p>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 rounded-xl border border-jovy-ink-line bg-white p-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-jovy-ink-soft">{copy.orderNumber}</dt>
              <dd className="mt-1 text-base font-semibold text-jovy-ink">{orderNumber(order.displayId, order.id)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-jovy-ink-soft">{spanish ? "Fecha" : "Date"}</dt>
              <dd className="mt-1 text-base font-semibold text-jovy-ink">{date ?? (spanish ? "No disponible" : "Unavailable")}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-jovy-ink-soft">{copy.orderStatus}</dt>
              <dd className="mt-1">{status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : null}</dd>
            </div>
          </dl>

          <h2 className="mt-6 text-lg font-semibold text-jovy-ink">{copy.orderSummary}</h2>
          <ul className="mt-3 grid gap-3">
            {order.items.map((item, index) => (
              <li key={`${item.title}-${index}`} className="flex items-start justify-between gap-4 border-b border-jovy-ink-line pb-3">
                <span className="flex min-w-0 items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-jovy-ink-line bg-white">
                    {item.thumbnail ? (
                      <img src={item.thumbnail} alt="" width={48} height={48} loading="lazy" className="h-full w-full object-contain p-1" />
                    ) : (
                      <span aria-hidden="true" className="h-4 w-4 rounded-full bg-jovy-teal/20" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-5 text-jovy-ink">{item.title}</span>
                    {item.variantTitle ? <span className="block text-xs text-jovy-ink-soft">{item.variantTitle}</span> : null}
                    <span className="block text-xs text-jovy-ink-soft">
                      {spanish ? `Cantidad: ${item.quantity}` : `Quantity: ${item.quantity}`}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-jovy-ink">{formatMoney(item.total, order.currencyCode, locale)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 grid gap-2 text-sm">
            <div className="flex justify-between gap-4 text-jovy-ink-soft">
              <dt>{copy.subtotal}</dt>
              <dd>{formatMoney(order.subtotal, order.currencyCode, locale)}</dd>
            </div>
            {order.discountTotal ? (
              <div className="flex justify-between gap-4 text-jovy-teal-deep">
                <dt>{copy.discount}</dt>
                <dd>-{formatMoney(order.discountTotal, order.currencyCode, locale)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 text-jovy-ink-soft">
              <dt>{copy.shipping}</dt>
              <dd>{order.shippingTotal > 0 ? formatMoney(order.shippingTotal, order.currencyCode, locale) : (spanish ? "Gratis" : "Free")}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-jovy-ink-line pt-3 text-lg font-semibold text-jovy-ink">
              <dt>{copy.total}</dt>
              <dd>{formatMoney(order.total, order.currencyCode, locale)}</dd>
            </div>
          </dl>

          <p className="mt-4 text-xs leading-5 text-jovy-ink-soft">
            {spanish
              ? "Si el pago aparece como autorizado, todavía falta la captura. Guarda este enlace o recupéralo con tu folio y correo."
              : "If the payment is shown as authorized, capture is still pending. Save this link or recover it with your order number and email."}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {completed?.accessToken ? (
              <Link
                href={orderAccessPath(locale, order.id, completed.accessToken)}
                prefetch={false}
                className={buttonClass("primary", "md")}
              >
                {spanish ? "Ver estado actualizado" : "View live status"}
              </Link>
            ) : null}
            {hasSession ? (
              <Link href={`/${locale}/cuenta/pedidos`} className={buttonClass(completed?.accessToken ? "secondary" : "primary", "md")}>
                {spanish ? "Ver mis pedidos" : "View my orders"}
              </Link>
            ) : (
              <Link href={`/${locale}/pedido/recuperar`} className={buttonClass(completed?.accessToken ? "secondary" : "primary", "md")}>
                {spanish ? "Recuperar mi pedido" : "Recover my order"}
              </Link>
            )}
            <Link href={`/${locale}/catalogo`} className={buttonClass("secondary", "md")}>
              {copy.backToCatalog}
            </Link>
          </div>

          <Link
            href={`/${locale}/pedido/recuperar`}
            className="mt-4 inline-block text-sm font-medium text-jovy-ink underline underline-offset-4"
          >
            {spanish ? "¿Perdiste tu enlace? Recupéralo por correo" : "Lost your link? Recover it by email"}
          </Link>
        </Card>
      </div>
    </main>
  )
}

export const instant = false
