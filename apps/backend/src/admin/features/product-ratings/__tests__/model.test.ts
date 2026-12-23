import {
  customerPrimaryLabel,
  customerSecondaryLabel,
  distributionRows,
  formatRatingAverage,
  formatRatingDateTime,
  hasActiveProductRatingFilters,
  normalizeProductRatingPageSize,
  paginationItems,
  productIdFromSearch,
  productRatingListParams,
  productSecondaryLabel,
  productTitle,
  type ProductRatingCustomer,
  type ProductRatingDistribution,
  type ProductRatingRow,
} from "../model"

const customer: ProductRatingCustomer = {
  id: "cus_1",
  email: "ana@example.test",
  first_name: "Ana",
  last_name: "Pérez",
}

const row: ProductRatingRow = {
  id: "jpr_1",
  product_id: "prod_a",
  product: { id: "prod_a", title: "Aros Neón", handle: "jovy-aros-neon", thumbnail: null },
  product_missing: false,
  customer,
  rating: 5,
  created_at: "2026-12-23T18:00:00.000Z",
  updated_at: "2026-12-23T19:00:00.000Z",
}

describe("modelo de calificaciones del Admin", () => {
  it("normaliza tamaños de página y descarta valores ajenos", () => {
    expect(normalizeProductRatingPageSize(10)).toBe(10)
    expect(normalizeProductRatingPageSize(20)).toBe(20)
    expect(normalizeProductRatingPageSize(50)).toBe(50)
    expect(normalizeProductRatingPageSize(25)).toBe(20)
    expect(normalizeProductRatingPageSize(undefined)).toBe(20)
  })

  it("construye query params con filtros normalizados y paginación", () => {
    expect(productRatingListParams({})).toBe("limit=20&offset=0")
    expect(
      productRatingListParams({
        productId: " prod_a ",
        rating: "5",
        q: "  ana  ",
        dateFrom: "2026-12-01",
        dateTo: "2026-12-23",
        limit: 50,
        offset: 20,
      }),
    ).toBe(
      "product_id=prod_a&rating=5&q=ana&date_from=2026-12-01&date_to=2026-12-23&limit=50&offset=20",
    )
    expect(productRatingListParams({ rating: "6" })).toBe("limit=20&offset=0")
    expect(productRatingListParams({ limit: 25, offset: -5 })).toBe("limit=20&offset=0")
  })

  it("lee product_id válido de la URL e ignora valores inválidos", () => {
    expect(productIdFromSearch("?product_id=prod_a")).toBe("prod_a")
    expect(productIdFromSearch("?product_id=prod_a&limit=10")).toBe("prod_a")
    expect(productIdFromSearch("?product_id=producto")).toBe("")
    expect(productIdFromSearch("?limit=10")).toBe("")
  })

  it("formatea promedio y fechas sin romperse con valores inválidos", () => {
    expect(formatRatingAverage(4.5)).toBe("4.5")
    expect(formatRatingAverage(4)).toBe("4.0")
    expect(formatRatingAverage(null)).toBe("—")
    expect(formatRatingAverage(Number.NaN)).toBe("—")
    expect(formatRatingDateTime("2026-12-23T18:00:00.000Z")).toMatch(/2026/)
    expect(formatRatingDateTime("no-es-fecha")).toBe("—")
    expect(formatRatingDateTime(null)).toBe("—")
  })

  it("compone etiquetas de cliente y producto con datos parciales", () => {
    expect(customerPrimaryLabel(customer)).toBe("Ana Pérez")
    expect(customerSecondaryLabel(customer)).toBe("ana@example.test")
    expect(customerPrimaryLabel({ ...customer, first_name: null, last_name: null })).toBe(
      "ana@example.test",
    )
    expect(
      customerSecondaryLabel({ ...customer, first_name: null, last_name: null }),
    ).toBeNull()
    expect(customerPrimaryLabel({ id: "cus_sin_datos", email: null, first_name: null, last_name: null })).toBe(
      "cus_sin_datos",
    )
    expect(productTitle(row)).toBe("Aros Neón")
    expect(productSecondaryLabel(row)).toBe("jovy-aros-neon")
    const missing: ProductRatingRow = {
      ...row,
      product: null,
      product_missing: true,
    }
    expect(productTitle(missing)).toBe("prod_a")
    expect(productSecondaryLabel(missing)).toBe("prod_a")
  })

  it("ordena la distribución 5→1 con porcentajes del total", () => {
    const distribution: ProductRatingDistribution = { "1": 1, "2": 0, "3": 1, "4": 2, "5": 6 }
    expect(distributionRows(distribution)).toEqual([
      { key: "5", rating: 5, count: 6, percent: 60 },
      { key: "4", rating: 4, count: 2, percent: 20 },
      { key: "3", rating: 3, count: 1, percent: 10 },
      { key: "2", rating: 2, count: 0, percent: 0 },
      { key: "1", rating: 1, count: 1, percent: 10 },
    ])
    expect(distributionRows({ "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 })).toEqual([
      { key: "5", rating: 5, count: 0, percent: 0 },
      { key: "4", rating: 4, count: 0, percent: 0 },
      { key: "3", rating: 3, count: 0, percent: 0 },
      { key: "2", rating: 2, count: 0, percent: 0 },
      { key: "1", rating: 1, count: 0, percent: 0 },
    ])
  })

  it("detecta filtros activos y genera paginación compacta", () => {
    expect(
      hasActiveProductRatingFilters({ productId: "", rating: "", q: " ", dateFrom: "", dateTo: "" }),
    ).toBe(false)
    expect(
      hasActiveProductRatingFilters({ productId: "prod_a", rating: "", q: "", dateFrom: "", dateTo: "" }),
    ).toBe(true)
    expect(paginationItems(1, 1)).toEqual([1])
    expect(paginationItems(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10])
    expect(paginationItems(0, 0)).toEqual([1])
  })
})
