"use client"

import { useState } from "react"

import { MapPinIcon } from "@/components/icons"
import { Button, Card, EmptyState, SectionTitle, StatusBadge, TextField } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerAddress } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"

import { useAccount } from "./account-context"

type Fields = {
  first_name: string
  last_name: string
  address_1: string
  address_2: string
  city: string
  province: string
  postal_code: string
  phone: string
}

const EMPTY: Fields = {
  first_name: "", last_name: "", address_1: "", address_2: "",
  city: "", province: "", postal_code: "", phone: "",
}

function fromAddress(address?: CustomerAddress): Fields {
  return address ? {
    first_name: address.first_name ?? "",
    last_name: address.last_name ?? "",
    address_1: address.address_1 ?? "",
    address_2: address.address_2 ?? "",
    city: address.city ?? "",
    province: address.province ?? "",
    postal_code: address.postal_code ?? "",
    phone: address.phone ?? "",
  } : EMPTY
}

export function AccountAddressesView({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const { customer, busy: accountBusy, refreshCustomer } = useAccount()
  const [editing, setEditing] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  function open(address?: CustomerAddress) {
    setEditing(address?.id ?? null)
    setFields(fromAddress(address))
    setErrors({})
    setError("")
    setMessage("")
    setFormOpen(true)
  }

  function update(field: keyof Fields, value: string) {
    setFields((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function validate() {
    const next: Partial<Record<keyof Fields, string>> = {}
    const required = spanish ? "Este campo es obligatorio." : "This field is required."
    if (!fields.first_name.trim()) next.first_name = required
    if (!fields.last_name.trim()) next.last_name = required
    if (!fields.address_1.trim()) next.address_1 = required
    if (!fields.city.trim()) next.city = required
    if (!fields.province.trim()) next.province = required
    if (!/^\d{5}$/.test(fields.postal_code)) next.postal_code = spanish ? "Escribe 5 dígitos." : "Enter 5 digits."
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!validate()) return
    setBusy(true)
    setError("")
    setMessage("")
    try {
      const result = await jsonRequest<{ address?: { id?: string } }>(
        editing ? `/api/account/addresses/${encodeURIComponent(editing)}` : "/api/account/addresses",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(fields),
        },
      )
      // La primera dirección se vuelve predeterminada sin obligar al comprador
      // a un segundo paso; sigue siendo modificable con «Usar por defecto».
      if (!editing && !customer.addresses.length && result.address?.id) {
        await jsonRequest(`/api/account/addresses/${encodeURIComponent(result.address.id)}`, {
          method: "PATCH",
          body: JSON.stringify({ is_default_shipping: true }),
        })
      }
      await refreshCustomer()
      setMessage(spanish ? "Dirección guardada." : "Address saved.")
      setFormOpen(false)
      setEditing(null)
      setFields(EMPTY)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo guardar la dirección." : "The address could not be saved."))
    } finally {
      setBusy(false)
    }
  }

  async function makeDefault(id: string) {
    setBusy(true)
    setError("")
    try {
      await jsonRequest(`/api/account/addresses/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ is_default_shipping: true }),
      })
      await refreshCustomer()
      setMessage(spanish ? "Dirección predeterminada actualizada." : "Default address updated.")
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo cambiar la dirección predeterminada." : "The default address could not be changed."))
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    if (!window.confirm(spanish ? "¿Eliminar esta dirección?" : "Delete this address?")) return
    setBusy(true)
    setError("")
    try {
      await jsonRequest(`/api/account/addresses/${encodeURIComponent(id)}`, { method: "DELETE" })
      await refreshCustomer()
      setMessage(spanish ? "Dirección eliminada." : "Address deleted.")
      if (editing === id) { setFormOpen(false); setEditing(null) }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo eliminar la dirección." : "The address could not be deleted."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-jovy-ink">{spanish ? "Mis direcciones" : "My addresses"}</h2>
          <p className="mt-1 text-sm leading-6 text-jovy-ink-soft">
            {spanish ? "Guarda las direcciones donde quieres recibir tus pedidos. La predeterminada se elige al pagar." : "Save the addresses where you want to receive orders. The default is preselected at checkout."}
          </p>
        </div>
        {!formOpen ? <Button size="sm" onClick={() => open()}>{spanish ? "Agregar dirección" : "Add address"}</Button> : null}
      </div>

      {message ? <p role="status" className="rounded-xl border border-jovy-teal/40 bg-jovy-teal-soft px-4 py-3 text-sm text-jovy-teal-deep">{message}</p> : null}
      {error ? <p role="alert" className="rounded-xl border border-jovy-danger/30 bg-jovy-danger-soft px-4 py-3 text-sm text-jovy-danger">{error}</p> : null}

      {formOpen ? (
        <Card>
          <SectionTitle>{editing ? (spanish ? "Editar dirección" : "Edit address") : (spanish ? "Nueva dirección" : "New address")}</SectionTitle>
          <form onSubmit={save} className="mt-4 grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={spanish ? "Nombre" : "First name"} name="first_name" autoComplete="given-name" value={fields.first_name} error={errors.first_name} onChange={(event) => update("first_name", event.target.value)} />
              <TextField label={spanish ? "Apellidos" : "Last name"} name="last_name" autoComplete="family-name" value={fields.last_name} error={errors.last_name} onChange={(event) => update("last_name", event.target.value)} />
            </div>
            <TextField label={spanish ? "Calle y número" : "Street and number"} name="address_1" autoComplete="address-line1" value={fields.address_1} error={errors.address_1} onChange={(event) => update("address_1", event.target.value)} />
            <TextField label={spanish ? "Interior, departamento o referencia" : "Apartment, suite or reference"} name="address_2" autoComplete="address-line2" optional optionalLabel={spanish ? "Opcional" : "Optional"} value={fields.address_2} onChange={(event) => update("address_2", event.target.value)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={spanish ? "Ciudad" : "City"} name="city" autoComplete="address-level2" value={fields.city} error={errors.city} onChange={(event) => update("city", event.target.value)} />
              <TextField label={spanish ? "Estado" : "State"} name="province" autoComplete="address-level1" value={fields.province} error={errors.province} onChange={(event) => update("province", event.target.value)} />
              <TextField label={spanish ? "Código postal" : "Postal code"} name="postal_code" autoComplete="postal-code" inputMode="numeric" maxLength={5} value={fields.postal_code} error={errors.postal_code} onChange={(event) => update("postal_code", event.target.value)} />
              <TextField label={spanish ? "Teléfono" : "Phone"} name="phone" type="tel" autoComplete="tel" optional optionalLabel={spanish ? "Opcional" : "Optional"} value={fields.phone} onChange={(event) => update("phone", event.target.value)} />
            </div>
            <p className="text-xs text-jovy-ink-soft">{spanish ? "País: México. Por ahora solo enviamos dentro de México." : "Country: Mexico. We currently ship within Mexico only."}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || accountBusy}>{busy ? (spanish ? "Guardando…" : "Saving…") : (spanish ? "Guardar dirección" : "Save address")}</Button>
              <Button variant="ghost" onClick={() => { setFormOpen(false); setEditing(null); setFields(EMPTY) }}>{spanish ? "Cancelar" : "Cancel"}</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {customer.addresses.length ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {customer.addresses.map((address) => (
            <li key={address.id}>
              <Card className="grid h-full content-start gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-jovy-ink">{address.first_name} {address.last_name}</p>
                    {address.is_default_shipping ? <StatusBadge tone="success">{spanish ? "Predeterminada" : "Default"}</StatusBadge> : null}
                  </div>
                  <span aria-hidden="true" className="text-jovy-ink-soft"><MapPinIcon className="h-5 w-5" /></span>
                </div>
                <address className="grid gap-0.5 text-sm not-italic leading-6 text-jovy-ink-soft">
                  <span>{address.address_1}{address.address_2 ? `, ${address.address_2}` : ""}</span>
                  <span>{address.city}, {address.province} {address.postal_code}</span>
                  <span>{address.country_code?.toUpperCase() ?? "MX"}</span>
                  {address.phone ? <span>{address.phone}</span> : null}
                </address>
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-jovy-ink-line pt-3">
                  <button type="button" className="text-sm font-semibold text-jovy-ink underline underline-offset-4" onClick={() => open(address)}>{spanish ? "Editar" : "Edit"}</button>
                  {!address.is_default_shipping ? (
                    <button type="button" disabled={busy} className="text-sm font-semibold text-jovy-ink underline underline-offset-4 disabled:opacity-50" onClick={() => void makeDefault(address.id)}>
                      {spanish ? "Usar por defecto" : "Set as default"}
                    </button>
                  ) : null}
                  <button type="button" disabled={busy} className="text-sm font-medium text-jovy-danger underline underline-offset-4 disabled:opacity-50" onClick={() => void remove(address.id)}>
                    {spanish ? "Eliminar" : "Delete"}
                  </button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : !formOpen ? (
        <EmptyState
          title={spanish ? "No tienes direcciones guardadas" : "No saved addresses"}
          description={spanish ? "Agrega una dirección para agilizar tu próximo checkout." : "Add an address to speed up your next checkout."}
          action={<Button size="sm" onClick={() => open()}>{spanish ? "Agregar dirección" : "Add address"}</Button>}
        />
      ) : null}
    </div>
  )
}
