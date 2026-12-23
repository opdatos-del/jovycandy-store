import {
  PRODUCT_RATING_MAX,
  PRODUCT_RATING_MIN,
  buildProductRatingDistribution,
  buildProductRatingPublicSummaries,
  buildProductRatingSummaries,
  emptyProductRatingDistribution,
  isValidProductRating,
  roundProductRatingAverage,
  summarizeProductRatingDistribution,
  toProductRatingSummary,
  uniqueProductRatingProductIds,
} from "@jovy/lib/jovy/product-ratings"

describe("escala de calificaciones", () => {
  it("acepta solo enteros de 1 a 5", () => {
    for (let value = PRODUCT_RATING_MIN; value <= PRODUCT_RATING_MAX; value += 1) {
      expect(isValidProductRating(value)).toBe(true)
    }
    for (const invalid of [0, 6, -1, 1.5, 4.9, "5", null, undefined, Number.NaN]) {
      expect(isValidProductRating(invalid)).toBe(false)
    }
  })
})

describe("promedio y resumen", () => {
  it("redondea a un decimal y acepta valores numéricos de PostgreSQL", () => {
    expect(roundProductRatingAverage(4.3333333)).toBe(4.3)
    expect(roundProductRatingAverage(4.25)).toBe(4.3)
    expect(roundProductRatingAverage(4.24)).toBe(4.2)
    expect(roundProductRatingAverage(4.5)).toBe(4.5)
    expect(roundProductRatingAverage("4.3333333333")).toBe(4.3)
    expect(roundProductRatingAverage("5")).toBe(5)
  })

  it("devuelve null cuando no hay un valor numérico válido", () => {
    expect(roundProductRatingAverage(null)).toBeNull()
    expect(roundProductRatingAverage(undefined)).toBeNull()
    expect(roundProductRatingAverage("")).toBeNull()
    expect(roundProductRatingAverage("no-numero")).toBeNull()
    expect(roundProductRatingAverage(Number.POSITIVE_INFINITY)).toBeNull()
  })

  it("normaliza conteos de texto y representa un producto sin votos", () => {
    expect(toProductRatingSummary({ product_id: "prod_a", average: "4.3333333333", count: "3" })).toEqual({
      product_id: "prod_a",
      average: 4.3,
      count: 3,
    })
    expect(toProductRatingSummary({ product_id: "prod_b", average: null, count: "0" })).toEqual({
      product_id: "prod_b",
      average: null,
      count: 0,
    })
    expect(toProductRatingSummary({ product_id: "prod_c", count: "invalido" })).toEqual({
      product_id: "prod_c",
      average: null,
      count: 0,
    })
  })

  it("arma el lote en el orden solicitado, sin duplicados y con huecos explícitos", () => {
    const summaries = buildProductRatingSummaries(["prod_b", "prod_a", "prod_missing", "prod_a"], [
      { product_id: "prod_a", average: "4.3333333333", count: "3" },
      { product_id: "prod_b", average: "4.5", count: "2" },
    ])
    expect(summaries).toEqual([
      { product_id: "prod_b", average: 4.5, count: 2 },
      { product_id: "prod_a", average: 4.3, count: 3 },
      { product_id: "prod_missing", average: null, count: 0 },
    ])
  })

  it("deduplica ids conservando la primera aparición", () => {
    expect(uniqueProductRatingProductIds(["prod_a", "prod_b", "prod_a"])).toEqual(["prod_a", "prod_b"])
  })

  it("arma resúmenes públicos con distribución y huecos explícitos", () => {
    const summaries = buildProductRatingPublicSummaries(
      ["prod_b", "prod_a", "prod_missing", "prod_a"],
      [
        { product_id: "prod_a", rating: 5, count: "1" },
        { product_id: "prod_a", rating: 4, count: "2" },
        { product_id: "prod_b", rating: 3, count: "1" },
        { product_id: "prod_a", rating: 9, count: "4" },
        { rating: 5, count: "1" },
      ],
    )
    expect(summaries).toEqual([
      {
        product_id: "prod_b",
        average: 3,
        count: 1,
        distribution: { "1": 0, "2": 0, "3": 1, "4": 0, "5": 0 },
      },
      {
        product_id: "prod_a",
        average: 4.3,
        count: 3,
        distribution: { "1": 0, "2": 0, "3": 0, "4": 2, "5": 1 },
      },
      {
        product_id: "prod_missing",
        average: null,
        count: 0,
        distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
      },
    ])
  })
})

describe("resumen global", () => {
  it("calcula promedio ponderado, conteo y conserva la distribución", () => {
    const distribution = { "1": 0, "2": 1, "3": 0, "4": 2, "5": 1 }
    expect(summarizeProductRatingDistribution(distribution)).toEqual({
      average: 3.8,
      count: 4,
      distribution,
    })
    expect(
      summarizeProductRatingDistribution({ "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 }),
    ).toEqual({
      average: null,
      count: 0,
      distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
    })
  })
})

describe("distribución", () => {
  it("siempre devuelve las cinco estrellas, con ceros donde no hay votos", () => {
    expect(emptyProductRatingDistribution()).toEqual({ "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 })
    expect(
      buildProductRatingDistribution([
        { rating: 5, count: "2" },
        { rating: "3", count: "1" },
        { rating: 1, count: "0" },
        { rating: 9, count: "4" },
        { rating: 2, count: "invalido" },
      ]),
    ).toEqual({ "1": 0, "2": 0, "3": 1, "4": 0, "5": 2 })
  })
})
