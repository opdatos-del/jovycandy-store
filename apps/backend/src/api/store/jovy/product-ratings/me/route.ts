import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { resolveVisibleProductIds } from "@jovy/lib/jovy/product-visibility"
import { JOVY_PRODUCT_RATINGS_MODULE } from "@jovy/modules/jovy-product-ratings"
import type JovyProductRatingsModuleService from "@jovy/modules/jovy-product-ratings/service"
import { productRatingProductIdSchema } from "../middlewares"

type StoreRequest = AuthenticatedMedusaRequest & {
  publishable_key_context?: { sales_channel_ids?: string[] }
}

export async function GET(req: StoreRequest, res: MedusaResponse) {
  const parsed = productRatingProductIdSchema.safeParse(req.query.product_id)
  if (!parsed.success) return res.status(400).json({ message: "Producto inválido." })
  const productId = parsed.data

  const channelIds = req.publishable_key_context?.sales_channel_ids ?? []
  const visible = await resolveVisibleProductIds(req.scope, channelIds, [productId])
  if (!visible.has(productId)) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Producto no encontrado.")
  }

  const service = req.scope.resolve(JOVY_PRODUCT_RATINGS_MODULE) as JovyProductRatingsModuleService
  const [rating] = await service.listJovyProductRatings(
    { product_id: productId, customer_id: req.auth_context.actor_id },
    { take: 1 },
  )
  return res.json({ product_id: productId, rating: rating?.rating ?? null })
}
