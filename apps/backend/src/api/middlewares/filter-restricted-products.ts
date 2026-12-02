import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import type { QueryGraph } from "@jovy/lib/jovy/product-editorial-graph"
import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"

const PAGE_SIZE = 500
const NO_PRODUCT_ID = "__jovy_no_matching_product__"

/** Filtra antes de paginar; nunca confía en campos solicitados por el cliente. */
export async function filterRestrictedProducts(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  try {
    const catalogue = req.scope.resolve(JOVY_CATALOGUE_MODULE) as {
      listCatalogueCategories: () => Promise<Array<{ active: boolean; coming_soon: boolean; medusa_category_id?: string | null }>>
    }
    const categories = await catalogue.listCatalogueCategories()
    const ids = [...new Set(categories
      .filter((category) => !category.active || category.coming_soon)
      .map((category) => category.medusa_category_id)
      .filter((id): id is string => Boolean(id)))]
    if (!ids.length) return next()

    const filters = req.filterableFields as Record<string, unknown>
    const existing = filters.id
    if (existing !== undefined && typeof existing !== "string" &&
      (!Array.isArray(existing) || existing.some((id) => typeof id !== "string"))) {
      throw new Error("Filtro de producto no compatible")
    }
    const requested = existing === undefined ? undefined : Array.isArray(existing) ? existing : [existing]
    // Una selección vacía no debe convertirse en una consulta sin restricciones.
    if (requested && !requested.length) {
      filters.id = [NO_PRODUCT_ID]
      return next()
    }

    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
    const blocked = new Set<string>()
    for (let skip = 0; ; skip += PAGE_SIZE) {
      const { data } = await query.graph({
        entity: "product",
        fields: ["id"],
        filters: { categories: { id: ids }, ...(requested ? { id: requested } : {}) },
        pagination: { take: PAGE_SIZE, skip },
      })
      for (const product of data as Array<{ id?: string }>) {
        if (!product.id) throw new Error("Producto sin identificador")
        blocked.add(product.id)
      }
      if (data.length < PAGE_SIZE) break
    }
    if (!blocked.size) return next()

    if (existing === undefined) {
      filters.id = { $nin: [...blocked] }
    } else if (requested) {
      const allowed = requested.filter((id) => !blocked.has(id))
      filters.id = allowed.length ? allowed : [NO_PRODUCT_ID]
    }
    return next()
  } catch {
    return next(new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "No se pudo validar la visibilidad comercial."))
  }
}
