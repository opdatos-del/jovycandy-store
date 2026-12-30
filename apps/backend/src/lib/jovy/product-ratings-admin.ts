import { z } from "@medusajs/framework/zod"
import { PRODUCT_RATING_MAX, PRODUCT_RATING_MIN } from "./product-ratings"

/** Tamaños de página expuestos por el Admin; cualquier otro se rechaza. */
const PRODUCT_RATING_PAGE_SIZES = [10, 20, 50] as const
const DEFAULT_PRODUCT_RATING_PAGE_SIZE = 20
/** Cota de IDs resueltos por búsqueda para acotar la consulta al módulo. */
export const MAX_PRODUCT_RATING_SEARCH_RESULTS = 500

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const ISO_TIMESTAMP_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/

/** Igual que los filtros de contactos: fecha calendario UTC o timestamp ISO. */
export function parseProductRatingDate(value: string): Date | null {
  if (!ISO_DATE_PATTERN.test(value) && !ISO_TIMESTAMP_PATTERN.test(value)) return null
  if (ISO_DATE_PATTERN.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`)
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null
    return date
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function isIsoCalendarDate(value: string) {
  return ISO_DATE_PATTERN.test(value)
}

function endOfUtcDay(date: Date) {
  return new Date(date.getTime() + 24 * 60 * 60 * 1000 - 1)
}

const productRatingDate = z
  .string()
  .trim()
  .max(40)
  .refine((value) => parseProductRatingDate(value) !== null, { message: "La fecha no es ISO válida" })

function validDateRange(data: { date_from?: string; date_to?: string }) {
  if (!data.date_from || !data.date_to) return true
  const from = parseProductRatingDate(data.date_from)
  const to = parseProductRatingDate(data.date_to)
  if (!from || !to) return true
  return from.getTime() <= to.getTime()
}

const productIdSchema = z
  .string()
  .trim()
  .regex(/^prod_[A-Za-z0-9]+$/)
  .max(80)

export const productRatingIdSchema = z
  .string()
  .trim()
  .regex(/^jpr_[A-Za-z0-9]+$/)
  .max(80)

export const productRatingListQuerySchema = z
  .object({
    product_id: productIdSchema.optional(),
    rating: z.coerce
      .number()
      .int()
      .min(PRODUCT_RATING_MIN)
      .max(PRODUCT_RATING_MAX)
      .optional(),
    q: z.string().trim().min(1).max(100).optional(),
    date_from: productRatingDate.optional(),
    date_to: productRatingDate.optional(),
    limit: z.coerce
      .number()
      .int()
      .refine((value) => (PRODUCT_RATING_PAGE_SIZES as readonly number[]).includes(value), {
        message: "limit debe ser 10, 20 o 50",
      })
      .default(DEFAULT_PRODUCT_RATING_PAGE_SIZE),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict()
  .refine(validDateRange, {
    message: "date_from debe ser anterior o igual a date_to",
    path: ["date_to"],
  })

export type ProductRatingListQuery = z.infer<typeof productRatingListQuerySchema>

/** Escapa comodines de LIKE para que `q` sea texto literal. */
export function productRatingSearchPattern(value: string) {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`
}

export type ProductRatingSearchMatches = {
  productIds: readonly string[]
  customerIds: readonly string[]
}

/**
 * Construye los filtros del módulo combinando columnas propias con la búsqueda
 * resuelta contra Product y Customer. Devuelve `null` cuando la búsqueda no
 * puede coincidir con ninguna calificación y evita consultar el módulo.
 */
function productRatingDateFilters(
  query: Pick<ProductRatingListQuery, "date_from" | "date_to">,
): Record<string, Date> | null {
  const createdAt: Record<string, Date> = {}
  if (query.date_from) {
    const from = parseProductRatingDate(query.date_from)
    if (from) createdAt.$gte = from
  }
  if (query.date_to) {
    const to = parseProductRatingDate(query.date_to)
    if (to) createdAt.$lte = isIsoCalendarDate(query.date_to) ? endOfUtcDay(to) : to
  }
  return Object.keys(createdAt).length > 0 ? createdAt : null
}

function applyProductRatingSearchFilters(
  filters: Record<string, unknown>,
  productId: string | undefined,
  matches: ProductRatingSearchMatches,
): Record<string, unknown> | null {
  const productIds = [...new Set(matches.productIds)]
  const customerIds = [...new Set(matches.customerIds)]

  if (productId) {
    if (productIds.includes(productId)) return filters
    if (!customerIds.length) return null
    filters.customer_id = customerIds
    return filters
  }

  if (!productIds.length && !customerIds.length) return null
  if (productIds.length && customerIds.length) {
    filters.$or = [{ product_id: productIds }, { customer_id: customerIds }]
  } else if (productIds.length) {
    filters.product_id = productIds
  } else {
    filters.customer_id = customerIds
  }
  return filters
}

export function productRatingListFilters(
  query: Pick<ProductRatingListQuery, "product_id" | "rating" | "date_from" | "date_to">,
  matches?: ProductRatingSearchMatches,
): Record<string, unknown> | null {
  const filters: Record<string, unknown> = {}
  if (query.product_id) filters.product_id = query.product_id
  if (query.rating !== undefined) filters.rating = query.rating

  const createdAt = productRatingDateFilters(query)
  if (createdAt) filters.created_at = createdAt

  if (!matches) return filters
  return applyProductRatingSearchFilters(filters, query.product_id, matches)
}
