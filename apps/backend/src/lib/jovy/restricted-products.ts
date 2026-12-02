import { MedusaError } from "@medusajs/framework/utils"
import type { QueryGraph } from "./product-editorial-graph"

/**
 * Productos que la política editorial oculta en el canal Jovy. Se resuelven en
 * servidor desde enlaces explícitos `medusa_category_id`; nunca por nombre.
 */

const PAGE_SIZE = 500

export type CatalogueCategoryService = {
  listCatalogueCategories: () => Promise<Array<{
    active: boolean
    coming_soon: boolean
    medusa_category_id?: string | null
  }>>
}

export async function resolveRestrictedProductIds(
  query: QueryGraph,
  catalogue: CatalogueCategoryService,
  requestedIds?: readonly string[],
): Promise<string[]> {
  const categories = await catalogue.listCatalogueCategories()
  const categoryIds = [...new Set(categories
    .filter((category) => !category.active || category.coming_soon)
    .map((category) => category.medusa_category_id)
    .filter((id): id is string => Boolean(id)))]
  if (!categoryIds.length) return []

  const blocked = new Set<string>()
  for (let skip = 0; ; skip += PAGE_SIZE) {
    const { data } = await query.graph({
      entity: "product",
      fields: ["id"],
      filters: {
        categories: { id: categoryIds },
        ...(requestedIds ? { id: [...requestedIds] } : {}),
      },
      pagination: { take: PAGE_SIZE, skip },
    })
    for (const product of data as Array<{ id?: string }>) {
      if (!product.id) {
        throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Producto sin identificador")
      }
      blocked.add(product.id)
    }
    if (data.length < PAGE_SIZE) break
  }
  return [...blocked]
}

/**
 * Elimina productos restringidos de relaciones `products` en respuestas
 * públicas (colecciones, categorías, etiquetas, tipos). Recorre categorías
 * anidadas sin tocar otras claves.
 */
export function sanitizeRestrictedProductRelations<T>(
  body: T,
  blocked: ReadonlySet<string>,
): T {
  if (!blocked.size) return body
  const visit = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(visit)
    if (!node || typeof node !== "object") return node
    const output: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(node)) {
      if (key === "products" && Array.isArray(value)) {
        output[key] = value
          .filter((item) => !(item && typeof item === "object" &&
            blocked.has(String((item as { id?: unknown }).id))))
          .map(visit)
      } else {
        output[key] = visit(value)
      }
    }
    return output
  }
  return visit(body) as T
}
