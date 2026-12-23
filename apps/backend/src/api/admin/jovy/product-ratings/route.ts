import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import {
  MAX_PRODUCT_RATING_SEARCH_RESULTS,
  productRatingListFilters,
  productRatingListQuerySchema,
  productRatingSearchPattern,
} from "@jovy/lib/jovy/product-ratings-admin"
import { JOVY_PRODUCT_RATINGS_MODULE } from "@jovy/modules/jovy-product-ratings"
import type JovyProductRatingsModuleService from "@jovy/modules/jovy-product-ratings/service"

type ProductSummary = {
  id: string
  title?: string | null
  handle?: string | null
  thumbnail?: string | null
}

type CustomerSummary = {
  id: string
  email?: string | null
  first_name?: string | null
  last_name?: string | null
}

type ProductLookupService = {
  listProducts: (
    filters: Record<string, unknown>,
    config?: Record<string, unknown>,
  ) => Promise<ProductSummary[]>
}

type CustomerLookupService = {
  listCustomers: (
    filters: Record<string, unknown>,
    config?: Record<string, unknown>,
  ) => Promise<CustomerSummary[]>
}

function toIso(value: unknown) {
  return value instanceof Date
    ? value.toISOString()
    : typeof value === "string"
      ? value
      : null
}

/**
 * Listado administrativo de calificaciones activas. Los datos de producto y
 * cliente se leen en la misma petición desde sus módulos, sin copiarlos en la
 * tabla de calificaciones. La búsqueda `q` se resuelve en Product/Customer y se
 * traduce a IDs antes de listar; `summary` siempre resume el total global de
 * calificaciones activas (KPIs del Admin), independiente de filtros y página.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const parsed = productRatingListQuerySchema.safeParse(req.query)
  if (!parsed.success) {
    return res.status(400).json({
      message: "Los filtros no son válidos",
      errors: parsed.error.flatten(),
    })
  }
  const query = parsed.data
  const service = req.scope.resolve(JOVY_PRODUCT_RATINGS_MODULE) as JovyProductRatingsModuleService
  const productService = req.scope.resolve(Modules.PRODUCT) as ProductLookupService
  const customerService = req.scope.resolve(Modules.CUSTOMER) as CustomerLookupService

  let matches: { productIds: string[]; customerIds: string[] } | undefined
  if (query.q) {
    const pattern = productRatingSearchPattern(query.q)
    const [products, customers] = await Promise.all([
      productService.listProducts(
        { $or: [{ title: { $ilike: pattern } }, { handle: { $ilike: pattern } }] },
        { take: MAX_PRODUCT_RATING_SEARCH_RESULTS, select: ["id"] },
      ),
      customerService.listCustomers(
        {
          $or: [
            { email: { $ilike: pattern } },
            { first_name: { $ilike: pattern } },
            { last_name: { $ilike: pattern } },
          ],
        },
        { take: MAX_PRODUCT_RATING_SEARCH_RESULTS, select: ["id"] },
      ),
    ])
    matches = {
      productIds: products.map((product) => product.id),
      customerIds: customers.map((customer) => customer.id),
    }
  }

  const filters = productRatingListFilters(query, matches)
  const [summary, listResult, productOverview] = await Promise.all([
    service.summarizeAllProductRatings(),
    filters === null
      ? Promise.resolve([[], 0] as const)
      : service.listAndCountJovyProductRatings(filters, {
          take: query.limit,
          skip: query.offset,
          order: { created_at: "DESC", id: "DESC" },
        }),
    query.product_id
      ? service.summarizeProductRatingOverview(query.product_id)
      : Promise.resolve(null),
  ])
  const [ratings, count] = listResult

  const productIds = [...new Set(ratings.map((rating) => rating.product_id))]
  const customerIds = [...new Set(ratings.map((rating) => rating.customer_id))]
  const [products, customers] = await Promise.all([
    productIds.length
      ? productService.listProducts(
          { id: productIds },
          { take: productIds.length, select: ["id", "title", "handle", "thumbnail"] },
        )
      : Promise.resolve([]),
    customerIds.length
      ? customerService.listCustomers(
          { id: customerIds },
          { take: customerIds.length, select: ["id", "email", "first_name", "last_name"] },
        )
      : Promise.resolve([]),
  ])
  const productMap = new Map(products.map((product) => [product.id, product]))
  const customerMap = new Map(customers.map((customer) => [customer.id, customer]))

  return res.json({
    ratings: ratings.map((rating) => {
      const product = productMap.get(rating.product_id)
      const customer = customerMap.get(rating.customer_id)
      return {
        id: rating.id,
        product_id: rating.product_id,
        product: product
          ? {
              id: product.id,
              title: product.title ?? null,
              handle: product.handle ?? null,
              thumbnail: product.thumbnail ?? null,
            }
          : null,
        product_missing: !product,
        customer: customer
          ? {
              id: customer.id,
              email: customer.email ?? null,
              first_name: customer.first_name ?? null,
              last_name: customer.last_name ?? null,
            }
          : {
              id: rating.customer_id,
              email: null,
              first_name: null,
              last_name: null,
            },
        rating: rating.rating,
        created_at: toIso(rating.created_at),
        updated_at: toIso(rating.updated_at),
      }
    }),
    count,
    limit: query.limit,
    offset: query.offset,
    summary,
    ...(query.product_id && productOverview
      ? {
          product_summary: {
            product_id: query.product_id,
            ...productOverview,
          },
        }
      : {}),
  })
}
