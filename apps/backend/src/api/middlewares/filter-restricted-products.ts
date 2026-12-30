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

function requestedProductIds(filters: Record<string, unknown>): string[] | undefined {
  const existing = filters.id
  if (existing !== undefined && typeof existing !== "string" &&
    (!Array.isArray(existing) || existing.some((id) => typeof id !== "string"))) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Filtro de producto no compatible")
  }
  return existing === undefined ? undefined : Array.isArray(existing) ? existing : [existing]
}

function restrictRequestedProducts(
  filters: Record<string, unknown>,
  blocked: Set<string>,
  requested: string[] | undefined,
): void {
  if (requested === undefined) {
    filters.id = { $nin: [...blocked] }
    return
  }
  const allowed = requested.filter((id) => !blocked.has(id))
  filters.id = allowed.length ? allowed : [NO_PRODUCT_ID]
}

/** Filtra antes de paginar; nunca confía en campos solicitados por el cliente. */
export async function filterRestrictedProducts(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
    const channel = await resolveJovyChannel(query)
    const context = (req as MedusaRequest & {
      publishable_key_context?: { sales_channel_ids?: string[] }
    }).publishable_key_context
    if (!shouldApplyJovyRestrictions(channel, context?.sales_channel_ids ?? [])) return next()

    const filters = req.filterableFields as Record<string, unknown>
    const requested = requestedProductIds(filters)
    // Una selección vacía no debe convertirse en una consulta sin restricciones.
    if (requested && !requested.length) {
      filters.id = [NO_PRODUCT_ID]
      return next()
    }

    const catalogue = req.scope.resolve(JOVY_CATALOGUE_MODULE) as CatalogueCategoryService
    const blocked = new Set(await resolveRestrictedProductIds(query, catalogue, requested))
    if (!blocked.size) return next()

    restrictRequestedProducts(filters, blocked, requested)
    return next()
  } catch (error) {
    if (error instanceof MedusaError) return next(error)
    return next(new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "No se pudo validar la visibilidad comercial."))
  }
}
