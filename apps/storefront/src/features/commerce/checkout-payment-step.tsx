"use client"

import { Alert, Button, LoadingBlock } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import { visibleVariantTitle } from "@/lib/commerce/variant-label"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { CheckoutPayment, ShippingOption, StoreCart } from "@/lib/medusa/store"

import type { AddressFields } from "./checkout-page-model"
import { postJson } from "./checkout-page-model"
import { StripePaymentForm } from "./stripe-payment-form"

type Copy = Dictionary["commerce"]
type StripePayment = Extract<CheckoutPayment, { kind: "stripe" }>

function PaymentReviewCards({
  copy,
  spanish,
  address,
  selectedShipping,
  cart,
  locale,
  onEditDetails,
  onEditShipping,
}: {
  copy: Copy
  spanish: boolean
  address: AddressFields
  selectedShipping: ShippingOption | undefined
  cart: StoreCart
  locale: Locale
  onEditDetails: () => void
  onEditShipping: () => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-jovy-ink-line bg-jovy-sand p-3.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-jovy-ink-soft">{copy.contactData}</p>
          <button type="button" onClick={onEditDetails} className="text-xs font-semibold text-jovy-ink underline underline-offset-2">
            {spanish ? "Editar" : "Edit"}
          </button>
        </div>
        <p className="mt-1 break-words text-sm font-medium text-jovy-ink">{address.email}</p>
        <p className="text-xs text-jovy-ink-soft">{address.phone || (spanish ? "Sin teléfono" : "No phone")}</p>
      </div>
      <div className="rounded-xl border border-jovy-ink-line bg-jovy-sand p-3.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-jovy-ink-soft">{copy.shippingAddress}</p>
          <button type="button" onClick={onEditDetails} className="text-xs font-semibold text-jovy-ink underline underline-offset-2">
            {spanish ? "Editar" : "Edit"}
          </button>
        </div>
        <p className="mt-1 text-sm font-medium leading-5 text-jovy-ink">
          {address.first_name} {address.last_name}
        </p>
        <p className="text-xs leading-5 text-jovy-ink-soft">
          {address.address_1}{address.address_2 ? `, ${address.address_2}` : ""}<br />
          {address.city}, {address.province} {address.postal_code}
        </p>
      </div>
      <div className="rounded-xl border border-jovy-ink-line bg-jovy-sand p-3.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-jovy-ink-soft">{copy.shippingMethod}</p>
          <button type="button" onClick={onEditShipping} className="text-xs font-semibold text-jovy-ink underline underline-offset-2">
            {spanish ? "Editar" : "Edit"}
          </button>
        </div>
        <p className="mt-1 text-sm font-medium text-jovy-ink">{selectedShipping?.name ?? (spanish ? "Envío seleccionado" : "Selected shipping")}</p>
        <p className="text-xs text-jovy-ink-soft">
          {cart.shippingTotal > 0
            ? formatMoney(cart.shippingTotal, cart.currencyCode, locale)
            : (spanish ? "Gratis" : "Free")}
        </p>
      </div>
    </div>
  )
}

