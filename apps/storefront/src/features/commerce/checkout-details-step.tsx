"use client"

import Link from "next/link"

import { Button, TextField } from "@/components/ui/primitives"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { Customer, CustomerAddress } from "@/lib/medusa/customer"

import type { AddressFields, FieldErrors } from "./checkout-page-model"

type Props = {
  copy: Dictionary["commerce"]
  spanish: boolean
  locale: Locale
  customer: Customer | null
  defaultAddressSelection: string
  address: AddressFields
  fieldErrors: FieldErrors
  busy: boolean
  onUpdateAddress: (field: keyof AddressFields, value: string) => void
  onReuseAddress: (saved?: CustomerAddress) => void
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
}

function ContactIntro({ copy, spanish, locale, hasCustomer }: {
  copy: Dictionary["commerce"]
  spanish: boolean
  locale: Locale
  hasCustomer: boolean
}) {
  return (
    <div>
      <h2 className="text-xl font-semibold tracking-tight text-jovy-ink">{copy.contactData}</h2>
      <p className="mt-1 text-sm text-jovy-ink-soft">
        {hasCustomer
          ? (spanish ? "Usaremos estos datos para avisarte del pedido." : "We will use these details to update you about the order.")
          : spanish
            ? "Compra como invitado. Si quieres guardar direcciones, "
            : "Check out as a guest. To save addresses, "}
        {!hasCustomer ? (
          <Link href={`/${locale}/cuenta`} className="font-semibold text-jovy-ink underline underline-offset-4">
            {spanish ? "inicia sesión" : "sign in"}
          </Link>
        ) : null}
        {!hasCustomer ? "." : null}
      </p>
    </div>
  )
}

function SavedAddressSelect({ customer, spanish, defaultValue, onReuseAddress }: {
  customer: Customer
  spanish: boolean
  defaultValue: string
  onReuseAddress: (saved?: CustomerAddress) => void
}) {
  if (!customer.addresses.some((entry) => entry.country_code === "mx")) return null
  return (
    <label className="grid gap-1.5 text-sm font-semibold text-jovy-ink">
      {spanish ? "Usar una dirección guardada" : "Use a saved address"}
      <select
        defaultValue={defaultValue}
        onChange={(event) => onReuseAddress(customer.addresses.find((entry) => entry.id === event.target.value))}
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
  )
}

export function CheckoutDetailsStep({
  copy,
  spanish,
  locale,
  customer,
  defaultAddressSelection,
  address,
  fieldErrors,
  busy,
  onUpdateAddress,
  onReuseAddress,
  onSubmit,
}: Props) {
  return (
    <form onSubmit={onSubmit} className="jovy-animate-in jovy-card grid grid-cols-1 gap-6 p-5 sm:p-7">
      <ContactIntro copy={copy} spanish={spanish} locale={locale} hasCustomer={Boolean(customer)} />

      {customer ? (
        <SavedAddressSelect
          customer={customer}
          spanish={spanish}
          defaultValue={defaultAddressSelection}
          onReuseAddress={onReuseAddress}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={copy.email} name="email" type="email" autoComplete="email" inputMode="email"
          value={address.email} error={fieldErrors.email} onChange={(event) => onUpdateAddress("email", event.target.value)} />
        <TextField label={copy.phone} name="phone" type="tel" autoComplete="tel" inputMode="tel" optional optionalLabel={spanish ? "Opcional" : "Optional"}
          value={address.phone} error={fieldErrors.phone} onChange={(event) => onUpdateAddress("phone", event.target.value)} />
        <TextField label={copy.firstName} name="first_name" autoComplete="given-name"
          value={address.first_name} error={fieldErrors.first_name} onChange={(event) => onUpdateAddress("first_name", event.target.value)} />
        <TextField label={copy.lastName} name="last_name" autoComplete="family-name"
          value={address.last_name} error={fieldErrors.last_name} onChange={(event) => onUpdateAddress("last_name", event.target.value)} />
      </div>

      <div className="grid gap-4 border-t border-jovy-ink-line pt-6">
        <h2 className="text-xl font-semibold tracking-tight text-jovy-ink">{copy.shippingAddress}</h2>
        <TextField label={copy.address1} name="address_1" autoComplete="address-line1"
          value={address.address_1} error={fieldErrors.address_1} onChange={(event) => onUpdateAddress("address_1", event.target.value)} />
        <TextField label={copy.address2} name="address_2" autoComplete="address-line2" optional optionalLabel={spanish ? "Opcional" : "Optional"}
          value={address.address_2} onChange={(event) => onUpdateAddress("address_2", event.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={copy.city} name="city" autoComplete="address-level2"
            value={address.city} error={fieldErrors.city} onChange={(event) => onUpdateAddress("city", event.target.value)} />
          <TextField label={copy.state} name="province" autoComplete="address-level1"
            value={address.province} error={fieldErrors.province} onChange={(event) => onUpdateAddress("province", event.target.value)} />
          <TextField label={copy.postalCode} name="postal_code" autoComplete="postal-code" inputMode="numeric" maxLength={5}
            value={address.postal_code} error={fieldErrors.postal_code} onChange={(event) => onUpdateAddress("postal_code", event.target.value)} />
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
  )
}
