import type { Context } from "@medusajs/framework/types"
import { InjectManager, MedusaContext, MedusaService } from "@medusajs/framework/utils"
import {
  buildProductRatingDistribution,
  buildProductRatingPublicSummaries,
  buildProductRatingSummaries,
  emptyProductRatingSummary,
  summarizeProductRatingDistribution,
  uniqueProductRatingProductIds,
  type ProductRatingAggregateRow,
  type ProductRatingDistribution,
  type ProductRatingDistributionAggregateRow,
  type ProductRatingDistributionRow,
  type ProductRatingGlobalOverview,
  type ProductRatingOverview,
  type ProductRatingPublicSummary,
  type ProductRatingSummary,
} from "@jovy/lib/jovy/product-ratings"
import { ProductRating } from "./models/product-rating"

const PRODUCT_RATING_TABLE = "jovy_product_rating"

/**
 * `context.manager` es el `SqlEntityManager` de MikroORM que inyecta Medusa.
 * Se tipa solo lo necesario para ejecutar SQL agregado parametrizado.
 */
type RatingSqlManager = {
  execute: (query: string, params?: unknown[]) => Promise<unknown>
}

export default class JovyProductRatingsModuleService extends MedusaService({
  JovyProductRating: ProductRating,
}) {
  /**
   * Resúmenes de un lote de productos en una sola consulta `GROUP BY`. Devuelve
   * una entrada por id único solicitado, en el orden de la solicitud, con
   * `average: null` y `count: 0` cuando no hay filas activas.
   */
  @InjectManager()
  async summarizeProductRatings(
    productIds: readonly string[],
    @MedusaContext() context: Context = {},
  ): Promise<ProductRatingSummary[]> {
    return await this.summarizeProductRatings_(
      uniqueProductRatingProductIds(productIds),
      context.manager as RatingSqlManager,
    )
  }

  /**
   * Resúmenes públicos por lote con distribución 1–5 en una sola consulta
   * agrupada por producto y estrella. Conserva el orden, elimina duplicados y
   * devuelve huecos explícitos con `average: null`, `count: 0`.
   */
  @InjectManager()
  async summarizeProductRatingsWithDistribution(
    productIds: readonly string[],
    @MedusaContext() context: Context = {},
  ): Promise<ProductRatingPublicSummary[]> {
    const ids = uniqueProductRatingProductIds(productIds)
    if (!ids.length) return []
    const manager = context.manager as RatingSqlManager
    const placeholders = ids.map(() => "?").join(", ")
    const rows = await manager.execute(
      `select "product_id", "rating", count(*) as "count" from "${PRODUCT_RATING_TABLE}" where "deleted_at" is null and "product_id" in (${placeholders}) group by "product_id", "rating"`,
      [...ids],
    )
    return buildProductRatingPublicSummaries(
      ids,
      Array.isArray(rows) ? (rows as ProductRatingDistributionAggregateRow[]) : [],
    )
  }

  /** Resumen de un solo producto; equivalente al lote de un elemento. */
  @InjectManager()
  async summarizeProductRating(
    productId: string,
    @MedusaContext() context: Context = {},
  ): Promise<ProductRatingSummary> {
    const [summary] = await this.summarizeProductRatings_(
      [productId],
      context.manager as RatingSqlManager,
    )
    return summary ?? emptyProductRatingSummary(productId)
  }

  /** Conteo de calificaciones activas por estrella (1–5) para un producto. */
  @InjectManager()
  async getProductRatingDistribution(
    productId: string,
    @MedusaContext() context: Context = {},
  ): Promise<ProductRatingDistribution> {
    return await this.getProductRatingDistribution_(
      productId,
      context.manager as RatingSqlManager,
    )
  }

  /** Promedio, total y distribución de las calificaciones activas de un producto. */
  @InjectManager()
  async summarizeProductRatingOverview(
    productId: string,
    @MedusaContext() context: Context = {},
  ): Promise<ProductRatingOverview> {
    return summarizeProductRatingDistribution(
      await this.getProductRatingDistribution_(
        productId,
        context.manager as RatingSqlManager,
      ),
    )
  }

  /** Promedio, total, distribución y productos distintos con calificaciones activas. */
  @InjectManager()
  async summarizeAllProductRatings(
    @MedusaContext() context: Context = {},
  ): Promise<ProductRatingGlobalOverview> {
    const manager = context.manager as RatingSqlManager
    const rows = await manager.execute(
      `select "rating", count(*) as "count", count(distinct "product_id") as "products_count" from "${PRODUCT_RATING_TABLE}" where "deleted_at" is null group by "rating"`,
    )
    const list = Array.isArray(rows)
      ? (rows as Array<ProductRatingDistributionRow & { products_count?: unknown }>)
      : []
    const numericProducts = Number(list[0]?.products_count)
    const productsCount = Number.isFinite(numericProducts) && numericProducts > 0
      ? Math.trunc(numericProducts)
      : 0
    return {
      ...summarizeProductRatingDistribution(buildProductRatingDistribution(list)),
      products_count: productsCount,
    }
  }

  private async getProductRatingDistribution_(
    productId: string,
    manager: RatingSqlManager,
  ): Promise<ProductRatingDistribution> {
    const rows = await manager.execute(
      `select "rating", count(*) as "count" from "${PRODUCT_RATING_TABLE}" where "deleted_at" is null and "product_id" = ? group by "rating"`,
      [productId],
    )
    return buildProductRatingDistribution(
      Array.isArray(rows) ? (rows as ProductRatingDistributionRow[]) : [],
    )
  }

  private async summarizeProductRatings_(
    productIds: readonly string[],
    manager: RatingSqlManager,
  ): Promise<ProductRatingSummary[]> {
    if (!productIds.length) return []
    const placeholders = productIds.map(() => "?").join(", ")
    const rows = await manager.execute(
      `select "product_id", avg("rating") as "average", count(*) as "count" from "${PRODUCT_RATING_TABLE}" where "deleted_at" is null and "product_id" in (${placeholders}) group by "product_id"`,
      [...productIds],
    )
    return buildProductRatingSummaries(
      productIds,
      Array.isArray(rows) ? (rows as ProductRatingAggregateRow[]) : [],
    )
  }
}
