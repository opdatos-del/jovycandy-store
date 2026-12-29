import path from "path"
import { moduleIntegrationTestRunner, TestDatabaseUtils } from "@medusajs/test-utils"
import { JOVY_PRODUCT_RATINGS_MODULE } from "@jovy/modules/jovy-product-ratings"
import { ProductRating } from "@jovy/modules/jovy-product-ratings/models/product-rating"
import JovyProductRatingsModuleService from "@jovy/modules/jovy-product-ratings/service"

jest.setTimeout(60_000)

const TEST_DATABASE = "medusa-jovy-product-ratings-integration"

moduleIntegrationTestRunner<JovyProductRatingsModuleService>({
  moduleName: JOVY_PRODUCT_RATINGS_MODULE,
  moduleModels: [ProductRating],
  resolve: "./src/modules/jovy-product-ratings",
  pathToMigrations: path.resolve(__dirname, "../migrations"),
  dbName: TEST_DATABASE,
  testSuite: ({ service }) => {
    beforeAll(async () => {
      // El runner migra la base de datos pero no la crea.
      await TestDatabaseUtils.dbTestUtilFactory().create(TEST_DATABASE)
    })

    afterAll(async () => {
      await TestDatabaseUtils.dbTestUtilFactory().shutdown(TEST_DATABASE)
    })

    async function rate(product_id: string, customer_id: string, rating: number) {
      return service.createJovyProductRatings({ product_id, customer_id, rating })
    }

    it("crea una calificación activa con id jpr_ y la lista", async () => {
      const created = await rate("prod_a", "cus_1", 5)

      expect(created.id).toMatch(/^jpr_/)
      expect(created).toMatchObject({ product_id: "prod_a", customer_id: "cus_1", rating: 5 })
      const [listed, count] = await service.listAndCountJovyProductRatings({ product_id: "prod_a" })
      expect(count).toBe(1)
      expect(listed[0]?.id).toBe(created.id)
    })

    it("permite cambiar la calificación activa del mismo cliente y producto", async () => {
      const created = await rate("prod_update", "cus_1", 3)
      const updated = await service.updateJovyProductRatings({ id: created.id, rating: 5 })

      expect(updated).toMatchObject({ id: created.id, rating: 5 })
      const active = await service.listJovyProductRatings({
        product_id: "prod_update",
        customer_id: "cus_1",
      })
      expect(active).toHaveLength(1)
      expect(active[0]?.rating).toBe(5)
    })

    it("impide dos calificaciones activas para el mismo producto y cliente", async () => {
      await rate("prod_unique", "cus_1", 4)
      await expect(rate("prod_unique", "cus_1", 5)).rejects.toThrow()
    })

    it("permite que clientes distintos califiquen el mismo producto y que un cliente califique varios", async () => {
      await rate("prod_shared", "cus_1", 4)
      await rate("prod_shared", "cus_2", 5)
      await rate("prod_shared", "cus_3", 3)
      await rate("prod_other", "cus_1", 2)

      expect(await service.listJovyProductRatings({ product_id: "prod_shared" })).toHaveLength(3)
      expect(
        await service.listJovyProductRatings({ product_id: "prod_other", customer_id: "cus_1" }),
      ).toHaveLength(1)
    })

    it("permite volver a calificar tras un borrado lógico sin duplicar la fila activa", async () => {
      const first = await rate("prod_restore", "cus_1", 2)
      await service.softDeleteJovyProductRatings(first.id)

      expect(await service.listJovyProductRatings({ product_id: "prod_restore" })).toHaveLength(0)
      expect(
        await service.listJovyProductRatings({ product_id: "prod_restore" }, { withDeleted: true }),
      ).toHaveLength(1)

      const second = await rate("prod_restore", "cus_1", 4)

      expect(second.id).not.toBe(first.id)
      const active = await service.listJovyProductRatings({ product_id: "prod_restore" })
      expect(active).toHaveLength(1)
      expect(active[0]).toMatchObject({ id: second.id, rating: 4 })
      expect(
        await service.listJovyProductRatings({ product_id: "prod_restore" }, { withDeleted: true }),
      ).toHaveLength(2)
    })

    it("rechaza valores fuera de la escala 1–5", async () => {
      // La fracción se rechaza en el esquema de entrada (Zod/dominio); la
      // columna `integer` de PostgreSQL redondearía una asignación 2.5 a 3.
      await expect(rate("prod_invalid_0", "cus_1", 0)).rejects.toThrow()
      await expect(rate("prod_invalid_6", "cus_1", 6)).rejects.toThrow()
      expect(await service.listJovyProductRatings({})).toHaveLength(0)
    })

    it("calcula resúmenes por lote con un decimal y excluye filas borradas", async () => {
      await rate("prod_a", "cus_1", 5)
      await rate("prod_a", "cus_2", 4)
      await rate("prod_a", "cus_3", 4)
      const removed = await rate("prod_a", "cus_4", 1)
      await service.softDeleteJovyProductRatings(removed.id)
      await rate("prod_b", "cus_1", 4)
      await rate("prod_b", "cus_2", 5)

      const summaries = await service.summarizeProductRatings([
        "prod_b",
        "prod_a",
        "prod_missing",
        "prod_a",
      ])
      expect(summaries).toEqual([
        { product_id: "prod_b", average: 4.5, count: 2 },
        { product_id: "prod_a", average: 4.3, count: 3 },
        { product_id: "prod_missing", average: null, count: 0 },
      ])
      expect(await service.summarizeProductRatings([])).toEqual([])
    })

    it("calcula resúmenes públicos con distribución por lote sin contar borrados", async () => {
      await rate("prod_public_a", "cus_1", 5)
      await rate("prod_public_a", "cus_2", 4)
      await rate("prod_public_a", "cus_3", 4)
      await rate("prod_public_b", "cus_1", 3)
      const removed = await rate("prod_public_a", "cus_4", 1)
      await service.softDeleteJovyProductRatings(removed.id)

      const summaries = await service.summarizeProductRatingsWithDistribution([
        "prod_public_b",
        "prod_public_a",
        "prod_public_missing",
        "prod_public_a",
      ])
      expect(summaries).toEqual([
        {
          product_id: "prod_public_b",
          average: 3,
          count: 1,
          distribution: { "1": 0, "2": 0, "3": 1, "4": 0, "5": 0 },
        },
        {
          product_id: "prod_public_a",
          average: 4.3,
          count: 3,
          distribution: { "1": 0, "2": 0, "3": 0, "4": 2, "5": 1 },
        },
        {
          product_id: "prod_public_missing",
          average: null,
          count: 0,
          distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
        },
      ])
      expect(await service.summarizeProductRatingsWithDistribution([])).toEqual([])
    })

    it("resume un solo producto y devuelve vacío cuando no tiene votos activos", async () => {
      await rate("prod_single", "cus_1", 4)
      await rate("prod_single", "cus_2", 5)

      expect(await service.summarizeProductRating("prod_single")).toEqual({
        product_id: "prod_single",
        average: 4.5,
        count: 2,
      })
      expect(await service.summarizeProductRating("prod_absent")).toEqual({
        product_id: "prod_absent",
        average: null,
        count: 0,
      })
    })

    it("calcula la distribución 1–5 por producto sin contar borrados", async () => {
      await rate("prod_dist", "cus_1", 5)
      await rate("prod_dist", "cus_2", 5)
      await rate("prod_dist", "cus_3", 3)
      const removed = await rate("prod_dist", "cus_4", 1)
      await service.softDeleteJovyProductRatings(removed.id)
      await rate("prod_dist_other", "cus_1", 2)

      expect(await service.getProductRatingDistribution("prod_dist")).toEqual({
        "1": 0,
        "2": 0,
        "3": 1,
        "4": 0,
        "5": 2,
      })
      expect(await service.getProductRatingDistribution("prod_dist_absent")).toEqual({
        "1": 0,
        "2": 0,
        "3": 0,
        "4": 0,
        "5": 0,
      })
    })

    it("calcula el resumen global con promedio y distribución de activas", async () => {
      await rate("prod_overview_a", "cus_1", 5)
      await rate("prod_overview_a", "cus_2", 4)
      await rate("prod_overview_b", "cus_1", 4)
      const removed = await rate("prod_overview_b", "cus_2", 1)
      await service.softDeleteJovyProductRatings(removed.id)

      expect(await service.summarizeAllProductRatings()).toEqual({
        average: 4.3,
        count: 3,
        products_count: 2,
        distribution: { "1": 0, "2": 0, "3": 0, "4": 2, "5": 1 },
      })
      expect(await service.summarizeProductRatingOverview("prod_overview_a")).toEqual({
        average: 4.5,
        count: 2,
        distribution: { "1": 0, "2": 0, "3": 0, "4": 1, "5": 1 },
      })
    })
  },
})