function MobileOrderLines({ copy, cart, locale }: { copy: Copy; cart: StoreCart; locale: Locale }) {
  return (
    <div className="grid gap-2 rounded-xl border border-jovy-ink-line p-4 lg:hidden">
      <p className="text-sm font-semibold text-jovy-ink">{copy.orderSummary}</p>
      <ul className="grid gap-2">
        {cart.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3 text-sm">
            <span className="min-w-0 text-jovy-ink-soft">
              {item.quantity} × {item.productTitle}
              {visibleVariantTitle(item.variantTitle) ? <span className="block text-xs">{visibleVariantTitle(item.variantTitle)}</span> : null}
            </span>
            <span className="shrink-0 font-medium text-jovy-ink">{formatMoney(item.total, cart.currencyCode, locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function StripePaymentBlock({
  spanish,
  locale,
  payment,
  address,
  cart,
  verifyOrder,
  onBusy,
}: {
  spanish: boolean
  locale: Locale
  payment: StripePayment
  address: AddressFields
  cart: StoreCart
  verifyOrder: () => Promise<void>
  onBusy: (busy: boolean) => void
}) {
  return (
    <div className="grid gap-3 border-t border-jovy-ink-line pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-jovy-ink">
          {spanish ? "Pago seguro" : "Secure payment"}
        </h3>
        <p className="text-sm text-jovy-ink-soft">
          {spanish ? "Total a pagar" : "Amount due"}{" "}
          <strong className="text-base text-jovy-ink">{formatMoney(payment.amount, "mxn", locale)}</strong>
        </p>
      </div>
      <StripePaymentForm
        key={payment.sessionId}
        payment={payment}
        locale={locale}
        total={formatMoney(payment.amount, "mxn", locale)}
        email={cart.email ?? address.email}
        beforeConfirm={async () => {
          await postJson("/api/checkout/payment", { sessionId: payment.sessionId, cartVersion: payment.cartVersion })
        }}
        verifyOrder={verifyOrder}
        onBusy={onBusy}
      />
      <p className="text-xs leading-5 text-jovy-ink-soft">
        {spanish
          ? "Stripe procesa el pago. JovyCandy no recibe ni guarda los datos de tu tarjeta."
          : "Stripe processes the payment. JovyCandy never receives or stores your card details."}
      </p>
    </div>
  )
}

function NonStripePaymentBlock({
  copy,
  spanish,
  manual,
  phase,
  busy,
  onPlaceOrder,
}: {
  copy: Copy
  spanish: boolean
  manual: boolean
  phase: "idle" | "confirming" | "checking"
  busy: boolean
  onPlaceOrder: () => void
}) {
  return (
    <div className="grid gap-3 border-t border-jovy-ink-line pt-5">
      {manual ? (
        <Alert tone="info" title={copy.paymentDemo}>
          {copy.paymentDemoNote}
        </Alert>
      ) : (
        <Alert tone="success">
          {spanish ? "Este pedido no requiere pago. Confírmalo para terminar." : "This order does not require payment. Confirm it to finish."}
        </Alert>
      )}
      <Button size="lg" onClick={onPlaceOrder} disabled={busy} aria-busy={busy}>
        {busy
          ? (phase === "checking"
            ? (spanish ? "Consultando el pedido…" : "Checking your order…")
            : (spanish ? "Confirmando pedido…" : "Confirming order…"))
          : copy.placeOrder}
      </Button>
      {busy ? (
        <p role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-jovy-ink-soft">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-jovy-teal-deep motion-safe:animate-pulse" />
          {phase === "checking"
            ? (spanish ? "Consultando el estado del pedido con Medusa." : "Checking the order status with Medusa.")
            : (spanish ? "Confirmando tu pedido con Medusa. No cierres esta página." : "Confirming your order with Medusa. Keep this page open.")}
        </p>
      ) : null}
    </div>
  )
}

function AwaitingPaymentBlock({
  spanish,
  busy,
  onRetry,
}: {
  spanish: boolean
  busy: boolean
  onRetry: () => void
}) {
  return (
    <div className="grid gap-3">
      <LoadingBlock label={spanish ? "Preparando el pago seguro…" : "Preparing secure payment…"} />
      <Button variant="secondary" onClick={onRetry} disabled={busy} className="justify-self-start">
        {spanish ? "Reintentar" : "Try again"}
      </Button>
    </div>
  )
}

export function CheckoutPaymentStep({
  copy,
  spanish,
  locale,
  cart,
  address,
  selectedShipping,
  payment,
  phase,
  busy,
  error,
  headingRef,
  onEditDetails,
  onEditShipping,
  onBackShipping,
  onRetryPayment,
  onPlaceOrder,
  verifyOrder,
  onBusy,
}: {
  copy: Copy
  spanish: boolean
  locale: Locale
  cart: StoreCart
  address: AddressFields
  selectedShipping: ShippingOption | undefined
  payment: CheckoutPayment | null
  phase: "idle" | "confirming" | "checking"
  busy: boolean
  error: string
  headingRef: React.RefObject<HTMLHeadingElement | null>
  onEditDetails: () => void
  onEditShipping: () => void
  onBackShipping: () => void
  onRetryPayment: () => void
  onPlaceOrder: () => void
  verifyOrder: () => Promise<void>
  onBusy: (busy: boolean) => void
}) {
  return (
    <section className="jovy-animate-in jovy-card grid grid-cols-1 gap-5 p-5 sm:p-7">
      <div>
        <h2 tabIndex={-1} ref={headingRef} className="text-xl font-semibold tracking-tight text-jovy-ink focus:outline-none">
          {spanish ? "Pago y revisión final" : "Payment and final review"}
        </h2>
        <p className="mt-1 text-sm text-jovy-ink-soft">
          {spanish
            ? "Revisa los datos de entrega y paga sin salir de esta página."
            : "Review your delivery details and pay without leaving this page."}
        </p>
      </div>

      <PaymentReviewCards
        copy={copy}
        spanish={spanish}
        address={address}
        selectedShipping={selectedShipping}
        cart={cart}
        locale={locale}
        onEditDetails={onEditDetails}
        onEditShipping={onEditShipping}
      />

      <MobileOrderLines copy={copy} cart={cart} locale={locale} />

      {payment?.kind === "stripe" ? (
        <StripePaymentBlock
          spanish={spanish}
          locale={locale}
          payment={payment}
          address={address}
          cart={cart}
          verifyOrder={verifyOrder}
          onBusy={onBusy}
        />
      ) : null}

      {payment && payment.kind !== "stripe" ? (
        <NonStripePaymentBlock
          copy={copy}
          spanish={spanish}
          manual={payment.kind === "manual"}
          phase={phase}
          busy={busy}
          onPlaceOrder={onPlaceOrder}
        />
      ) : null}

      {!payment && !error ? (
        <AwaitingPaymentBlock spanish={spanish} busy={busy} onRetry={onRetryPayment} />
      ) : null}

      <div className="border-t border-jovy-ink-line pt-4">
        <button type="button" onClick={onBackShipping} className="text-sm font-medium text-jovy-ink underline underline-offset-4">
          {spanish ? "Volver al envío" : "Back to shipping"}
        </button>
      </div>
    </section>
  )
}
