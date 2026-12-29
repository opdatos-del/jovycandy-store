"use client"

import type { FormEvent } from "react"

import { MapPinIcon } from "@/components/icons"
import { CheckIcon, PencilIcon, TrashIcon } from "@/components/icons-animated"
import { Button, Card, EmptyState, StatusBadge, TextField, buttonClass } from "@/components/ui/primitives"
import type { CustomerAddress } from "@/lib/medusa/customer"

import { AccountSectionHeading } from "./account-visuals"
import {
  addressCopy,
  type AddressFieldErrors,
  type AddressFields,
} from "./addresses-model"

export function AddressesHeader({
  spanish,
  showAdd,
  onAdd,
}: {
  spanish: boolean
  showAdd: boolean
  onAdd: () => void
}) {
  const copy = addressCopy(spanish)
  return (
    <div className="account-page-head flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="account-heading">{copy.title}</h2>
        <p className="account-lead">
          {copy.lead}
        </p>
      </div>
      {showAdd ? (
        <Button size="sm" className="min-h-11" onClick={onAdd}>
          {copy.add}
        </Button>
      ) : null}
    </div>
  )
}

export function AddressFormCard({
  spanish,
  editing,
  fields,
  errors,
  busy,
  accountBusy,
  onUpdate,
  onSubmit,
  onCancel,
}: {
  spanish: boolean
  editing: string | null
  fields: AddressFields
  errors: AddressFieldErrors
  busy: boolean
  accountBusy: boolean
  onUpdate: (field: keyof AddressFields, value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}) {
  const copy = addressCopy(spanish)
  return (
    <Card>
      <AccountSectionHeading
        icon={<MapPinIcon className="h-5 w-5" />}
        title={editing ? copy.editTitle : copy.newTitle}
        description={copy.formDescription}
      />
      <form onSubmit={onSubmit} className="mt-4 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={copy.firstName} name="first_name" autoComplete="given-name" value={fields.first_name} error={errors.first_name} onChange={(event) => onUpdate("first_name", event.target.value)} />
          <TextField label={copy.lastName} name="last_name" autoComplete="family-name" value={fields.last_name} error={errors.last_name} onChange={(event) => onUpdate("last_name", event.target.value)} />
        </div>
        <TextField label={copy.street} name="address_1" autoComplete="address-line1" value={fields.address_1} error={errors.address_1} onChange={(event) => onUpdate("address_1", event.target.value)} />
        <TextField label={copy.streetExtra} name="address_2" autoComplete="address-line2" optional optionalLabel={copy.optional} value={fields.address_2} onChange={(event) => onUpdate("address_2", event.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={copy.city} name="city" autoComplete="address-level2" value={fields.city} error={errors.city} onChange={(event) => onUpdate("city", event.target.value)} />
          <TextField label={copy.state} name="province" autoComplete="address-level1" value={fields.province} error={errors.province} onChange={(event) => onUpdate("province", event.target.value)} />
          <TextField label={copy.postalCode} name="postal_code" autoComplete="postal-code" inputMode="numeric" maxLength={5} value={fields.postal_code} error={errors.postal_code} onChange={(event) => onUpdate("postal_code", event.target.value)} />
          <TextField label={copy.phone} name="phone" type="tel" autoComplete="tel" optional optionalLabel={copy.optional} value={fields.phone} onChange={(event) => onUpdate("phone", event.target.value)} />
        </div>
        <p className="text-xs text-jovy-ink-soft">{copy.countryNote}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy || accountBusy}>{busy ? copy.saving : copy.save}</Button>
          <Button variant="ghost" onClick={onCancel}>{copy.cancel}</Button>
        </div>
      </form>
    </Card>
  )
}

function AddressCard({
  address,
  spanish,
  busy,
  confirming,
  onEdit,
  onMakeDefault,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  address: CustomerAddress
  spanish: boolean
  busy: boolean
  confirming: boolean
  onEdit: () => void
  onMakeDefault: () => void
  onRequestDelete: () => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
}) {
  const copy = addressCopy(spanish)
  const headingId = `delete-address-${address.id}`
  return (
    <Card className="grid h-full content-start gap-3">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-jovy-teal-soft text-jovy-teal-deep">
          <MapPinIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-jovy-ink">{address.first_name} {address.last_name}</p>
          {address.is_default_shipping ? (
            <span className="mt-1 inline-flex">
              <StatusBadge tone="success">
                <CheckIcon className="mr-1 h-3 w-3" />
                {copy.defaultBadge}
              </StatusBadge>
            </span>
          ) : null}
        </div>
      </div>
      <address className="grid gap-0.5 pl-0 text-sm not-italic leading-6 text-jovy-ink-soft">
        <span>{address.address_1}{address.address_2 ? `, ${address.address_2}` : ""}</span>
        <span>{address.city}, {address.province} {address.postal_code}</span>
        <span>{address.country_code?.toUpperCase() ?? "MX"}</span>
        {address.phone ? <span>{address.phone}</span> : null}
      </address>

      {confirming ? (
        <div
          id={`${headingId}-panel`}
          role="alertdialog"
          aria-labelledby={headingId}
          className="account-confirm"
        >
          <p id={headingId} className="text-sm font-semibold text-jovy-danger">
            {copy.deleteConfirm}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className={buttonClass("danger", "sm")}
              disabled={busy}
              onClick={onConfirmDelete}
            >
              {busy ? copy.deleting : copy.confirmDelete}
            </button>
            <button
              type="button"
              autoFocus
              className={buttonClass("secondary", "sm")}
              disabled={busy}
              onClick={onCancelDelete}
            >
              {copy.cancel}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-jovy-ink-line pt-3">
          <Button variant="secondary" size="sm" onClick={onEdit}>
            <PencilIcon className="h-3.5 w-3.5" />
            {copy.edit}
          </Button>
          {!address.is_default_shipping ? (
            <Button variant="ghost" size="sm" disabled={busy} onClick={onMakeDefault}>
              {copy.makeDefault}
            </Button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            className="account-danger-link disabled:opacity-50"
            onClick={onRequestDelete}
          >
            <TrashIcon className="h-3.5 w-3.5" />
            {copy.remove}
          </button>
        </div>
      )}
    </Card>
  )
}

export function AddressesList({
  addresses,
  spanish,
  busy,
  confirmingId,
  onEdit,
  onMakeDefault,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  addresses: CustomerAddress[]
  spanish: boolean
  busy: boolean
  confirmingId: string | null
  onEdit: (address: CustomerAddress) => void
  onMakeDefault: (id: string) => void
  onRequestDelete: (id: string) => void
  onCancelDelete: () => void
  onConfirmDelete: (id: string) => void
}) {
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {addresses.map((address) => (
        <li key={address.id} className="min-w-0">
          <AddressCard
            address={address}
            spanish={spanish}
            busy={busy}
            confirming={confirmingId === address.id}
            onEdit={() => onEdit(address)}
            onMakeDefault={() => onMakeDefault(address.id)}
            onRequestDelete={() => onRequestDelete(address.id)}
            onCancelDelete={onCancelDelete}
            onConfirmDelete={() => onConfirmDelete(address.id)}
          />
        </li>
      ))}
    </ul>
  )
}

export function AddressesEmpty({
  spanish,
  onAdd,
}: {
  spanish: boolean
  onAdd: () => void
}) {
  const copy = addressCopy(spanish)
  return (
    <EmptyState
      icon={<MapPinIcon className="h-6 w-6" />}
      title={copy.emptyTitle}
      description={copy.emptyDescription}
      action={<Button size="sm" onClick={onAdd}>{copy.add}</Button>}
    />
  )
}
