import type { Dictionary } from "@/lib/i18n"
import type { Customer, CustomerAddress } from "@/lib/medusa/customer"
import type { CheckoutDraft } from "@/lib/medusa/store"

export type Step = "details" | "shipping" | "payment"

export type AddressFields = {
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

export type FieldErrors = Partial<Record<keyof AddressFields, string>>

export type PostError = Error & {
  status?: number
  uncertain?: boolean
  supportCode?: string
  retryable?: boolean
}

export const EMPTY_ADDRESS: AddressFields = {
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

export const STEP_ORDER: Step[] = ["details", "shipping", "payment"]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const POSTAL_PATTERN = /^\d{5}$/

type AddressSeed = Partial<Record<keyof AddressFields, string | null>>

function addressSeed(value: unknown): AddressSeed {
  return value && typeof value === "object" ? value as AddressSeed : {}
}

function firstDefined(...values: Array<string | null | undefined>): string {
  return values.find((value) => value !== null && value !== undefined) ?? ""
}

function firstNonEmpty(...values: Array<string | null | undefined>): string {
  return values.find((value) => Boolean(value)) ?? ""
}

export function initialAddress(
  draft: CheckoutDraft | null | undefined,
  customer: Customer | null,
  defaultAddress: CustomerAddress | undefined,
): AddressFields {
  const draftSeed = addressSeed(draft)
  const customerSeed = addressSeed(customer)
  const defaultSeed = addressSeed(defaultAddress)
  return {
    ...EMPTY_ADDRESS,
    email: firstDefined(draftSeed.email, customerSeed.email),
    first_name: firstDefined(draftSeed.first_name, defaultSeed.first_name, customerSeed.first_name),
    last_name: firstDefined(draftSeed.last_name, defaultSeed.last_name, customerSeed.last_name),
    phone: draftSeed.phone ?? firstNonEmpty(defaultSeed.phone, customerSeed.phone),
    address_1: firstDefined(draftSeed.address_1, defaultSeed.address_1),
    address_2: draft ? firstDefined(draftSeed.address_2) : firstDefined(defaultSeed.address_2),
    city: firstDefined(draftSeed.city, defaultSeed.city),
    province: firstDefined(draftSeed.province, defaultSeed.province),
    postal_code: firstDefined(draftSeed.postal_code, defaultSeed.postal_code),
  }
}

export function applySavedAddress(current: AddressFields, saved: CustomerAddress): AddressFields {
  return {
    ...current,
    first_name: saved.first_name ?? current.first_name,
    last_name: saved.last_name ?? current.last_name,
    phone: saved.phone ?? current.phone,
    address_1: saved.address_1 ?? "",
    address_2: saved.address_2 ?? "",
    city: saved.city ?? "",
    province: saved.province ?? "",
    postal_code: saved.postal_code ?? "",
  }
}

export function validateCheckoutAddress(
  address: AddressFields,
  copy: Dictionary["commerce"],
): FieldErrors {
  const errors: FieldErrors = {}
  if (!EMAIL_PATTERN.test(address.email)) errors.email = copy.invalidEmail
  if (!address.first_name.trim()) errors.first_name = copy.required
  if (!address.last_name.trim()) errors.last_name = copy.required
  if (!address.address_1.trim()) errors.address_1 = copy.required
  if (!address.city.trim()) errors.city = copy.required
  if (!address.province.trim()) errors.province = copy.required
  if (!POSTAL_PATTERN.test(address.postal_code)) errors.postal_code = copy.invalidPostal
  return errors
}

export function checkoutStepLabels(spanish: boolean): Record<Step, { full: string; short: string }> {
  return {
    details: { full: spanish ? "Datos y dirección" : "Details and address", short: spanish ? "Datos" : "Details" },
    shipping: { full: spanish ? "Envío" : "Shipping", short: spanish ? "Envío" : "Shipping" },
    payment: { full: spanish ? "Pago y revisión" : "Payment and review", short: spanish ? "Pago" : "Payment" },
  }
}

export function describeCheckoutError(reason: unknown, fallback: string, spanish: boolean) {
  const message = reason instanceof Error ? reason.message : fallback
  const supportCode = (reason as PostError | null)?.supportCode
  return supportCode
    ? `${message} (${spanish ? "Código de soporte" : "Support code"}: ${supportCode})`
    : message
}

export function canRetryPayment(reason: unknown) {
  return (reason as PostError | null)?.retryable !== false
}

export function isUnknownCheckoutOutcome(reason: unknown) {
  const failure = reason as PostError | null | undefined
  return Boolean(failure?.uncertain) ||
    typeof failure?.status !== "number" ||
    failure.status >= 500
}

export async function postJson<T extends { message?: string }>(path: string, body: unknown): Promise<T> {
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
