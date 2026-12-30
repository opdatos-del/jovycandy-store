import { formatMoney } from "@/lib/commerce/format"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

export type ListItem = CustomerList["items"][number]

const LIST_DETAIL_COPY = {
  es: {
    loading: "Cargando lista…",
    back: "Volver a mis listas",
    unavailableTitle: "Lista no disponible",
    unavailableDescription: "No encontramos esta lista en tu cuenta.",
    favorites: "Favoritos",
    privateList: "Lista privada",
    defaultName: "Mis favoritos",
    private: "Privada",
    productSingular: "producto",
    productPlural: "productos",
    rename: "Renombrar",
    deleteList: "Eliminar lista",
    newName: "Nuevo nombre",
    saving: "Guardando…",
    save: "Guardar",
    cancel: "Cancelar",
    deleteBody: "Solo se elimina esta lista. Los productos seguirán disponibles en el catálogo.",
    deleting: "Eliminando…",
    confirmDelete: "Sí, eliminar lista",
    emptyTitle: "Esta lista está vacía",
    emptyFavorites: "Abre un producto y toca el corazón para guardarlo aquí.",
    emptyCustom: "Abre un producto y usa «Guardar en lista» para agregarlo aquí.",
    explore: "Explorar catálogo",
    sale: "Oferta",
    priceUnavailable: "Precio no disponible",
    available: "Disponible",
    unavailable: "No disponible",
    addToCart: "Agregar al carrito",
    adding: "Agregando…",
    remove: "Quitar",
    variantUnavailable: "Esta presentación ya no está disponible.",
    removeFromList: "Quitar de la lista",
    nameRequired: "Escribe un nombre para la lista.",
    loadFailed: "No se pudo cargar la lista.",
    saveFailed: "No se pudo guardar el cambio.",
    addFailed: "No se pudo agregar al carrito.",
    deleteFailed: "No se pudo eliminar la lista.",
    addedTitle: "Agregado al carrito",
    addedDescription: "La lista conserva el producto.",
    removedTitle: "Quitado de la lista",
    renamedTitle: "Lista renombrada",
    deletedTitle: "Lista eliminada",
  },
  en: {
    loading: "Loading list…",
    back: "Back to my lists",
    unavailableTitle: "List unavailable",
    unavailableDescription: "We couldn't find this list in your account.",
    favorites: "Favorites",
    privateList: "Private list",
    defaultName: "My favorites",
    private: "Private",
    productSingular: "product",
    productPlural: "products",
    rename: "Rename",
    deleteList: "Delete list",
    newName: "New name",
    saving: "Saving…",
    save: "Save",
    cancel: "Cancel",
    deleteBody: "Only this list is deleted. Products remain available in the catalog.",
    deleting: "Deleting…",
    confirmDelete: "Yes, delete list",
    emptyTitle: "This list is empty",
    emptyFavorites: "Open a product and tap the heart to save it here.",
    emptyCustom: "Open a product and use “Save to list” to add it here.",
    explore: "Explore catalog",
    sale: "Sale",
    priceUnavailable: "Price unavailable",
    available: "Available",
    unavailable: "Unavailable",
    addToCart: "Add to cart",
    adding: "Adding…",
    remove: "Remove",
    variantUnavailable: "This variant is no longer available.",
    removeFromList: "Remove from list",
    nameRequired: "Enter a list name.",
    loadFailed: "We couldn't load the list.",
    saveFailed: "The change could not be saved.",
    addFailed: "Could not add to cart.",
    deleteFailed: "The list could not be deleted.",
    addedTitle: "Added to cart",
    addedDescription: "The list keeps the product.",
    removedTitle: "Removed from list",
    renamedTitle: "List renamed",
    deletedTitle: "List deleted",
  },
} as const

export type ListDetailCopy = { [Key in keyof typeof LIST_DETAIL_COPY.es]: string }

export function listDetailCopy(spanish: boolean): ListDetailCopy {
  return spanish ? LIST_DETAIL_COPY.es : LIST_DETAIL_COPY.en
}

const ERROR_FALLBACK_KEYS = {
  load: "loadFailed",
  save: "saveFailed",
  add: "addFailed",
  delete: "deleteFailed",
} as const

export type ListErrorKind = keyof typeof ERROR_FALLBACK_KEYS

export function listDetailErrorText(reason: unknown, spanish: boolean, kind: ListErrorKind): string {
  if (reason instanceof Error) return reason.message
  return listDetailCopy(spanish)[ERROR_FALLBACK_KEYS[kind]]
}

export function listDeleteHeading(title: string, spanish: boolean): string {
  return spanish ? `¿Eliminar «${title}»?` : `Delete “${title}”?`
}

export function listItemPresentation(item: ListItem, locale: Locale, spanish: boolean) {
  const copy = listDetailCopy(spanish)
  const variant = item.variant
  const price = variant?.price ?? null
  const originalPrice = variant?.originalPrice ?? null
  const onSale = originalPrice != null && price != null && originalPrice > price
  const currency = variant?.currencyCode ?? "mxn"
  const priceLabel = price != null ? formatMoney(price, currency, locale) : copy.priceUnavailable
  const originalPriceLabel = onSale && originalPrice != null
    ? formatMoney(originalPrice, currency, locale)
    : null
  return { onSale, priceLabel, originalPriceLabel }
}
