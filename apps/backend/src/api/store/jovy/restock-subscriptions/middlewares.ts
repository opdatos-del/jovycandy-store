import { authenticate, validateAndTransformBody, type MiddlewareRoute } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"

const variantId = z.string().regex(/^variant_[A-Za-z0-9]+$/).max(80)
const subscriptionId = z.string().regex(/^jrs_[A-Za-z0-9]+$/).max(80)

export const RestockSubscriptionInput = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("subscribe"), variant_id: variantId }),
  z.strictObject({ action: z.literal("cancel"), id: subscriptionId }),
])
export type RestockSubscriptionInput = z.infer<typeof RestockSubscriptionInput>

export const restockSubscriptionMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/store/jovy/restock-subscriptions",
    methods: ["GET", "POST"],
    middlewares: [authenticate("customer", ["bearer"])],
  },
  {
    matcher: "/store/jovy/restock-subscriptions",
    methods: ["POST"],
    middlewares: [validateAndTransformBody(RestockSubscriptionInput)],
  },
]
