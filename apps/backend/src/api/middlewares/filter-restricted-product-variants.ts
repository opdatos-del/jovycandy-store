import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import type { QueryGraph } from "@jovy/lib/jovy/product-editorial-graph"
import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"
import { resolveJovyChannel, shouldApplyJovyRestrictions } from "@jovy/lib/jovy/commercial-channel"
import {
  resolveRestrictedProductIds,
  type CatalogueCategoryService,
} from "@jovy/lib/jovy/restricted-products"

const NO_PRODUCT_ID = "__jovy_no_matching_product__"

async function assertVariantAllowed(
  query: QueryGraph,
  id: string,
  blocked: Set<string>,
): Promise<void> {
  const { data } = await query.graph({
    entity: "product_variant",
    fields: ["id", "product_id"],
    filters: { id },
    pagination: { take: 2, skip: 0 },
  })
  const variant = data[0] as { id?: string; product_id?: string | null } | undefined
  if (data.length === 1 && variant?.id === id &&
    typeof variant.product_id === "string" && blocked.has(variant.product_id)) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "No se encontró la variante.")
  }
}

function restrictProductIdField(filters: Record<string, unknown>, blocked: Set<string>): void {
  const existing = filters.product_id
  if (existing === undefined) {
    filters.product_id = { $nin: [...blocked] }
  } else if (typeof existing === "string") {
    filters.product_id = blocked.has(existing) ? NO_PRODUCT_ID : existing
  } else if (Array.isArray(existing)) {
    const allowed = existing.filter((id) => typeof id === "string" && !blocked.has(id))
    filters.product_id = allowed.length ? allowed : [NO_PRODUCT_ID]
  } else if (existing && typeof existing === "object") {
    const operators = { ...(existing as Record<string, unknown>) }
    const current = Array.isArray(operators.$nin) ? operators.$nin : []
    operators.$nin = [...new Set([...current, ...blocked])]
    filters.product_id = operators
  }
}

/**
 * Las variantes públicas revelan precios y pertenencia a un producto. En el
 * canal Jovy se excluyen las variantes de productos restringidos; el detalle
 * responde 404 sin distinguir si la variante existe.
 */
export async function filterRestrictedProductVariants(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction,
) {
  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
    const channel = await resolveJovyChannel(query)
    const context = (req as MedusaRequest & {
      publishable_key_context?: { sales_channel_ids?: string[] }
    }).publishable_key_context
    if (!shouldApplyJovyRestrictions(channel, context?.sales_channel_ids ?? [])) return next()

    const catalogue = req.scope.resolve(JOVY_CATALOGUE_MODULE) as CatalogueCategoryService
    const blocked = new Set(await resolveRestrictedProductIds(query, catalogue))
    if (!blocked.size) return next()

    if (req.params.id) {
      await assertVariantAllowed(query, req.params.id, blocked)
      return next()
    }

    restrictProductIdField(req.filterableFields as Record<string, unknown>, blocked)
    return next()
  } catch (error) {
    if (error instanceof MedusaError) return next(error)
    return next(new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "No se pudo validar la visibilidad comercial.",
    ))
  }
}
