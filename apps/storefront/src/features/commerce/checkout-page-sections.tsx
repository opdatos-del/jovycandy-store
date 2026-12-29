"use client"

import Link from "next/link"
import type { ReactNode } from "react"

import { Alert, Button, Card, Skeleton, StatusBadge, buttonClass } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { checkoutPaymentMode } from "@/lib/medusa/checkout-payment-contract"
import type { StoreCart } from "@/lib/medusa/store"

import { STEP_ORDER, type Step } from "./checkout-page-model"

type Copy = Dictionary["commerce"]

export function CheckoutLoadingSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-0 sm:px-6 lg:px-8">
      <div className="grid gap-6">
        <div className="grid gap-2">
          <Skeleton className="h-3 w-44" />
          <Skeleton className="h-9 w-72 max-w-full" />
          <Skeleton className="h-4 w-full max-w-2xl" />
        </div>
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-[520px] w-full" />
          <Skeleton className="h-[320px] w-full" />
        </div>
      </div>
    </div>
  )
}

export function CheckoutEmptyState({ locale, copy }: { locale: Locale; copy: Copy }) {
  return (
    <div className="mx-auto flex min-h-[calc(100svh-6rem)] max-w-6xl items-start justify-center px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full place-items-center gap-5 py-16 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-jovy-ink">{copy.emptyCheckout}</h1>
        <Link href={`/${locale}/catalogo`} className={buttonClass("primary", "md")}>
          {copy.continueShopping}
        </Link>
      </div>
    </div>
  )
}

export function CheckoutHeader({
  copy,
  spanish,
  paymentMode,
  hasShippingMethod,
  locale,
}: {
  copy: Copy
  spanish: boolean
  paymentMode: ReturnType<typeof checkoutPaymentMode>
  hasShippingMethod: boolean
  locale: Locale
}) {
  return (
    <header className="mb-6 grid gap-2">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-jovy-berry">
        JovyCandy · {copy.checkoutTitle}
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-jovy-ink sm:text-4xl">
        {spanish ? "Finaliza tu compra" : "Finish your purchase"}
      </h1>
      <p className="max-w-2xl text-sm leading-6 text-jovy-ink-soft">{copy.checkoutLead}</p>
      <div className="flex flex-wrap items-center gap-2">
        {paymentMode === "stripe" ? (
          <StatusBadge tone="success">
            {spanish ? "Stripe en modo de pruebas · sin cargos reales" : "Stripe test mode · no real charges"}
          </StatusBadge>
        ) : null}
        {paymentMode === "manual" ? (
          <StatusBadge tone="info">
            {spanish ? "Entorno de laboratorio" : "Lab environment"}
          </StatusBadge>
        ) : null}
        {paymentMode === "stripe" && hasShippingMethod ? (
          <Link href={`/${locale}/checkout/retorno`} className="text-sm font-medium text-jovy-ink underline underline-offset-4">
            {spanish ? "¿Ya autorizaste el pago? Consulta tu pedido" : "Already authorized payment? Check your order"}
          </Link>
        ) : null}
      </div>
    </header>
  )
}

