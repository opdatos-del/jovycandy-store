import { authenticate, validateAndTransformBody, type MiddlewareRoute } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { PRODUCT_RATING_MAX, PRODUCT_RATING_MIN } from "@jovy/lib/jovy/product-ratings"

export const productRatingProductIdSchema = z
  .string()
  .regex(/^prod_[A-Za-z0-9]+$/)
  .max(80)

/**
 * Contrato estricto del cuerpo de calificaciones. No existe acción para
 * comentarios ni campos libres: cualquier clave desconocida se rechaza con 400.
 */
export const ProductRatingInput = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("rate"),
    product_id: productRatingProductIdSchema,
    rating: z.number().int().min(PRODUCT_RATING_MIN).max(PRODUCT_RATING_MAX),
  }),
  z.strictObject({
    action: z.literal("clear"),
    product_id: productRatingProductIdSchema,
  }),
])
export type ProductRatingInput = z.infer<typeof ProductRatingInput>

export const productRatingMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/store/jovy/product-ratings/me",
    methods: ["GET"],
    middlewares: [authenticate("customer", ["bearer"])],
  },
  {
    matcher: "/store/jovy/product-ratings",
    methods: ["POST"],
    middlewares: [authenticate("customer", ["bearer"])],
  },
  {
    matcher: "/store/jovy/product-ratings",
    methods: ["POST"],
    middlewares: [validateAndTransformBody(ProductRatingInput)],
  },
]
