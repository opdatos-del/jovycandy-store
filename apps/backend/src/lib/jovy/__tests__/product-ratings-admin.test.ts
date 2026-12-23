import {
  parseProductRatingDate,
  productRatingListFilters,
  productRatingListQuerySchema,
  productRatingSearchPattern,
} from "../product-ratings-admin"

describe("consulta administrativa de calificaciones", () => {
  it("aplica paginación por defecto y acepta filtros acotados", () => {
    expect(productRatingListQuerySchema.parse({})).toEqual({ limit: 20, offset: 0 })
    expect(
      productRatingListQuerySchema.parse({
        product_id: "prod_a",
        rating: "5",
        q: "ana",
        date_from: "2026-12-01",
        date_to: "2026-12-23",
        limit: "50",
        offset: "10",
      }),
    ).toEqual({
      product_id: "prod_a",
      rating: 5,
      q: "ana",
      date_from: "2026-12-01",
      date_to: "2026-12-23",
      limit: 50,
      offset: 10,
    })
  })

  it("rechaza páginas, rangos, fechas y parámetros desconocidos", () => {
    const invalid = [
      { limit: "25" },
      { limit: "0" },
      { offset: "-1" },
      { rating: "0" },
      { rating: "6" },
      { rating: "4.5" },
      { product_id: "producto" },
      { q: "x".repeat(101) },
      { date_from: "2026-02-31" },
      { date_to: "ayer" },
      { date_from: "2026-12-23", date_to: "2026-12-01" },
      { email: "ana@example.test" },
    ]
    for (const query of invalid) {
      expect(productRatingListQuerySchema.safeParse(query).success).toBe(false)
    }
  })

  it("parsea fechas calendario UTC y timestamps ISO sin tolerar formatos laxos", () => {
    expect(parseProductRatingDate("2026-12-23")?.toISOString()).toBe("2026-12-23T00:00:00.000Z")
    expect(parseProductRatingDate("2026-12-23T18:30:00.000Z")?.toISOString()).toBe(
      "2026-12-23T18:30:00.000Z",
    )
    for (const invalid of ["23/12/2026", "2026-02-31", "2026-12-23 10:00", "ayer"]) {
      expect(parseProductRatingDate(invalid)).toBeNull()
    }
  })

  it("escapa comodines de LIKE en la búsqueda", () => {
    expect(productRatingSearchPattern("100%_x\\y")).toBe("%100\\%\\_x\\\\y%")
  })
})

describe("filtros del módulo", () => {
  it("traduce columnas propias y rango de fechas", () => {
    const filters = productRatingListFilters({
      product_id: "prod_a",
      rating: 4,
      date_from: "2026-12-01",
      date_to: "2026-12-23",
    })
    expect(filters).toMatchObject({
      product_id: "prod_a",
      rating: 4,
      created_at: {
        $gte: new Date("2026-12-01T00:00:00.000Z"),
        $lte: new Date("2026-12-23T23:59:59.999Z"),
      },
    })
  })

  it("combina búsqueda de producto y cliente con OR y deduplica IDs", () => {
    expect(
      productRatingListFilters(
        {},
        { productIds: ["prod_a", "prod_a"], customerIds: ["cus_1", "cus_1"] },
      ),
    ).toEqual({
      $or: [{ product_id: ["prod_a"] }, { customer_id: ["cus_1"] }],
    })
    expect(
      productRatingListFilters({}, { productIds: ["prod_a"], customerIds: [] }),
    ).toEqual({ product_id: ["prod_a"] })
    expect(
      productRatingListFilters({}, { productIds: [], customerIds: ["cus_1"] }),
    ).toEqual({ customer_id: ["cus_1"] })
    expect(productRatingListFilters({}, { productIds: [], customerIds: [] })).toBeNull()
  })

  it("respeta el filtro explícito de producto al combinar con la búsqueda", () => {
    expect(
      productRatingListFilters(
        { product_id: "prod_a" },
        { productIds: ["prod_a"], customerIds: ["cus_1"] },
      ),
    ).toEqual({ product_id: "prod_a" })

    expect(
      productRatingListFilters(
        { product_id: "prod_a" },
        { productIds: ["prod_other"], customerIds: ["cus_1"] },
      ),
    ).toEqual({ product_id: "prod_a", customer_id: ["cus_1"] })

    expect(
      productRatingListFilters(
        { product_id: "prod_a" },
        { productIds: [], customerIds: [] },
      ),
    ).toBeNull()
  })
})