export function CheckoutStepper({
  labels,
  spanish,
  currentIndex,
  busy,
  onGoTo,
}: {
  labels: Record<Step, { full: string; short: string }>
  spanish: boolean
  currentIndex: number
  busy: boolean
  onGoTo: (target: Step) => void
}) {
  return (
    <nav aria-label={spanish ? "Pasos de la compra" : "Checkout steps"} className="mb-6">
      <ol className="jovy-card grid grid-cols-3 gap-1 p-1 sm:gap-2 sm:p-2">
        {STEP_ORDER.map((key, index) => {
          const state = index === currentIndex ? "current" : index < currentIndex ? "done" : "todo"
          return (
            <li key={key} className="min-w-0">
              <button
                type="button"
                onClick={() => onGoTo(key)}
                disabled={state !== "done" || busy}
                aria-current={state === "current" ? "step" : undefined}
                className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-xs font-semibold transition sm:px-3 sm:text-sm ${
                  state === "current"
                    ? "bg-jovy-ink text-white"
                    : state === "done"
                      ? "text-jovy-ink hover:bg-jovy-sand"
                      : "text-jovy-ink-soft"
                } disabled:cursor-default`}
              >
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs ${
                  state === "current" ? "bg-white/15 text-white" : state === "done" ? "bg-jovy-teal-soft text-jovy-teal-deep" : "bg-jovy-ink/5"
                }`}>
                  {state === "done" ? "✓" : index + 1}
                </span>
                <span className="min-w-0 sm:hidden">{labels[key].short}</span>
                <span className="hidden min-w-0 sm:inline">{labels[key].full}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function CheckoutErrorAlert({
  copy,
  error,
  errorAction,
  busy,
  onRetry,
}: {
  copy: Copy
  error: string
  errorAction: "payment" | null
  busy: boolean
  onRetry: () => void
}) {
  if (!error) return null
  return (
    <Alert tone="error">
      <p>{error}</p>
      {errorAction === "payment" ? (
        <div className="mt-3">
          <Button variant="secondary" onClick={onRetry} disabled={busy}>
            {busy ? copy.processing : copy.retry}
          </Button>
        </div>
      ) : null}
    </Alert>
  )
}

export function CheckoutUncertainAlert({
  uncertain,
  spanish,
  busy,
  locale,
  onCheckOrder,
}: {
  uncertain: boolean
  spanish: boolean
  busy: boolean
  locale: Locale
  onCheckOrder: () => void
}) {
  if (!uncertain) return null
  return (
    <Alert
      tone="warning"
      title={spanish ? "No sabemos si el pedido quedó creado" : "We could not confirm whether the order was created"}
    >
      <p>
        {spanish
          ? "La conexión falló mientras confirmábamos el pedido. No vuelvas a pagar: consulta el estado para recuperar el pedido si Medusa ya lo creó."
          : "The connection failed while confirming your order. Do not pay again: check the status to recover the order if Medusa already created it."}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={onCheckOrder} disabled={busy}>
          {busy
            ? (spanish ? "Consultando…" : "Checking…")
            : (spanish ? "Consultar pedido" : "Check order")}
        </Button>
        <Link
          href={`/${locale}/checkout/retorno`}
          className="text-sm font-semibold text-jovy-ink underline underline-offset-4"
        >
          {spanish ? "Ver estado del pedido" : "View order status"}
        </Link>
      </div>
    </Alert>
  )
}

export function CheckoutMobileSummary({
  copy,
  spanish,
  hasShippingMethod,
  cart,
  locale,
  summary,
}: {
  copy: Copy
  spanish: boolean
  hasShippingMethod: boolean
  cart: StoreCart
  locale: Locale
  summary: ReactNode
}) {
  return (
    <details className="jovy-card group p-4 lg:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-jovy-ink">
        <span>{copy.orderSummary}</span>
        <span className="flex items-center gap-2">
          {!hasShippingMethod ? (
            <span className="text-[11px] font-medium text-jovy-ink-soft">
              {spanish ? "Parcial" : "Partial"}
            </span>
          ) : null}
          <strong className="text-base tabular-nums">{formatMoney(cart.total, cart.currencyCode, locale)}</strong>
          <span aria-hidden="true" className="text-jovy-ink-soft transition group-open:rotate-180">⌄</span>
        </span>
      </summary>
      <div className="mt-4 border-t border-jovy-ink-line pt-4">{summary}</div>
    </details>
  )
}

export function CheckoutSummaryAside({
  copy,
  spanish,
  cart,
  summary,
}: {
  copy: Copy
  spanish: boolean
  cart: StoreCart
  summary: ReactNode
}) {
  return (
    <aside className="hidden lg:block">
      <Card className="sticky top-28">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-jovy-ink">{copy.orderSummary}</h2>
          <span className="text-xs text-jovy-ink-soft">
            {cart.itemCount} {cart.itemCount === 1 ? copy.item : copy.items}
          </span>
        </div>
        {summary}
      </Card>
      <p className="mt-4 px-2 text-xs leading-5 text-jovy-ink-soft">
        {spanish
          ? "Pago cifrado. No guardamos datos de tarjeta. Los importes los calcula Medusa al confirmar."
          : "Encrypted payment. We do not store card data. Amounts are calculated by Medusa at confirmation."}
      </p>
    </aside>
  )
}
