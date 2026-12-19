"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { Alert, Button, Card, LoadingBlock, Skeleton, StatusBadge, TextField, buttonClass } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import { visibleVariantTitle } from "@/lib/commerce/variant-label"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { CheckoutDraft, CheckoutPayment, ShippingOption } from "@/lib/medusa/store"
import type { Customer, CustomerAddress } from "@/lib/medusa/customer"
import type { checkoutPaymentMode } from "@/lib/medusa/checkout-payment-contract"

import { useCommerce } from "./cart-provider"
import { CheckoutSummary } from "./checkout-summary"
import { useToast } from "./toast-provider"
import { StripePaymentForm } from "./stripe-payment-form"

type Step = "details" | "shipping" | "payment"

type AddressFields = {
  email: string
  first_name: string
  last_name: string
  phone: string
  address_1: string
  address_2: string
  city: string
  province: string
  postal_code: string
}

type FieldErrors = Partial<Record<keyof AddressFields, string>>

const EMPTY_ADDRESS: AddressFields = {
  email: "",
  first_name: "",
  last_name: "",
  phone: "",
  address_1: "",
  address_2: "",
  city: "",
  province: "",
  postal_code: "",
}

const STEP_ORDER: Step[] = ["details", "shipping", "payment"]

type PostError = Error & {
  status?: number
  uncertain?: boolean
  supportCode?: string
  retryable?: boolean
}

async function postJson<T extends { message?: string }>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })
  const payload = (await response.json().catch(() => null)) as
    | (T & { supportCode?: string; retryable?: boolean })
    | null
  if (!response.ok || !payload) {
    const error = new Error(payload?.message ?? "No se pudo completar la operación.") as PostError
    error.status = response.status
    error.uncertain = Boolean((payload as { uncertain?: boolean } | null)?.uncertain)
    error.supportCode = payload?.supportCode
    error.retryable = payload?.retryable
    throw error
  }
  return payload
}

