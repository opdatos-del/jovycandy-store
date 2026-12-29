import { getProductPresentations, summarizePresentations } from "@/lib/commerce/product-presentations"
import type { Dictionary } from "@/lib/i18n"

import type { CatalogProduct } from "./product-card"

export function productWatermark(title: string) {
  return title.match(/\d+/)?.[0] ?? "J"
}

function galleryImagesFor(product: CatalogProduct) {
  if (product.commerce?.images?.length) return product.commerce.images
  return product.thumbnail ? [product.thumbnail] : []
}

function flavorFor(
  weight: string | null,
  product: CatalogProduct,
  categoryLabel: string | null,
) {
  if (weight !== null) return weight
  if (product.certifications.length) return product.certifications.join(" · ")
  return categoryLabel
}

function recipeNotesFor(
  product: CatalogProduct,
  dictionary: Dictionary,
  presentationList: string,
) {
  const notes = [
    dictionary.catalog.recipeNoteMadeBy,
    presentationList
      ? dictionary.catalog.recipeNotePresentations.replace("{{list}}", presentationList)
      : null,
    product.certifications.length
      ? dictionary.catalog.recipeNoteCertifications.replace(
        "{{list}}",
        product.certifications.join(" · "),
      )
      : null,
  ]
  return notes.filter((note): note is string => Boolean(note))
}

export function buildProductDetailModel(
  product: CatalogProduct,
  dictionary: Dictionary,
  categoryName?: string | null,
) {
  const commerce = product.commerce
  const isSellable = product.commercialMode === "SELLABLE"
  const weight = summarizePresentations(commerce, product.gramaje)
  const categoryLabel = product.family?.name ?? categoryName ?? null
  const presentationList = getProductPresentations(commerce)
    .map((presentation) => presentation.label)
    .join(" · ")

  return {
    galleryImages: galleryImagesFor(product),
    isSellable,
    lead: isSellable ? dictionary.catalog.sellableLead : dictionary.catalog.catalogOnlyLead,
    weight,
    categoryLabel,
    eyebrow: dictionary.catalog.productKicker,
    flavor: flavorFor(weight, product, categoryLabel),
    presentationList,
    hasChips: Boolean(commerce?.collection || product.certifications.length),
    recipeNotes: recipeNotesFor(product, dictionary, presentationList),
    captionParts: dictionary.catalog.recipePhotoCaption.split("{{weight}}"),
  }
}
