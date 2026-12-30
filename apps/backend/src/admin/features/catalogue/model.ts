import { effectiveInteractionLocked, type CatalogueCategory, type CatalogueDraft } from "./types"

export function catalogueNextActive(draft: CatalogueDraft) {
  return draft.coming_soon ? false : draft.active
}

export function catalogueStatusChanged(category: CatalogueCategory, draft: CatalogueDraft) {
  return category.active !== catalogueNextActive(draft) || category.coming_soon !== draft.coming_soon
}

export function catalogueStatusPrompt(comingSoon: boolean, nextActive: boolean) {
  if (comingSoon) {
    return "La categoría quedará como Próximamente, inactiva y sin interacción en Store."
  }
  return nextActive
    ? "La categoría volverá a estar activa y con interacción libre en Store."
    : "La categoría quedará inactiva y no se publicará en Store."
}

export function catalogueSaveValidation(draft: CatalogueDraft): string | null {
  const name = draft.name.trim()
  if (name.length < 2) return "El nombre debe tener al menos 2 caracteres."
  const imageUrl = draft.image_url.trim()
  if (imageUrl && !imageUrl.startsWith("https://")) {
    return "La URL de imagen externa debe usar HTTPS."
  }
  return null
}

export function catalogueUpdatePayload(draft: CatalogueDraft) {
  const nextActive = catalogueNextActive(draft)
  const imageUrl = draft.image_url.trim()
  return {
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    active: nextActive,
    coming_soon: draft.coming_soon,
    interaction_locked: effectiveInteractionLocked(draft),
    medusa_category_id: draft.medusa_category_id || null,
    image_file_id: draft.image_file_id,
    image_url: imageUrl || null,
  }
}
