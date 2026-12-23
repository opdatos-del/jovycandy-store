import { Modules } from "@medusajs/framework/utils"
import { JOVY_PRODUCT_RATINGS_MODULE } from "@jovy/modules/jovy-product-ratings"
import { DELETE as deleteRating } from "../[id]/route"
import { GET as listRatings } from "../route"

type FakeResponse = {
  statusCode: number
  body: unknown
  status: (code: number) => FakeResponse
  json: (body: unknown) => FakeResponse
}

function fakeResponse(): FakeResponse {
  const response: FakeResponse = {
    statusCode: 200,
    body: undefined,
    status(code) {
      response.statusCode = code
      return response
    },
    json(body) {
      response.body = body
      return response
    },
  }
  return response
}

const ratingRow = {
  id: "jpr_1",
  product_id: "prod_a",
  customer_id: "cus_1",
  rating: 5,
  created_at: new Date("2026-12-23T18:00:00.000Z"),
  updated_at: new Date("2026-12-23T19:00:00.000Z"),
}

const summary = {
  average: 4.5,
  count: 12,
  products_count: 9,
  distribution: { "1": 1, "2": 0, "3": 1, "4": 2, "5": 8 },
}

const overview = {
  average: 4.5,
  count: 12,
  distribution: { "1": 1, "2": 0, "3": 1, "4": 2, "5": 8 },
}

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

function setup(overrides: Record<string, unknown> = {}) {
  const ratingService = {
    listAndCountJovyProductRatings: jest.fn(
      async (
        _filters?: Record<string, unknown>,
        _config?: Record<string, unknown>,
      ): Promise<[typeof ratingRow[], number]> => [[ratingRow], 1],
    ),
    summarizeAllProductRatings: jest.fn(async () => summary),
    summarizeProductRatingOverview: jest.fn(async () => overview),
    listJovyProductRatings: jest.fn(async () => [ratingRow]),
    softDeleteJovyProductRatings: jest.fn(async () => undefined),
    ...(overrides.ratingService as Record<string, jest.Mock> | undefined),
  }
  const productService = {
    listProducts: jest.fn(
      async (
        _filters?: Record<string, unknown>,
        _config?: Record<string, unknown>,
      ): Promise<ProductSummary[]> => [
        {
          id: "prod_a",
          title: "Aros Neón",
          handle: "jovy-aros-neon",
          thumbnail: null,
        },
      ],
    ),
    ...(overrides.productService as Record<string, jest.Mock> | undefined),
  }
  const customerService = {
    listCustomers: jest.fn(
      async (
        _filters?: Record<string, unknown>,
        _config?: Record<string, unknown>,
      ): Promise<CustomerSummary[]> => [
        {
          id: "cus_1",
          email: "cliente@ejemplo.mx",
          first_name: "Ana",
          last_name: "Pérez",
        },
      ],
    ),
    ...(overrides.customerService as Record<string, jest.Mock> | undefined),
  }
  const request = {
    query: {},
    params: {},
    scope: {
      resolve: (key: string) => {
        if (key === JOVY_PRODUCT_RATINGS_MODULE) return ratingService
        if (key === Modules.PRODUCT) return productService
        if (key === Modules.CUSTOMER) return customerService
        throw new Error(`registro no simulado: ${key}`)
      },
    },
    ...overrides,
  }
  return { request, ratingService, productService, customerService }
}

