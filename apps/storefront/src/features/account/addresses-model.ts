import type { CustomerAddress } from "@/lib/medusa/customer"

export type AddressFields = {
  first_name: string
  last_name: string
  address_1: string
  address_2: string
  city: string
  province: string
  postal_code: string
  phone: string
}

export type AddressFieldErrors = Partial<Record<keyof AddressFields, string>>

export const EMPTY_ADDRESS_FIELDS: AddressFields = {
  first_name: "", last_name: "", address_1: "", address_2: "",
  city: "", province: "", postal_code: "", phone: "",
}

const ADDRESS_COPY = {
  es: {
    title: "Mis direcciones",
    lead: "Guarda las direcciones donde quieres recibir tus pedidos. La predeterminada se elige al pagar.",
    add: "Agregar dirección",
    editTitle: "Editar dirección",
    newTitle: "Nueva dirección",
    formDescription: "La usaremos para calcular el envío en tu próximo pedido.",
    firstName: "Nombre",
    lastName: "Apellidos",
    street: "Calle y número",
    streetExtra: "Interior, departamento o referencia",
    city: "Ciudad",
    state: "Estado",
    postalCode: "Código postal",
    phone: "Teléfono",
    optional: "Opcional",
    countryNote: "País: México. Por ahora solo enviamos dentro de México.",
    saving: "Guardando…",
    save: "Guardar dirección",
    cancel: "Cancelar",
    saved: "Dirección guardada.",
    saveFailed: "No se pudo guardar la dirección.",
    defaultUpdated: "Dirección predeterminada actualizada.",
    defaultFailed: "No se pudo cambiar la dirección predeterminada.",
    deleted: "Dirección eliminada.",
    deleteFailed: "No se pudo eliminar la dirección.",
    deleteConfirm: "¿Eliminar esta dirección?",
    deleting: "Eliminando…",
    confirmDelete: "Sí, eliminar",
    defaultBadge: "Predeterminada",
    edit: "Editar",
    makeDefault: "Usar por defecto",
    remove: "Eliminar",
    emptyTitle: "No tienes direcciones guardadas",
    emptyDescription: "Agrega una dirección para agilizar tu próximo checkout.",
    required: "Este campo es obligatorio.",
    postalInvalid: "Escribe 5 dígitos.",
  },
  en: {
    title: "My addresses",
    lead: "Save the addresses where you want to receive orders. The default is preselected at checkout.",
    add: "Add address",
    editTitle: "Edit address",
    newTitle: "New address",
    formDescription: "We'll use it to calculate shipping on your next order.",
    firstName: "First name",
    lastName: "Last name",
    street: "Street and number",
    streetExtra: "Apartment, suite or reference",
    city: "City",
    state: "State",
    postalCode: "Postal code",
    phone: "Phone",
    optional: "Optional",
    countryNote: "Country: Mexico. We currently ship within Mexico only.",
    saving: "Saving…",
    save: "Save address",
    cancel: "Cancel",
    saved: "Address saved.",
    saveFailed: "The address could not be saved.",
    defaultUpdated: "Default address updated.",
    defaultFailed: "The default address could not be changed.",
    deleted: "Address deleted.",
    deleteFailed: "The address could not be deleted.",
    deleteConfirm: "Delete this address?",
    deleting: "Deleting…",
    confirmDelete: "Yes, delete",
    defaultBadge: "Default",
    edit: "Edit",
    makeDefault: "Set as default",
    remove: "Delete",
    emptyTitle: "No saved addresses",
    emptyDescription: "Add an address to speed up your next checkout.",
    required: "This field is required.",
    postalInvalid: "Enter 5 digits.",
  },
} as const

export type AddressCopy = { [Key in keyof typeof ADDRESS_COPY.es]: string }

export function addressCopy(spanish: boolean): AddressCopy {
  return spanish ? ADDRESS_COPY.es : ADDRESS_COPY.en
}

export function fieldsFromAddress(address?: CustomerAddress): AddressFields {
  return address ? {
    first_name: address.first_name ?? "",
    last_name: address.last_name ?? "",
    address_1: address.address_1 ?? "",
    address_2: address.address_2 ?? "",
    city: address.city ?? "",
    province: address.province ?? "",
    postal_code: address.postal_code ?? "",
    phone: address.phone ?? "",
  } : EMPTY_ADDRESS_FIELDS
}

export function validateAddressFields(fields: AddressFields, spanish: boolean): AddressFieldErrors {
  const copy = addressCopy(spanish)
  const next: AddressFieldErrors = {}
  if (!fields.first_name.trim()) next.first_name = copy.required
  if (!fields.last_name.trim()) next.last_name = copy.required
  if (!fields.address_1.trim()) next.address_1 = copy.required
  if (!fields.city.trim()) next.city = copy.required
  if (!fields.province.trim()) next.province = copy.required
  if (!/^\d{5}$/.test(fields.postal_code)) next.postal_code = copy.postalInvalid
  return next
}

const ERROR_FALLBACK_KEYS = {
  save: "saveFailed",
  default: "defaultFailed",
  delete: "deleteFailed",
} as const

export type AddressErrorKind = keyof typeof ERROR_FALLBACK_KEYS

export function addressErrorText(reason: unknown, spanish: boolean, kind: AddressErrorKind): string {
  if (reason instanceof Error) return reason.message
  return addressCopy(spanish)[ERROR_FALLBACK_KEYS[kind]]
}
