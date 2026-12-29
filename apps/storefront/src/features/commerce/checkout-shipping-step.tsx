"use client"

import { Alert, Button } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { ShippingOption } from "@/lib/medusa/store"

type Props = {
  copy: Dictionary["commerce"]
  spanish: boolean
  locale: Locale
  options: ShippingOption[]
  selectedOption: string
  busy: boolean
  headingRef: React.RefObject<HTMLHeadingElement | null>
  onSelectOption: (optionId: string) => void
  onBack: () => void
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
}

export function CheckoutShippingStep({
  copy,
  spanish,
  locale,
  options,
  selectedOption,
  busy,
  headingRef,
  onSelectOption,
  onBack,
  onSubmit,
}: Props) {
  return (
    <form onSubmit={onSubmit} className="jovy-animate-in jovy-card grid grid-cols-1 gap-5 p-5 sm:p-7">
      <div>
        <h2 tabIndex={-1} ref={headingRef} className="text-xl font-semibold tracking-tight text-jovy-ink focus:outline-none">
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
                  onChange={() => onSelectOption(option.id)}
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
        <button type="button" onClick={onBack} className="text-sm font-medium text-jovy-ink underline underline-offset-4">
          {spanish ? "Editar dirección" : "Edit address"}
        </button>
        <Button type="submit" size="lg" disabled={busy || !selectedOption}>
          {busy ? copy.processing : copy.continueToPayment}
        </Button>
      </div>
    </form>
  )
}
