"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import type { Dictionary, Locale } from "@/lib/i18n"
import type { checkoutPaymentMode } from "@/lib/medusa/checkout-payment-contract"
import type { Customer, CustomerAddress } from "@/lib/medusa/customer"
import type { CheckoutDraft, CheckoutPayment, ShippingOption } from "@/lib/medusa/store"

import { useCommerce } from "./cart-provider"
import {
  CheckoutEmptyState,
  CheckoutErrorAlert,
  CheckoutHeader,
  CheckoutLoadingSkeleton,
  CheckoutMobileSummary,
  CheckoutStepper,
  CheckoutSummaryAside,
  CheckoutUncertainAlert,
} from "./checkout-page-sections"
import {
  applySavedAddress,
  canRetryPayment,
  checkoutStepLabels,
  describeCheckoutError,
  initialAddress,
  isUnknownCheckoutOutcome,
  postJson,
  STEP_ORDER,
  validateCheckoutAddress,
  type AddressFields,
  type FieldErrors,
  type Step,
} from "./checkout-page-model"
import { CheckoutDetailsStep } from "./checkout-details-step"
import { CheckoutPaymentStep } from "./checkout-payment-step"
import { CheckoutShippingStep } from "./checkout-shipping-step"
import { CheckoutSummary } from "./checkout-summary"
import { useToast } from "./toast-provider"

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
  const [address, setAddress] = useState<AddressFields>(() => initialAddress(draft, customer, defaultAddress))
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

  const describeError = (reason: unknown) => describeCheckoutError(reason, copy.error, spanish)
  const stepLabels = checkoutStepLabels(spanish)
  const currentIndex = STEP_ORDER.indexOf(step)
  const selectedShipping = options.find((option) => option.id === selectedOption)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [step])

  useEffect(() => {
    if (step !== "details") progressHeading.current?.focus()
  }, [step])

  if (loading && !cart) return <CheckoutLoadingSkeleton />
  if (!cart || !cart.items.length) return <CheckoutEmptyState locale={locale} copy={copy} />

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
    setAddress((current) => applySavedAddress(current, saved))
  }

  const updateAddress = (field: keyof AddressFields, value: string) => {
    setAddress((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  const validateDetails = () => {
    const next = validateCheckoutAddress(address, copy)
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
      if (isUnknownCheckoutOutcome(reason)) {
        setUncertain(true)
      } else {
        setError(describeError(reason))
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
      if (isUnknownCheckoutOutcome(reason)) {
        setUncertain(true)
      } else {
        setError(describeError(reason))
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
      <CheckoutHeader
        copy={copy}
        spanish={spanish}
        paymentMode={paymentMode}
        hasShippingMethod={Boolean(cart.shippingMethodId)}
        locale={locale}
      />
      <CheckoutStepper
        labels={stepLabels}
        spanish={spanish}
        currentIndex={currentIndex}
        busy={busy}
        onGoTo={goTo}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid min-w-0 grid-cols-1 gap-5">
          <CheckoutMobileSummary
            copy={copy}
            spanish={spanish}
            hasShippingMethod={Boolean(cart.shippingMethodId)}
            cart={cart}
            locale={locale}
            summary={summary}
          />
          <CheckoutErrorAlert
            copy={copy}
            error={error}
            errorAction={errorAction}
            busy={busy}
            onRetry={() => void retryPayment()}
          />
          <CheckoutUncertainAlert
            uncertain={uncertain}
            spanish={spanish}
            busy={busy}
            locale={locale}
            onCheckOrder={() => void checkOrder()}
          />
          {step === "details" ? (
            <CheckoutDetailsStep
              copy={copy}
              spanish={spanish}
              locale={locale}
              customer={customer}
              defaultAddressSelection={draft ? "" : (defaultAddress?.id ?? "")}
              address={address}
              fieldErrors={fieldErrors}
              busy={busy}
              onUpdateAddress={updateAddress}
              onReuseAddress={reuseAddress}
              onSubmit={submitAddress}
            />
          ) : null}
          {step === "shipping" ? (
            <CheckoutShippingStep
              copy={copy}
              spanish={spanish}
              locale={locale}
              options={options}
              selectedOption={selectedOption}
              busy={busy}
              headingRef={progressHeading}
              onSelectOption={setSelectedOption}
              onBack={() => goTo("details")}
              onSubmit={submitShipping}
            />
          ) : null}
          {step === "payment" ? (
            <CheckoutPaymentStep
              copy={copy}
              spanish={spanish}
              locale={locale}
              cart={cart}
              address={address}
              selectedShipping={selectedShipping}
              payment={payment}
              phase={phase}
              busy={busy}
              error={error}
              headingRef={progressHeading}
              onEditDetails={() => goTo("details")}
              onEditShipping={() => goTo("shipping")}
              onBackShipping={() => goTo("shipping")}
              onRetryPayment={() => void retryPayment()}
              onPlaceOrder={() => void placeOrder()}
              verifyOrder={verifyOrder}
              onBusy={setBusy}
            />
          ) : null}
        </div>
        <CheckoutSummaryAside copy={copy} spanish={spanish} cart={cart} summary={summary} />
      </div>
    </div>
  )
}
