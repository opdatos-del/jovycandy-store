import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"
import { JOVY_PRODUCT_EDITORIAL_MODULE } from "@jovy/modules/jovy-product-editorial"
import type { QueryGraph } from "./product-editorial-graph"

type VisibilityScope = { resolve: (key: string) => unknown }

type VisibilityProduct = {
  id: string
  status?: string | null
  categories?: Array<{ id?: string | null }> | null
  sales_channels?: Array<{ id?: string | null }> | null
}

type CatalogueLookup = {
  listCatalogueCategories: () => Promise<Array<{
    active?: boolean | null
    coming_soon?: boolean | null
    medusa_category_id?: string | null
  }>>
}

type EditorialLookup = {
  listProductEditorials: (filters: Record<string, unknown>) => Promise<Array<{
    product_id: string
    editorial_status: string
  }>>
}

/**
 * Resuelve qué productos pueden mostrarse o recibir calificaciones en Store.
 * Aplica las mismas reglas que `GET /store/jovy/products`: producto publicado,
 * presente en alguno de los canales de la publishable key, fuera de categorías
 * de catálogo restringidas (`coming_soon` o `active = false`) y, si existe ficha
 * editorial activa, con `editorial_status = published`. Sin canal no hay
 * productos visibles.
 */
export async function resolveVisibleProductIds(
  scope: VisibilityScope,
  channelIds: readonly string[],
  productIds: readonly string[],
): Promise<Set<string>> {
  const ids = [...new Set(productIds)]
  if (!ids.length || !channelIds.length) return new Set()

  const query = scope.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
  const catalogue = scope.resolve(JOVY_CATALOGUE_MODULE) as CatalogueLookup
  const editorial = scope.resolve(JOVY_PRODUCT_EDITORIAL_MODULE) as EditorialLookup

  const [productResult, categories, records] = await Promise.all([
    query.graph({
      entity: "product",
      fields: ["id", "status", "categories.id", "sales_channels.id"],
      filters: { id: ids },
      pagination: { take: Math.max(ids.length, 50), skip: 0 },
    }),
    catalogue.listCatalogueCategories(),
    editorial.listProductEditorials({ product_id: ids }),
  ])

  const restrictedCategoryIds = new Set(
    categories
      .filter((category) => category.coming_soon || category.active === false)
      .map((category) => category.medusa_category_id)
      .filter((id): id is string => Boolean(id)),
  )
  const editorialByProduct = new Map(records.map((record) => [record.product_id, record]))
  const channels = new Set(channelIds)
  const visible = new Set<string>()

  for (const product of productResult.data as VisibilityProduct[]) {
    if (!product?.id || product.status !== "published") continue
    if (
      !Array.isArray(product.sales_channels) ||
      !product.sales_channels.some((channel) => channel.id && channels.has(channel.id))
    ) {
      continue
    }
    if (
      Array.isArray(product.categories) &&
      product.categories.some((category) => category.id && restrictedCategoryIds.has(category.id))
    ) {
      continue
    }
    const record = editorialByProduct.get(product.id)
    if (record && record.editorial_status !== "published") continue
    visible.add(product.id)
  }

  return visible
}
