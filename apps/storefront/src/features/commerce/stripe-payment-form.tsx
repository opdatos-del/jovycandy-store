"use client"

import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { loadStripe } from "@stripe/stripe-js/pure"
import { useRef, useState, type FormEvent } from "react"

import type { Locale } from "@/lib/i18n"
import type { CheckoutPayment } from "@/lib/medusa/store"

type Props = {
  payment: Extract<CheckoutPayment, { kind: "stripe" }>
  locale: Locale
  total: string
  email: string
  beforeConfirm: () => Promise<void>
  verifyOrder: () => Promise<void>
  onBusy: (busy: boolean) => void
}

/**
 * Integración visual de Stripe con la marca JovyCandy.
 *
 * La personalización usa únicamente la Appearance API oficial. Los campos
 * internos del Payment Element no se estilan con CSS externo: Stripe controla
 * su DOM y su accesibilidad.
 */
const appearance = {
  theme: "stripe" as const,
  variables: {
    colorPrimary: "#0d3b6e",
    colorBackground: "#ffffff",
    colorText: "#12263f",
    colorTextSecondary: "#5b6f82",
    colorDanger: "#b4234a",
    fontFamily: '"Arial Narrow", Arial, Helvetica, sans-serif',
    fontSizeBase: "16px",
    borderRadius: "12px",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": {
      border: "1px solid #dbe3ec",
      boxShadow: "none",
      padding: "12px 14px",
    },
    ".Input:focus": {
      border: "1px solid #007f7b",
      boxShadow: "0 0 0 3px rgba(0, 175, 170, 0.18)",
    },
    ".Label": {
      color: "#0d3b6e",
      fontWeight: "600",
    },
    ".Tab": {
      border: "1px solid #dbe3ec",
      boxShadow: "none",
    },
    ".Tab--selected": {
      border: "1px solid #007f7b",
      backgroundColor: "#eafaf6",
      color: "#0d3b6e",
    },
    ".Tab:hover": {
      color: "#0d3b6e",
    },
    ".Block": {
      border: "1px solid #dbe3ec",
      backgroundColor: "#fffdf7",
    },
  },
}

export function StripePaymentForm(props: Props) {
  const [stripe] = useState(() => loadStripe(props.payment.publishableKey))
  return (
    <Elements stripe={stripe} options={{
      clientSecret: props.payment.clientSecret,
      locale: props.locale,
      appearance,
    }}>
      <PaymentForm {...props} />
    </Elements>
  )
}

function PaymentForm({ locale, total, email, beforeConfirm, verifyOrder, onBusy }: Props) {
  const stripe = useStripe()
  const elements = useElements()
  const spanish = locale === "es"
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [verifyOnly, setVerifyOnly] = useState(false)
  const [error, setError] = useState("")
  const inFlight = useRef(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current || (!verifyOnly && (!stripe || !elements || !ready))) return
    inFlight.current = true
    setBusy(true)
    onBusy(true)
    setError("")
    let verifying = verifyOnly
    try {
      if (!verifying && stripe && elements) {
        await beforeConfirm()
        // No desmontar PaymentElement mientras Stripe confirma: el elemento
        // debe seguir montado hasta que confirmPayment resuelva.
        const { error, paymentIntent } = await stripe.confirmPayment({
          elements,
          confirmParams: { return_url: new URL(`/${locale}/checkout/retorno`, window.location.origin).href },
          redirect: "if_required",
        })
        if (error && ["card_error", "validation_error", "integration_error"].includes(error.type)) {
          verifying = false
          setError(error.message ?? (spanish ? "Revisa los datos del pago." : "Check the payment details."))
          return
        }
        if (paymentIntent?.status === "requires_payment_method") {
          verifying = false
          setError(spanish ? "Pago rechazado. Usa otra tarjeta." : "Payment declined. Try another card.")
          return
        }
        verifying = true
      }
      await verifyOrder()
    } catch {
      // Si la confirmación quedó incierta, se retira el formulario para no
      // enviar un segundo cobro; la consulta de estado es la vía de salida.
      if (verifying) setVerifyOnly(true)
      setError(verifying
        ? (spanish ? "El pedido todavía no está confirmado. Consulta su estado antes de volver a pagar." : "Your order is not confirmed yet. Check its status before paying again.")
        : (spanish ? "No se pudo verificar el total. Vuelve al resumen antes de pagar." : "We couldn't verify the total. Return to the summary before paying."))
    } finally {
      inFlight.current = false
      setBusy(false)
      onBusy(false)
    }
  }

  return (
    <form aria-label={spanish ? "Pago seguro con Stripe" : "Secure Stripe payment"}
      method="post" onSubmit={submit} className="grid gap-4" aria-busy={busy}>
      {!verifyOnly ? (
        <div className="rounded-xl border border-jovy-ink-line bg-white p-1">
          <PaymentElement
            options={{
              defaultValues: { billingDetails: { email } },
              layout: "tabs",
            }}
            onReady={() => setReady(true)}
            onLoadError={() => {
              setError(spanish ? "No se pudo cargar Stripe. Recarga la página e intenta de nuevo." : "Stripe could not load. Reload the page and try again.")
            }}
          />
        </div>
      ) : null}
      <p aria-live="polite" className="min-h-0 text-sm text-jovy-danger">{error}</p>
      <button
        type="submit"
        disabled={busy || (!verifyOnly && (!ready || !stripe))}
        className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-jovy-ink px-6 text-base font-semibold text-white transition-colors hover:bg-jovy-ink/90 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="10" width="16" height="11" rx="2.5" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        {busy ? (spanish ? "Verificando…" : "Checking…") : verifyOnly
          ? (spanish ? "Consultar estado del pedido" : "Check order status")
          : (spanish ? `Pagar ${total}` : `Pay ${total}`)}
      </button>
    </form>
  )
}