export function CheckoutPage({ locale, dictionary, customer, draft, paymentMode }: {
  locale: Locale
  dictionary: Dictionary
  customer: Customer | null
  draft: CheckoutDraft
  paymentMode: ReturnType<typeof checkoutPaymentMode>
}) {
  const copy = dictionary.commerce
  const router = useRouter()
  const { cart, loading, refresh, syncing } = useCommerce()
  const { notify } = useToast()
  const spanish = locale === "es"
  const [step, setStep] = useState<Step>("details")
  const defaultAddress = customer?.addresses.find((entry) => entry.country_code === "mx" && entry.is_default_shipping)
  const [address, setAddress] = useState<AddressFields>(() => ({
    ...EMPTY_ADDRESS,
    email: draft?.email ?? customer?.email ?? "",
    first_name: draft?.first_name ?? defaultAddress?.first_name ?? customer?.first_name ?? "",
    last_name: draft?.last_name ?? defaultAddress?.last_name ?? customer?.last_name ?? "",
    phone: draft?.phone ?? (defaultAddress?.phone || customer?.phone || ""),
    address_1: draft?.address_1 ?? defaultAddress?.address_1 ?? "",
    address_2: draft ? (draft.address_2 ?? "") : (defaultAddress?.address_2 ?? ""),
    city: draft?.city ?? defaultAddress?.city ?? "",
    province: draft?.province ?? defaultAddress?.province ?? "",
    postal_code: draft?.postal_code ?? defaultAddress?.postal_code ?? "",
  }))
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [options, setOptions] = useState<ShippingOption[]>([])
  const [selectedOption, setSelectedOption] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [errorAction, setErrorAction] = useState<"payment" | null>(null)
  const [payment, setPayment] = useState<CheckoutPayment | null>(null)
  const [phase, setPhase] = useState<"idle" | "confirming" | "checking">("idle")
  const [uncertain, setUncertain] = useState(false)
  const completing = useRef(false)
  const progressHeading = useRef<HTMLHeadingElement>(null)

  const describeError = (reason: unknown) => {
    const message = reason instanceof Error ? reason.message : copy.error
    const supportCode = (reason as PostError | null)?.supportCode
    return supportCode
      ? `${message} (${spanish ? "Código de soporte" : "Support code"}: ${supportCode})`
      : message
  }
  const canRetryPayment = (reason: unknown) =>
    (reason as PostError | null)?.retryable !== false

  const stepLabels: Record<Step, { full: string; short: string }> = {
    details: { full: spanish ? "Datos y dirección" : "Details and address", short: spanish ? "Datos" : "Details" },
    shipping: { full: spanish ? "Envío" : "Shipping", short: spanish ? "Envío" : "Shipping" },
    payment: { full: spanish ? "Pago y revisión" : "Payment and review", short: spanish ? "Pago" : "Payment" },
  }
  const currentIndex = STEP_ORDER.indexOf(step)
  const selectedShipping = options.find((option) => option.id === selectedOption)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [step])

  useEffect(() => {
    if (step !== "details") progressHeading.current?.focus()
  }, [step])

  function goTo(target: Step) {
    if (busy) return
    if (STEP_ORDER.indexOf(target) >= currentIndex) return
    if (target !== "payment") setPayment(null)
    setUncertain(false)
    setError("")
    setErrorAction(null)
    setStep(target)
  }

  function reuseAddress(saved?: CustomerAddress) {
    if (!saved) return
    setFieldErrors({})
    setAddress((current) => ({
      ...current,
      first_name: saved.first_name ?? current.first_name,
      last_name: saved.last_name ?? current.last_name,
      phone: saved.phone ?? current.phone,
      address_1: saved.address_1 ?? "",
      address_2: saved.address_2 ?? "",
      city: saved.city ?? "",
      province: saved.province ?? "",
      postal_code: saved.postal_code ?? "",
    }))
  }

  if (loading && !cart) {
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
  if (!cart || !cart.items.length) {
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

  const updateAddress = (field: keyof AddressFields, value: string) => {
    setAddress((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  const validateDetails = () => {
    const next: FieldErrors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) next.email = copy.invalidEmail
    if (!address.first_name.trim()) next.first_name = copy.required
    if (!address.last_name.trim()) next.last_name = copy.required
    if (!address.address_1.trim()) next.address_1 = copy.required
    if (!address.city.trim()) next.city = copy.required
    if (!address.province.trim()) next.province = copy.required
    if (!/^\d{5}$/.test(address.postal_code)) next.postal_code = copy.invalidPostal
    setFieldErrors(next)
    const firstInvalid = Object.keys(next)[0]
    if (firstInvalid) document.getElementById(firstInvalid)?.focus()
    return Object.keys(next).length === 0
  }

  const submitAddress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setErrorAction(null)
    if (!validateDetails()) return
    setBusy(true)
    try {
      await postJson("/api/checkout/address", { ...address, country_code: "mx" })
      const response = await fetch("/api/checkout/shipping-options", { cache: "no-store" })
      const payload = (await response.json()) as { options?: ShippingOption[]; message?: string }
      if (!response.ok) throw new Error(payload.message ?? copy.error)
      setOptions(payload.options ?? [])
      await refresh()
      setStep("shipping")
    } catch (reason) {
      setError(describeError(reason))
    } finally {
      setBusy(false)
    }
  }

  const preparePayment = async () => {
    if (syncing) throw new Error(copy.syncBeforeCheckout)
    const result = await postJson<{ payment?: CheckoutPayment; message?: string }>("/api/checkout/payment", {})
    if (!result.payment) throw new Error(copy.error)
    setPayment(result.payment)
    await refresh()
    return result.payment
  }

  const submitShipping = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedOption) return
    setBusy(true)
    setError("")
    setErrorAction(null)
    let preparingPayment = false
    try {
      await postJson("/api/checkout/shipping-method", { option_id: selectedOption })
      await refresh()
      preparingPayment = true
      await preparePayment()
      preparingPayment = false
      setStep("payment")
    } catch (reason) {
      setError(describeError(reason))
      setErrorAction(
        preparingPayment && canRetryPayment(reason) ? "payment" : null,
      )
    } finally {
      setBusy(false)
    }
  }

  const retryPayment = async () => {
    setBusy(true)
    setError("")
    setErrorAction(null)
    try {
      await preparePayment()
      if (step !== "payment") setStep("payment")
    } catch (reason) {
      setError(describeError(reason))
      setErrorAction(canRetryPayment(reason) ? "payment" : null)
    } finally {
      setBusy(false)
    }
  }

  const verifyOrder = async () => {
    const result = await postJson<{ order?: { id: string }; message?: string }>("/api/checkout/complete", {})
    if (!result.order?.id) throw new Error(copy.error)
    notify({ title: copy.orderPlaced, description: copy.orderPlacedLead })
    router.replace(`/${locale}/checkout/confirmacion`)
    void refresh()
  }

  const placeOrder = async () => {
    if (completing.current) return
    completing.current = true
    setBusy(true)
    setError("")
    setErrorAction(null)
    setUncertain(false)
    setPhase("confirming")
    try {
      await verifyOrder()
    } catch (reason) {
      const failure = reason as PostError
      // Un fallo de transporte al confirmar no permite saber si el pedido se
      // creó. La UI no debe invitar a pagar de nuevo: ofrece consultar el estado.
      const unknownOutcome =
        failure.uncertain ||
        typeof failure.status !== "number" ||
        failure.status >= 500
      if (unknownOutcome) {
        setUncertain(true)
      } else {
        setError(describeError(failure))
      }
      setBusy(false)
      completing.current = false
    } finally {
      setPhase("idle")
    }
  }

  const checkOrder = async () => {
    if (completing.current) return
    completing.current = true
    setBusy(true)
    setError("")
    setErrorAction(null)
    setPhase("checking")
    try {
      await verifyOrder()
    } catch (reason) {
      const failure = reason as PostError
      const unknownOutcome =
        failure.uncertain ||
        typeof failure.status !== "number" ||
        failure.status >= 500
      if (unknownOutcome) {
        setUncertain(true)
      } else {
        setError(describeError(failure))
      }
      setBusy(false)
      completing.current = false
    } finally {
      setPhase("idle")
    }
  }

  const summary = (
    <CheckoutSummary locale={locale} dictionary={dictionary} cart={cart} syncing={syncing} disabled={busy || payment?.kind === "stripe"} />
  )

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-0 sm:px-6 lg:px-8">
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
          {paymentMode === "stripe" && cart.shippingMethodId ? (
            <Link href={`/${locale}/checkout/retorno`} className="text-sm font-medium text-jovy-ink underline underline-offset-4">
              {spanish ? "¿Ya autorizaste el pago? Consulta tu pedido" : "Already authorized payment? Check your order"}
            </Link>
          ) : null}
        </div>
      </header>

      <nav aria-label={spanish ? "Pasos de la compra" : "Checkout steps"} className="mb-6">
        <ol className="grid grid-cols-3 gap-1 rounded-jovy border border-jovy-ink-line bg-white p-1 shadow-jovy-card sm:gap-2 sm:p-2">
          {STEP_ORDER.map((key, index) => {
            const state = index === currentIndex ? "current" : index < currentIndex ? "done" : "todo"
            return (
              <li key={key} className="min-w-0">
                <button
                  type="button"
                  onClick={() => goTo(key)}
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
                  <span className="min-w-0 sm:hidden">{stepLabels[key].short}</span>
                  <span className="hidden min-w-0 sm:inline">{stepLabels[key].full}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid min-w-0 grid-cols-1 gap-5">
          <details className="group rounded-jovy border border-jovy-ink-line bg-white p-4 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-jovy-ink">
              <span>{copy.orderSummary}</span>
              <span className="flex items-center gap-2">
                {!cart.shippingMethodId ? (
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

          {error ? (
            <Alert tone="error">
              <p>{error}</p>
              {errorAction === "payment" ? (
                <div className="mt-3">
                  <Button variant="secondary" onClick={() => void retryPayment()} disabled={busy}>
                    {busy ? copy.processing : copy.retry}
                  </Button>
                </div>
              ) : null}
            </Alert>
          ) : null}

          {uncertain ? (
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
                <Button variant="secondary" onClick={() => void checkOrder()} disabled={busy}>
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
          ) : null}

          {step === "details" ? (
            <form onSubmit={submitAddress} className="jovy-animate-in grid grid-cols-1 gap-6 rounded-jovy border border-jovy-ink-line bg-white p-5 shadow-jovy-card sm:p-7">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-jovy-ink">{copy.contactData}</h2>
                <p className="mt-1 text-sm text-jovy-ink-soft">
                  {customer
                    ? (spanish ? "Usaremos estos datos para avisarte del pedido." : "We will use these details to update you about the order.")
                    : spanish
                      ? "Compra como invitado. Si quieres guardar direcciones, "
                      : "Check out as a guest. To save addresses, "}
                  {!customer ? (
                    <Link href={`/${locale}/cuenta`} className="font-semibold text-jovy-ink underline underline-offset-4">
                      {spanish ? "inicia sesión" : "sign in"}
                    </Link>
                  ) : null}
                  {!customer ? "." : null}
                </p>
              </div>

              {customer?.addresses.some((entry) => entry.country_code === "mx") ? (
                <label className="grid gap-1.5 text-sm font-semibold text-jovy-ink">
                  {spanish ? "Usar una dirección guardada" : "Use a saved address"}
                  <select
                    defaultValue={draft ? "" : (defaultAddress?.id ?? "")}
                    onChange={(event) => reuseAddress(customer.addresses.find((entry) => entry.id === event.target.value))}
                    className="min-h-12 w-full min-w-0 rounded-xl border border-jovy-ink-line bg-white px-3 text-base font-normal"
                  >
                    <option value="">{spanish ? "Escribir otra dirección" : "Enter another address"}</option>
                    {customer.addresses.filter((entry) => entry.country_code === "mx").map((entry) => (
                      <option value={entry.id} key={entry.id}>
                        {entry.address_1}, {entry.city} · {entry.postal_code}
                        {entry.is_default_shipping ? (spanish ? " (predeterminada)" : " (default)") : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label={copy.email} name="email" type="email" autoComplete="email" inputMode="email"
                  value={address.email} error={fieldErrors.email} onChange={(event) => updateAddress("email", event.target.value)} />
                <TextField label={copy.phone} name="phone" type="tel" autoComplete="tel" inputMode="tel" optional optionalLabel={spanish ? "Opcional" : "Optional"}
                  value={address.phone} error={fieldErrors.phone} onChange={(event) => updateAddress("phone", event.target.value)} />
                <TextField label={copy.firstName} name="first_name" autoComplete="given-name"
                  value={address.first_name} error={fieldErrors.first_name} onChange={(event) => updateAddress("first_name", event.target.value)} />
                <TextField label={copy.lastName} name="last_name" autoComplete="family-name"
                  value={address.last_name} error={fieldErrors.last_name} onChange={(event) => updateAddress("last_name", event.target.value)} />
              </div>

              <div className="grid gap-4 border-t border-jovy-ink-line pt-6">
                <h2 className="text-xl font-semibold tracking-tight text-jovy-ink">{copy.shippingAddress}</h2>
                <TextField label={copy.address1} name="address_1" autoComplete="address-line1"
                  value={address.address_1} error={fieldErrors.address_1} onChange={(event) => updateAddress("address_1", event.target.value)} />
                <TextField label={copy.address2} name="address_2" autoComplete="address-line2" optional optionalLabel={spanish ? "Opcional" : "Optional"}
                  value={address.address_2} onChange={(event) => updateAddress("address_2", event.target.value)} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label={copy.city} name="city" autoComplete="address-level2"
                    value={address.city} error={fieldErrors.city} onChange={(event) => updateAddress("city", event.target.value)} />
                  <TextField label={copy.state} name="province" autoComplete="address-level1"
                    value={address.province} error={fieldErrors.province} onChange={(event) => updateAddress("province", event.target.value)} />
                  <TextField label={copy.postalCode} name="postal_code" autoComplete="postal-code" inputMode="numeric" maxLength={5}
                    value={address.postal_code} error={fieldErrors.postal_code} onChange={(event) => updateAddress("postal_code", event.target.value)} />
                  <div className="grid content-start gap-1.5">
                    <span className="text-sm font-semibold text-jovy-ink">{copy.country}</span>
                    <p className="flex min-h-12 items-center gap-2 rounded-xl border border-jovy-ink-line bg-jovy-sand px-3.5 text-base text-jovy-ink">
                      <span aria-hidden="true">🇲🇽</span> México
                    </p>
                    <span className="text-xs text-jovy-ink-soft">
                      {spanish ? "Por ahora solo enviamos dentro de México." : "We currently ship within Mexico only."}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-jovy-ink-line pt-5">
                <Link href={`/${locale}/carrito`} className="text-sm font-medium text-jovy-ink underline underline-offset-4">
                  {spanish ? "Volver al carrito" : "Back to cart"}
                </Link>
                <Button type="submit" size="lg" disabled={busy}>
                  {busy ? copy.processing : copy.continueToShipping}
                </Button>
              </div>
            </form>
          ) : null}

          {step === "shipping" ? (
            <form onSubmit={submitShipping} className="jovy-animate-in grid grid-cols-1 gap-5 rounded-jovy border border-jovy-ink-line bg-white p-5 shadow-jovy-card sm:p-7">
              <div>
                <h2 tabIndex={-1} ref={progressHeading} className="text-xl font-semibold tracking-tight text-jovy-ink focus:outline-none">
                  {copy.shippingMethod}
                </h2>
                <p className="mt-1 text-sm text-jovy-ink-soft">
                  {spanish ? "Elige cómo quieres recibir tu pedido." : "Choose how you want to receive your order."}
                </p>
              </div>
              {options.length ? (
                <fieldset className="grid gap-3">
                  <legend className="sr-only">{copy.shippingMethod}</legend>
                  {options.map((option) => (
                    <label
                      key={option.id}
                      className={`flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-xl border p-4 transition ${
                        selectedOption === option.id
                          ? "border-jovy-teal-deep bg-jovy-teal-soft/50 ring-1 ring-jovy-teal-deep"
                          : "border-jovy-ink-line bg-white hover:border-jovy-ink/30"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="shipping-option"
                          value={option.id}
                          checked={selectedOption === option.id}
                          onChange={() => setSelectedOption(option.id)}
                          className="h-5 w-5 accent-jovy-teal-deep"
                        />
                        <span>
                          <span className="block text-sm font-semibold text-jovy-ink">{option.name}</span>
                          <span className="block text-xs text-jovy-ink-soft">
                            {spanish ? "Entrega a domicilio" : "Home delivery"}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-jovy-ink">
                        {option.amount > 0
                          ? formatMoney(option.amount, option.currencyCode, locale)
                          : (spanish ? "Gratis" : "Free")}
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <Alert tone="warning">
                  {copy.noShipping}
                </Alert>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-jovy-ink-line pt-5">
                <button type="button" onClick={() => goTo("details")} className="text-sm font-medium text-jovy-ink underline underline-offset-4">
                  {spanish ? "Editar dirección" : "Edit address"}
                </button>
                <Button type="submit" size="lg" disabled={busy || !selectedOption}>
                  {busy ? copy.processing : copy.continueToPayment}
                </Button>
              </div>
            </form>
          ) : null}

          {step === "payment" ? (
            <section className="jovy-animate-in grid grid-cols-1 gap-5 rounded-jovy border border-jovy-ink-line bg-white p-5 shadow-jovy-card sm:p-7">
              <div>
                <h2 tabIndex={-1} ref={progressHeading} className="text-xl font-semibold tracking-tight text-jovy-ink focus:outline-none">
                  {spanish ? "Pago y revisión final" : "Payment and final review"}
                </h2>
                <p className="mt-1 text-sm text-jovy-ink-soft">
                  {spanish
                    ? "Revisa los datos de entrega y paga sin salir de esta página."
                    : "Review your delivery details and pay without leaving this page."}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-jovy-ink-line bg-jovy-sand p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-jovy-ink-soft">{copy.contactData}</p>
                    <button type="button" onClick={() => goTo("details")} className="text-xs font-semibold text-jovy-ink underline underline-offset-2">
                      {spanish ? "Editar" : "Edit"}
                    </button>
                  </div>
                  <p className="mt-1 break-words text-sm font-medium text-jovy-ink">{address.email}</p>
                  <p className="text-xs text-jovy-ink-soft">{address.phone || (spanish ? "Sin teléfono" : "No phone")}</p>
                </div>
                <div className="rounded-xl border border-jovy-ink-line bg-jovy-sand p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-jovy-ink-soft">{copy.shippingAddress}</p>
                    <button type="button" onClick={() => goTo("details")} className="text-xs font-semibold text-jovy-ink underline underline-offset-2">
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
                    <button type="button" onClick={() => goTo("shipping")} className="text-xs font-semibold text-jovy-ink underline underline-offset-2">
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

              {payment?.kind === "stripe" ? (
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
                    onBusy={setBusy}
                  />
                  <p className="text-xs leading-5 text-jovy-ink-soft">
                    {spanish
                      ? "Stripe procesa el pago. JovyCandy no recibe ni guarda los datos de tu tarjeta."
                      : "Stripe processes the payment. JovyCandy never receives or stores your card details."}
                  </p>
                </div>
              ) : null}

              {payment && payment.kind !== "stripe" ? (
                <div className="grid gap-3 border-t border-jovy-ink-line pt-5">
                  {payment.kind === "manual" ? (
                    <Alert tone="info" title={copy.paymentDemo}>
                      {copy.paymentDemoNote}
                    </Alert>
                  ) : (
                    <Alert tone="success">
                      {spanish ? "Este pedido no requiere pago. Confírmalo para terminar." : "This order does not require payment. Confirm it to finish."}
                    </Alert>
                  )}
                  <Button size="lg" onClick={() => void placeOrder()} disabled={busy} aria-busy={busy}>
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
              ) : null}

              {!payment && !error ? (
                <div className="grid gap-3">
                  <LoadingBlock label={spanish ? "Preparando el pago seguro…" : "Preparing secure payment…"} />
                  <Button variant="secondary" onClick={() => void retryPayment()} disabled={busy} className="justify-self-start">
                    {spanish ? "Reintentar" : "Try again"}
                  </Button>
                </div>
              ) : null}

              <div className="border-t border-jovy-ink-line pt-4">
                <button type="button" onClick={() => goTo("shipping")} className="text-sm font-medium text-jovy-ink underline underline-offset-4">
                  {spanish ? "Volver al envío" : "Back to shipping"}
                </button>
              </div>
            </section>
          ) : null}
        </div>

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
      </div>
    </div>
  )
}
