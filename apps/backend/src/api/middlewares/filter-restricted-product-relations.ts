import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { SearchTypes } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import type { QueryGraph } from "@jovy/lib/jovy/product-editorial-graph"
import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"
import { resolveJovyChannel, shouldApplyJovyRestrictions } from "@jovy/lib/jovy/commercial-channel"
import {
  resolveRestrictedProductIds,
  sanitizeRestrictedProductRelations,
  type CatalogueCategoryService,
} from "@jovy/lib/jovy/restricted-products"

type StoreRequest = MedusaRequest & {
  publishable_key_context?: { sales_channel_ids?: string[] }
}

function keyChannels(req: MedusaRequest): string[] {
  return (req as StoreRequest).publishable_key_context?.sales_channel_ids ?? []
}

/**
 * Colecciones, categorías, etiquetas y tipos pueden incluir productos como
 * relación. Se eliminan los restringidos solo cuando la clave incluye el canal
 * Jovy; una clave independiente conserva su catálogo.
 */
export async function filterRestrictedProductRelations(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
) {
  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
    const channel = await resolveJovyChannel(query)
    if (!shouldApplyJovyRestrictions(channel, keyChannels(req))) return next()

    const catalogue = req.scope.resolve(JOVY_CATALOGUE_MODULE) as CatalogueCategoryService
    const blocked = new Set(await resolveRestrictedProductIds(query, catalogue))
    if (!blocked.size) return next()

    const original = res.json.bind(res)
    res.json = ((body: unknown) =>
      original(sanitizeRestrictedProductRelations(body, blocked))) as typeof res.json
    return next()
  } catch (error) {
    if (error instanceof MedusaError) return next(error)
    return next(new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "No se pudo validar la visibilidad comercial.",
    ))
  }
}

/** Filtro adicional para `POST /store/search`, limitado al canal Jovy. */
export async function storeSearchRestrictions(
  req: MedusaRequest,
): Promise<SearchTypes.SearchFilters> {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
  const channel = await resolveJovyChannel(query)
  if (!shouldApplyJovyRestrictions(channel, keyChannels(req))) return {}

  const catalogue = req.scope.resolve(JOVY_CATALOGUE_MODULE) as CatalogueCategoryService
  const blocked = await resolveRestrictedProductIds(query, catalogue)
  return blocked.length ? { id: { $nin: blocked } } : {}
}