describe("GET /admin/jovy/product-ratings", () => {
  it("pagina con valores por defecto y enriquece producto y cliente", async () => {
    const { request, ratingService, productService, customerService } = setup()
    const response = fakeResponse()

    await listRatings(request as never, response as never)

    expect(response.statusCode).toBe(200)
    expect(ratingService.listAndCountJovyProductRatings).toHaveBeenCalledWith(
      {},
      { take: 20, skip: 0, order: { created_at: "DESC", id: "DESC" } },
    )
    expect(ratingService.summarizeAllProductRatings).toHaveBeenCalledTimes(1)
    expect(productService.listProducts).toHaveBeenCalledWith(
      { id: ["prod_a"] },
      { take: 1, select: ["id", "title", "handle", "thumbnail"] },
    )
    expect(customerService.listCustomers).toHaveBeenCalledWith(
      { id: ["cus_1"] },
      { take: 1, select: ["id", "email", "first_name", "last_name"] },
    )
    expect(response.body).toEqual({
      ratings: [
        {
          id: "jpr_1",
          product_id: "prod_a",
          product: {
            id: "prod_a",
            title: "Aros Neón",
            handle: "jovy-aros-neon",
            thumbnail: null,
          },
          product_missing: false,
          customer: {
            id: "cus_1",
            email: "cliente@ejemplo.mx",
            first_name: "Ana",
            last_name: "Pérez",
          },
          rating: 5,
          created_at: "2026-12-23T18:00:00.000Z",
          updated_at: "2026-12-23T19:00:00.000Z",
        },
      ],
      count: 1,
      limit: 20,
      offset: 0,
      summary,
    })
  })

  it("marca producto ausente y conserva el id del cliente cuando ya no existen", async () => {
    const { request } = setup({
      productService: { listProducts: jest.fn(async () => []) },
      customerService: { listCustomers: jest.fn(async () => []) },
    })
    const response = fakeResponse()

    await listRatings(request as never, response as never)

    expect(response.body).toMatchObject({
      ratings: [
        {
          product: null,
          product_missing: true,
          customer: { id: "cus_1", email: null, first_name: null, last_name: null },
        },
      ],
    })
  })

  it("traduce producto, estrellas, fechas y paginación al módulo", async () => {
    const { request, ratingService, productService, customerService } = setup({
      ratingService: {
        listAndCountJovyProductRatings: jest.fn(async () => [[], 0]),
      },
    })
    const response = fakeResponse()

    await listRatings(
      {
        ...request,
        query: {
          product_id: "prod_a",
          rating: "4",
          date_from: "2026-12-01",
          date_to: "2026-12-23",
          limit: "50",
          offset: "10",
        },
      } as never,
      response as never,
    )

    const [filters, config] = ratingService.listAndCountJovyProductRatings.mock.calls[0] as [
      Record<string, unknown>,
      Record<string, unknown>,
    ]
    expect(filters).toMatchObject({
      product_id: "prod_a",
      rating: 4,
      created_at: {
        $gte: new Date("2026-12-01T00:00:00.000Z"),
        $lte: new Date("2026-12-23T23:59:59.999Z"),
      },
    })
    expect(config).toEqual({
      take: 50,
      skip: 10,
      order: { created_at: "DESC", id: "DESC" },
    })
    expect(productService.listProducts).not.toHaveBeenCalled()
    expect(customerService.listCustomers).not.toHaveBeenCalled()
    expect(response.body).toEqual({
      ratings: [],
      count: 0,
      limit: 50,
      offset: 10,
      summary,
      product_summary: { product_id: "prod_a", ...overview },
    })
  })

  it("busca por producto y cliente y combina los IDs con OR", async () => {
    const { request, ratingService, productService, customerService } = setup({
      ratingService: {
        listAndCountJovyProductRatings: jest.fn(async () => [[], 0]),
      },
    })
    productService.listProducts.mockResolvedValue([{ id: "prod_a" }])
    customerService.listCustomers.mockResolvedValue([{ id: "cus_1" }])
    const response = fakeResponse()

    await listRatings(
      { ...request, query: { q: "ana%_" } } as never,
      response as never,
    )

    expect(productService.listProducts).toHaveBeenCalledWith(
      {
        $or: [
          { title: { $ilike: "%ana\\%\\_%" } },
          { handle: { $ilike: "%ana\\%\\_%" } },
        ],
      },
      { take: 500, select: ["id"] },
    )
    expect(customerService.listCustomers).toHaveBeenCalledWith(
      {
        $or: [
          { email: { $ilike: "%ana\\%\\_%" } },
          { first_name: { $ilike: "%ana\\%\\_%" } },
          { last_name: { $ilike: "%ana\\%\\_%" } },
        ],
      },
      { take: 500, select: ["id"] },
    )
    expect(ratingService.listAndCountJovyProductRatings).toHaveBeenCalledWith(
      { $or: [{ product_id: ["prod_a"] }, { customer_id: ["cus_1"] }] },
      { take: 20, skip: 0, order: { created_at: "DESC", id: "DESC" } },
    )
    expect(response.body).toMatchObject({ ratings: [], count: 0 })
  })

  it("no consulta el módulo cuando la búsqueda no coincide con nada, pero conserva el resumen", async () => {
    const { request, ratingService, productService, customerService } = setup({
      ratingService: {
        listAndCountJovyProductRatings: jest.fn(),
      },
    })
    productService.listProducts.mockResolvedValue([])
    customerService.listCustomers.mockResolvedValue([])
    const response = fakeResponse()

    await listRatings({ ...request, query: { q: "inexistente" } } as never, response as never)

    expect(ratingService.listAndCountJovyProductRatings).not.toHaveBeenCalled()
    expect(ratingService.summarizeAllProductRatings).toHaveBeenCalledTimes(1)
    expect(response.body).toEqual({
      ratings: [],
      count: 0,
      limit: 20,
      offset: 0,
      summary,
    })
  })

  it("rechaza filtros inválidos sin consultar servicios", async () => {
    const invalidQueries = [
      { limit: "25" },
      { rating: "6" },
      { product_id: "producto" },
      { date_from: "2026-02-31" },
      { date_from: "2026-12-23", date_to: "2026-12-01" },
      { email: "ana@example.test" },
    ]
    for (const query of invalidQueries) {
      const { request, ratingService, productService, customerService } = setup()
      const response = fakeResponse()

      await listRatings({ ...request, query } as never, response as never)

      expect(response.statusCode).toBe(400)
      expect(response.body).toMatchObject({ message: "Los filtros no son válidos" })
      expect(ratingService.listAndCountJovyProductRatings).not.toHaveBeenCalled()
      expect(productService.listProducts).not.toHaveBeenCalled()
      expect(customerService.listCustomers).not.toHaveBeenCalled()
    }
  })
})

