import type { Context } from "@medusajs/framework/types"
import JovyProductRatingsModuleService from "@jovy/modules/jovy-product-ratings/service"

type RatingRow = { product_id: string; rating: number; deleted_at?: string | null }

function createHarness(initial: RatingRow[] = []) {
  const rows = [...initial]
  const queries: Array<{ sql: string; params: unknown[] }> = []
  const execute = jest.fn(async (sql: string, params: unknown[] = []) => {
    queries.push({ sql, params })
    const live = rows.filter((row) => !row.deleted_at)

    if (sql.includes('count(distinct "product_id")')) {
      const byRating = new Map<number, number>()
      for (const row of live) {
        byRating.set(row.rating, (byRating.get(row.rating) ?? 0) + 1)
      }
      const productsCount = new Set(live.map((row) => row.product_id)).size
      return [...byRating].map(([rating, count]) => ({
        rating,
        count,
        products_count: productsCount,
      }))
    }

    if (sql.includes('avg("rating")')) {
      const ids = new Set(params.map(String))
      const byProduct = new Map<string, { total: number; count: number }>()
      for (const row of live) {
        if (!ids.has(row.product_id)) continue
        const current = byProduct.get(row.product_id) ?? { total: 0, count: 0 }
        current.total += row.rating
        current.count += 1
        byProduct.set(row.product_id, current)
      }
      return [...byProduct].map(([product_id, value]) => ({
        product_id,
        average: value.total / value.count,
        count: value.count,
      }))
    }

    if (sql.includes('group by "product_id", "rating"')) {
      const ids = new Set(params.map(String))
      const byKey = new Map<string, { product_id: string; rating: number; count: number }>()
      for (const row of live) {
        if (!ids.has(row.product_id)) continue
        const key = `${row.product_id}:${row.rating}`
        const current = byKey.get(key) ?? { product_id: row.product_id, rating: row.rating, count: 0 }
        current.count += 1
        byKey.set(key, current)
      }
      return [...byKey.values()]
    }

    const productId = params[0]
    const byRating = new Map<number, number>()
    for (const row of live) {
      if (row.product_id !== productId) continue
      byRating.set(row.rating, (byRating.get(row.rating) ?? 0) + 1)
    }
    return [...byRating].map(([rating, count]) => ({ rating, count }))
  })

  const service = Object.create(JovyProductRatingsModuleService.prototype) as JovyProductRatingsModuleService
  const context = { manager: { execute } } as unknown as Context
  return { service, context, execute, queries, rows }
}

describe("servicio de calificaciones de producto", () => {
  it("resume un lote deduplicando ids y conservando el orden", async () => {
    const { service, context } = createHarness([
      { product_id: "prod_1", rating: 5 },
      { product_id: "prod_1", rating: 4 },
      { product_id: "prod_2", rating: 3 },
      { product_id: "prod_3", rating: 4, deleted_at: "2026-01-01T00:00:00.000Z" },
    ])

    const summaries = await service.summarizeProductRatings(
      ["prod_2", "prod_1", "prod_2", "prod_missing"],
      context,
    )

    expect(summaries).toEqual([
      { product_id: "prod_2", average: 3, count: 1 },
      { product_id: "prod_1", average: 4.5, count: 2 },
      { product_id: "prod_missing", average: null, count: 0 },
    ])
  })

  it("devuelve una lista vacía sin consultar cuando no hay ids", async () => {
    const { service, context, execute } = createHarness([{ product_id: "prod_1", rating: 5 }])

    expect(await service.summarizeProductRatings([], context)).toEqual([])
    expect(await service.summarizeProductRatingsWithDistribution([], context)).toEqual([])
    expect(execute).not.toHaveBeenCalled()
  })

  it("incluye distribución 1–5 y huecos explícitos en resúmenes públicos", async () => {
    const { service, context } = createHarness([
      { product_id: "prod_1", rating: 5 },
      { product_id: "prod_1", rating: 5 },
      { product_id: "prod_1", rating: 2 },
      { product_id: "prod_2", rating: 1, deleted_at: "2026-01-01T00:00:00.000Z" },
    ])

    const summaries = await service.summarizeProductRatingsWithDistribution(
      ["prod_1", "prod_2"],
      context,
    )

    expect(summaries).toHaveLength(2)
    expect(summaries[0]).toEqual({
      product_id: "prod_1",
      average: 4,
      count: 3,
      distribution: { "1": 0, "2": 1, "3": 0, "4": 0, "5": 2 },
    })
    expect(summaries[1]).toEqual({
      product_id: "prod_2",
      average: null,
      count: 0,
      distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
    })
  })

  it("resume un producto individual con fallback vacío", async () => {
    const { service, context } = createHarness([{ product_id: "prod_1", rating: 5 }])

    expect(await service.summarizeProductRating("prod_1", context)).toEqual({
      product_id: "prod_1",
      average: 5,
      count: 1,
    })
    expect(await service.summarizeProductRating("prod_sin_ratings", context)).toEqual({
      product_id: "prod_sin_ratings",
      average: null,
      count: 0,
    })
  })

  it("calcula distribución y overview de un producto", async () => {
    const { service, context } = createHarness([
      { product_id: "prod_1", rating: 5 },
      { product_id: "prod_1", rating: 5 },
      { product_id: "prod_1", rating: 3 },
      { product_id: "prod_2", rating: 1 },
    ])

    expect(await service.getProductRatingDistribution("prod_1", context)).toEqual({
      "1": 0,
      "2": 0,
      "3": 1,
      "4": 0,
      "5": 2,
    })
    expect(await service.summarizeProductRatingOverview("prod_1", context)).toEqual({
      average: 4.3,
      count: 3,
      distribution: { "1": 0, "2": 0, "3": 1, "4": 0, "5": 2 },
    })
  })

  it("resume el global con el número de productos distintos", async () => {
    const { service, context } = createHarness([
      { product_id: "prod_1", rating: 5 },
      { product_id: "prod_1", rating: 4 },
      { product_id: "prod_2", rating: 4 },
      { product_id: "prod_3", rating: 1, deleted_at: "2026-01-01T00:00:00.000Z" },
    ])

    expect(await service.summarizeAllProductRatings(context)).toEqual({
      average: 4.3,
      count: 3,
      products_count: 2,
      distribution: { "1": 0, "2": 0, "3": 0, "4": 2, "5": 1 },
    })
  })

  it("devuelve ceros cuando no hay calificaciones activas", async () => {
    const { service, context } = createHarness([{ product_id: "prod_1", rating: 5, deleted_at: "2026-01-01T00:00:00.000Z" }])

    expect(await service.summarizeAllProductRatings(context)).toEqual({
      average: null,
      count: 0,
      products_count: 0,
      distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
    })
  })
})
