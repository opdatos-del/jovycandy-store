import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { ProductRatingInput } from "@jovy/api/store/jovy/product-ratings/middlewares"
import type { ProductRatingSummary } from "@jovy/lib/jovy/product-ratings"
import { resolveVisibleProductIds } from "@jovy/lib/jovy/product-visibility"
import { JOVY_PRODUCT_RATINGS_MODULE } from "@jovy/modules/jovy-product-ratings"

export type ProductRatingMutationResult = {
  rating: { product_id: string; value: number } | null
  summary: ProductRatingSummary
}

type RatingService = {
  listJovyProductRatings: (
    filters: Record<string, unknown>,
    config?: { take?: number },
  ) => Promise<Array<{ id: string; rating: number }>>
  createJovyProductRatings: (data: {
    product_id: string
    customer_id: string
    rating: number
  }) => Promise<{ id: string; rating: number }>
  updateJovyProductRatings: (data: {
    id: string
    rating: number
  }) => Promise<{ id: string; rating: number }>
  softDeleteJovyProductRatings: (id: string) => Promise<unknown>
  summarizeProductRating: (productId: string) => Promise<ProductRatingSummary>
}

type RatingLock = {
  execute: <T>(key: string, job: () => Promise<T>) => Promise<T>
}

type WorkflowInput = {
  customerId: string
  channelIds: string[]
  mutation: ProductRatingInput
}

/**
 * Upsert o borrado lógico bajo lock por cliente y producto. La validación de
 * esquema ocurre antes, en el middleware Zod; aquí solo se aplica la regla de
 * dominio. El lock serializa altas y cambios concurrentes del mismo par.
 */
export async function applyProductRatingMutation(
  deps: { service: RatingService; locking: RatingLock },
  input: { customerId: string; mutation: ProductRatingInput },
): Promise<ProductRatingMutationResult> {
  const { service, locking } = deps
  const { customerId, mutation } = input
  const productId = mutation.product_id

  const rating = await locking.execute(
    `jovy:product-rating:${customerId}:${productId}`,
    async () => {
      const [existing] = await service.listJovyProductRatings(
        { product_id: productId, customer_id: customerId },
        { take: 1 },
      )

      if (mutation.action === "clear") {
        if (existing) await service.softDeleteJovyProductRatings(existing.id)
        return null
      }

      if (existing) {
        const updated = await service.updateJovyProductRatings({
          id: existing.id,
          rating: mutation.rating,
        })
        return { product_id: productId, value: updated.rating }
      }

      const created = await service.createJovyProductRatings({
        product_id: productId,
        customer_id: customerId,
        rating: mutation.rating,
      })
      return { product_id: productId, value: created.rating }
    },
  )

  const summary = await service.summarizeProductRating(productId)
  return { rating, summary }
}

/**
 * Comprueba visibilidad con las reglas del catálogo antes de mutar. Un
 * producto oculto o inexistente responde 404 sin revelar si existe.
 */
export async function mutateVisibleProductRating(
  deps: {
    scope: { resolve: (key: string) => unknown }
    service: RatingService
    locking: RatingLock
  },
  input: WorkflowInput,
): Promise<ProductRatingMutationResult> {
  const visible = await resolveVisibleProductIds(
    deps.scope,
    input.channelIds,
    [input.mutation.product_id],
  )
  if (!visible.has(input.mutation.product_id)) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Producto no encontrado.")
  }
  return await applyProductRatingMutation(
    { service: deps.service, locking: deps.locking },
    { customerId: input.customerId, mutation: input.mutation },
  )
}

const applyProductRatingMutationStep = createStep(
  "apply-product-rating-mutation",
  async (input: WorkflowInput, { container }) => {
    const result = await mutateVisibleProductRating(
      {
        scope: container as unknown as { resolve: (key: string) => unknown },
        service: container.resolve(JOVY_PRODUCT_RATINGS_MODULE) as unknown as RatingService,
        locking: container.resolve(Modules.LOCKING) as unknown as RatingLock,
      },
      input,
    )
    return new StepResponse(result)
  },
)

export const mutateProductRating = createWorkflow(
  "mutate-product-rating",
  function (input: WorkflowInput) {
    return new WorkflowResponse(applyProductRatingMutationStep(input))
  },
)