describe("DELETE /admin/jovy/product-ratings/:id", () => {
  it("borra lógicamente una calificación activa", async () => {
    const { request, ratingService } = setup()
    const response = fakeResponse()

    await deleteRating(
      { ...request, params: { id: "jpr_1" } } as never,
      response as never,
    )

    expect(ratingService.listJovyProductRatings).toHaveBeenCalledWith({ id: "jpr_1" }, { take: 1 })
    expect(ratingService.softDeleteJovyProductRatings).toHaveBeenCalledWith("jpr_1")
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ id: "jpr_1", deleted: true })
  })

  it("responde 404 si no existe, ya estaba borrada o el id es inválido", async () => {
    for (const [id, listResult] of [
      ["jpr_1", []],
      ["jpr_inexistente", []],
      ["no-es-un-id", [ratingRow]],
    ] as const) {
      const { request, ratingService } = setup({
        ratingService: {
          listJovyProductRatings: jest.fn(async () => listResult),
        },
      })
      const response = fakeResponse()

      await deleteRating({ ...request, params: { id } } as never, response as never)

      expect(response.statusCode).toBe(404)
      expect(response.body).toEqual({ message: "Calificación no encontrada" })
      expect(ratingService.softDeleteJovyProductRatings).not.toHaveBeenCalled()
      if (id === "no-es-un-id") expect(ratingService.listJovyProductRatings).not.toHaveBeenCalled()
    }
  })
})
