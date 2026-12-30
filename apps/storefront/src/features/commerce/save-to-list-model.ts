import type { CustomerList } from "@/lib/medusa/customer"

export type ListsSummary = { lists: CustomerList[] }

export async function requestLists(signal?: AbortSignal): Promise<"guest" | CustomerList[]> {
  const response = await fetch("/api/account/lists?summary=1", { cache: "no-store", signal })
  if (response.status === 401) return "guest"
  if (!response.ok) throw new Error("request-failed")
  const payload = (await response.json()) as ListsSummary
  return payload.lists ?? []
}

const SAVE_TO_LIST_COPY = {
  es: {
    groupLabel: "Guardar producto",
    removeFavorites: "Quitar de favoritos",
    saveFavorites: "Guardar en favoritos",
    saveToList: "Guardar en lista",
    loadFailed: "No se pudieron cargar tus listas.",
    removedFavorites: "Quitado de favoritos.",
    savedFavorites: "Guardado en favoritos.",
    savedFavoritesHint: "Puedes verlo en Mis favoritos.",
    favoriteFailed: "No se pudo actualizar favoritos.",
    listFailed: "No se pudo actualizar la lista.",
    createFailed: "No se pudo crear la lista.",
    nameRequired: "Escribe un nombre para la lista.",
    listCreated: "Lista creada",
    defaultListName: "Mis favoritos",
    saved: "Guardado",
    add: "Agregar",
    product: "producto",
    products: "productos",
    guestTitle: "Guarda tus antojos favoritos",
    guestDescription: "Inicia sesión para guardar esta presentación en favoritos o en tus listas privadas.",
    signIn: "Inicia sesión",
    loadingLists: "Cargando tus listas…",
    retry: "Reintentar",
    yourLists: "Tus listas",
    closePicker: "Cerrar selector de listas",
    emptyCustom: "Aún no tienes listas propias. Crea una para separar antojos por ocasión.",
    newListLabel: "Nombre de la nueva lista",
    newListPlaceholder: "Cumpleaños, oficina, regalos…",
    creating: "Creando…",
    createAndSave: "Crear y guardar",
    cancel: "Cancelar",
    createNewList: "Crear nueva lista",
    viewLists: "Ver mis listas",
    privacyNote: "Solo tú puedes ver tus listas.",
  },
  en: {
    groupLabel: "Save product",
    removeFavorites: "Remove from favorites",
    saveFavorites: "Save to favorites",
    saveToList: "Save to list",
    loadFailed: "We couldn't load your lists.",
    removedFavorites: "Removed from favorites.",
    savedFavorites: "Saved to favorites.",
    savedFavoritesHint: "You can find it in My favorites.",
    favoriteFailed: "Favorites could not be updated.",
    listFailed: "The list could not be updated.",
    createFailed: "The list could not be created.",
    nameRequired: "Enter a name for the list.",
    listCreated: "List created",
    defaultListName: "My favorites",
    saved: "Saved",
    add: "Add",
    product: "product",
    products: "products",
    guestTitle: "Save your favorite treats",
    guestDescription: "Sign in to save this variant to favorites or your private lists.",
    signIn: "Sign in",
    loadingLists: "Loading your lists…",
    retry: "Try again",
    yourLists: "Your lists",
    closePicker: "Close list picker",
    emptyCustom: "You don't have custom lists yet. Create one to organize treats by occasion.",
    newListLabel: "New list name",
    newListPlaceholder: "Birthday, office, gifts…",
    creating: "Creating…",
    createAndSave: "Create and save",
    cancel: "Cancel",
    createNewList: "Create new list",
    viewLists: "View my lists",
    privacyNote: "Only you can see your lists.",
  },
} as const

export type SaveToListCopy = { [Key in keyof typeof SAVE_TO_LIST_COPY.es]: string }

export function saveToListCopy(spanish: boolean): SaveToListCopy {
  return spanish ? SAVE_TO_LIST_COPY.es : SAVE_TO_LIST_COPY.en
}

const ERROR_FALLBACK_KEYS = {
  lists: "loadFailed",
  favorite: "favoriteFailed",
  list: "listFailed",
  create: "createFailed",
} as const

export type SaveListErrorKind = keyof typeof ERROR_FALLBACK_KEYS

export function saveListErrorText(reason: unknown, spanish: boolean, kind: SaveListErrorKind): string {
  if (reason instanceof Error) return reason.message
  return saveToListCopy(spanish)[ERROR_FALLBACK_KEYS[kind]]
}

export function saveListState(lists: CustomerList[] | null, variantId: string) {
  const favorites = lists?.find((list) => list.id === "favorites") ?? null
  const favoriteItem = favorites?.items.find((item) => item.variant?.id === variantId) ?? null
  const inFavorites = Boolean(favoriteItem)
  const customLists = lists?.filter((list) => list.id !== "favorites") ?? []
  const savedToCustomList = customLists.some((list) =>
    list.items.some((item) => item.variant?.id === variantId),
  )
  return { favorites, favoriteItem, inFavorites, customLists, savedToCustomList }
}

export function itemInList(list: CustomerList, variantId: string) {
  return list.items.find((item) => item.variant?.id === variantId) ?? null
}

export function listDisplayName(list: CustomerList, copy: SaveToListCopy): string {
  return list.name ?? copy.defaultListName
}

export function removedListMessage(listName: string, spanish: boolean): string {
  return spanish ? `Quitado de «${listName}».` : `Removed from “${listName}”.`
}

export function savedListMessage(listName: string, spanish: boolean): string {
  return spanish ? `Guardado en «${listName}».` : `Saved to “${listName}”.`
}
