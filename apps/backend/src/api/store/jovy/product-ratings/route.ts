import type { AuthenticatedMedusaRequest, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  PRODUCT_RATING_BATCH_LIMIT,
  uniqueProductRatingProductIds,
} from "@jovy/lib/jovy/product-ratings"
import { resolveVisibleProductIds } from "@jovy/lib/jovy/product-visibility"
import { JOVY_PRODUCT_RATINGS_MODULE } from "@jovy/modules/jovy-product-ratings"
import type JovyProductRatingsModuleService from "@jovy/modules/jovy-product-ratings/service"
import { mutateProductRating } from "@jovy/workflows/jovy-product-ratings/ratings"
import { productRatingProductIdSchema, type ProductRatingInput } from "./middlewares"

type StoreRequest = MedusaRequest & {
  publishable_key_context?: { sales_channel_ids?: string[] }
}

type AuthenticatedStoreRequest = AuthenticatedMedusaRequest<ProductRatingInput> & {
  publishable_key_context?: { sales_channel_ids?: string[] }
}

function parseProductIdsQuery(query: unknown): string[] | null {
  if (!query || typeof query !== "object") return null
  const raw = (query as Record<string, unknown>).product_ids
  if (typeof raw !== "string" || !raw.trim() || raw.length > 5_000) return null
  const items = raw.split(",").map((id) => id.trim())
  if (!items.length || items.length > PRODUCT_RATING_BATCH_LIMIT) return null
  const parsed: string[] = []
  for (const item of items) {
    const result = productRatingProductIdSchema.safeParse(item)
    if (!result.success) return null
    parsed.push(result.data)
  }
  return uniqueProductRatingProductIds(parsed)
}

/**
 * Resúmenes públicos por lote con distribución 1–5. Solo se agregan productos
 * visibles para el canal de la publishable key; un id oculto o inexistente se
 * omite de la respuesta para no revelar su existencia ni sus calificaciones.
 */
export async function GET(req: StoreRequest, res: MedusaResponse) {
  const productIds = parseProductIdsQuery(req.query)
  if (!productIds) {
    return res.status(400).json({ message: "Solicitud de calificaciones no válida." })
  }

  const channelIds = req.publishable_key_context?.sales_channel_ids ?? []
  const visible = await resolveVisibleProductIds(req.scope, channelIds, productIds)
  const visibleIds = productIds.filter((productId) => visible.has(productId))
  if (!visibleIds.length) return res.json({ summaries: [] })

  const service = req.scope.resolve(JOVY_PRODUCT_RATINGS_MODULE) as JovyProductRatingsModuleService
  const summaries = await service.summarizeProductRatingsWithDistribution(visibleIds)
  return res.json({ summaries })
}

export async function POST(req: AuthenticatedStoreRequest, res: MedusaResponse) {
  const { result } = await mutateProductRating(req.scope).run({
    input: {
      customerId: req.auth_context.actor_id,
      channelIds: req.publishable_key_context?.sales_channel_ids ?? [],
      mutation: req.validatedBody,
    },
  })
  return res.json(result)
}
