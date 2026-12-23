import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { productRatingIdSchema } from "@jovy/lib/jovy/product-ratings-admin"
import { JOVY_PRODUCT_RATINGS_MODULE } from "@jovy/modules/jovy-product-ratings"
import type JovyProductRatingsModuleService from "@jovy/modules/jovy-product-ratings/service"

/**
 * Baja administrativa con borrado lógico. Solo elimina calificaciones activas:
 * un id inexistente o ya borrado responde 404, igual que uno con formato
 * inválido, para no distinguir casos.
 */
export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const parsed = productRatingIdSchema.safeParse(req.params.id)
  if (!parsed.success) {
    return res.status(404).json({ message: "Calificación no encontrada" })
  }

  const service = req.scope.resolve(JOVY_PRODUCT_RATINGS_MODULE) as JovyProductRatingsModuleService
  const [rating] = await service.listJovyProductRatings({ id: parsed.data }, { take: 1 })
  if (!rating) {
    return res.status(404).json({ message: "Calificación no encontrada" })
  }

  await service.softDeleteJovyProductRatings(rating.id)
  return res.json({ id: rating.id, deleted: true })
}
