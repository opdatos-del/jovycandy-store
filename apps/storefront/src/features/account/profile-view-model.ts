import type { Customer } from "@/lib/medusa/customer"

export type ProfileFields = {
  first_name: string
  last_name: string
  phone: string
}

export type ProfileFieldErrors = Partial<Record<keyof ProfileFields, string>>

export function initialProfileFields(customer: Customer): ProfileFields {
  return {
    first_name: customer.first_name ?? "",
    last_name: customer.last_name ?? "",
    phone: customer.phone ?? "",
  }
}

export function validateProfileFields(
  fields: ProfileFields,
  spanish: boolean,
): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {}
  const required = spanish ? "Este campo es obligatorio." : "This field is required."
  if (!fields.first_name.trim()) errors.first_name = required
  if (!fields.last_name.trim()) errors.last_name = required
  return errors
}

export function profileFullName(fields: ProfileFields) {
  return [fields.first_name, fields.last_name]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ")
}

export function errorMessageOr(reason: unknown, fallback: string) {
  return reason instanceof Error ? reason.message : fallback
}
