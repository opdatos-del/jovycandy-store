type CategorizedProduct = {
  categoryKeys: string[]
  commerce: { categories: Array<{ id: string }> } | null
}

type CatalogCategory = {
  key: string
  medusaCategoryId: string | null
}

/**
 * Las categorías editoriales usan la pertenencia publicada por el CMS;
 * las categorías nativas de Medusa no tienen clave editorial equivalente.
 */
export function belongsToCategory(product: CategorizedProduct, category: CatalogCategory): boolean {
  if (!category.key.startsWith("medusa:")) {
    return product.categoryKeys.includes(category.key)
  }
  return Boolean(
    category.medusaCategoryId &&
    product.commerce?.categories.some((item) => item.id === category.medusaCategoryId),
  )
}
