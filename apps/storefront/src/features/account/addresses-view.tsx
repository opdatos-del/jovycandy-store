"use client"

import { useState, type FormEvent } from "react"

import { Alert } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerAddress } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"

import { useAccount } from "./account-context"
import {
  addressCopy,
  addressErrorText,
  EMPTY_ADDRESS_FIELDS,
  fieldsFromAddress,
  validateAddressFields,
  type AddressFieldErrors,
  type AddressFields,
} from "./addresses-model"
import {
  AddressesEmpty,
  AddressFormCard,
  AddressesHeader,
  AddressesList,
} from "./addresses-view-parts"

export function AccountAddressesView({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const copy = addressCopy(spanish)
  const { customer, busy: accountBusy, refreshCustomer } = useAccount()
  const [editing, setEditing] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [fields, setFields] = useState<AddressFields>(EMPTY_ADDRESS_FIELDS)
  const [errors, setErrors] = useState<AddressFieldErrors>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  function open(address?: CustomerAddress) {
    setEditing(address?.id ?? null)
    setFields(fieldsFromAddress(address))
    setErrors({})
    setError("")
    setMessage("")
    setConfirmingId(null)
    setFormOpen(true)
  }

  function update(field: keyof AddressFields, value: string) {
    setFields((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function validate() {
    const next = validateAddressFields(fields, spanish)
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function save(event: FormEvent<HTMLFormElement>) {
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
      setMessage(copy.saved)
      setFormOpen(false)
      setEditing(null)
      setFields(EMPTY_ADDRESS_FIELDS)
    } catch (reason) {
      setError(addressErrorText(reason, spanish, "save"))
    } finally {
      setBusy(false)
    }
  }

  async function makeDefault(id: string) {
    setBusy(true)
    setError("")
    setMessage("")
    try {
      await jsonRequest(`/api/account/addresses/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ is_default_shipping: true }),
      })
      await refreshCustomer()
      setMessage(copy.defaultUpdated)
    } catch (reason) {
      setError(addressErrorText(reason, spanish, "default"))
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    setBusy(true)
    setError("")
    setMessage("")
    try {
      await jsonRequest(`/api/account/addresses/${encodeURIComponent(id)}`, { method: "DELETE" })
      await refreshCustomer()
      setMessage(copy.deleted)
      setConfirmingId(null)
      if (editing === id) { setFormOpen(false); setEditing(null) }
    } catch (reason) {
      setError(addressErrorText(reason, spanish, "delete"))
    } finally {
      setBusy(false)
    }
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(null)
    setFields(EMPTY_ADDRESS_FIELDS)
  }

  return (
    <div className="grid gap-5">
      <AddressesHeader
        spanish={spanish}
        showAdd={!formOpen && customer.addresses.length > 0}
        onAdd={() => open()}
      />

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      {formOpen ? (
        <AddressFormCard
          spanish={spanish}
          editing={editing}
          fields={fields}
          errors={errors}
          busy={busy}
          accountBusy={accountBusy}
          onUpdate={update}
          onSubmit={save}
          onCancel={closeForm}
        />
      ) : null}

      {customer.addresses.length ? (
        <AddressesList
          addresses={customer.addresses}
          spanish={spanish}
          busy={busy}
          confirmingId={confirmingId}
          onEdit={open}
          onMakeDefault={(id) => void makeDefault(id)}
          onRequestDelete={setConfirmingId}
          onCancelDelete={() => setConfirmingId(null)}
          onConfirmDelete={(id) => void remove(id)}
        />
      ) : formOpen ? null : (
        <AddressesEmpty spanish={spanish} onAdd={() => open()} />
      )}
    </div>
  )
}
