import { MedusaError } from "@medusajs/framework/utils"
import middlewares from "@jovy/api/middlewares"
import { resolveVisibleProductIds } from "@jovy/lib/jovy/product-visibility"
import { JOVY_PRODUCT_RATINGS_MODULE } from "@jovy/modules/jovy-product-ratings"
import { mutateProductRating } from "@jovy/workflows/jovy-product-ratings/ratings"
import {
  ProductRatingInput,
  productRatingMiddlewares,
} from "../middlewares"
import { GET as getSummaries, POST as postRating } from "../route"
import { GET as getMyRating } from "../me/route"

jest.mock("@jovy/lib/jovy/product-visibility", () => ({
  resolveVisibleProductIds: jest.fn(),
}))
jest.mock("@jovy/workflows/jovy-product-ratings/ratings", () => ({
  mutateProductRating: jest.fn(),
}))

const mockResolveVisible = resolveVisibleProductIds as jest.MockedFunction<typeof resolveVisibleProductIds>
const mockMutateProductRating = mutateProductRating as jest.MockedFunction<typeof mutateProductRating>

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

function fakeRequest(service: Record<string, jest.Mock>, overrides: Record<string, unknown> = {}) {
  return {
    query: {},
    publishable_key_context: { sales_channel_ids: ["sc_1"] },
    auth_context: { actor_id: "cus_1" },
    scope: {
      resolve: (key: string) => {
        if (key === JOVY_PRODUCT_RATINGS_MODULE) return service
        throw new Error(`dependencia inesperada: ${key}`)
      },
    },
    ...overrides,
  }
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe("GET /store/jovy/product-ratings", () => {
  it("valida product_ids, formato y máximo de 50", async () => {
    const service = { summarizeProductRatingsWithDistribution: jest.fn() }
    const invalidQueries = [
      {},
      { product_ids: "" },
      { product_ids: "producto_invalido" },
      { product_ids: "prod_a," },
      { product_ids: Array.from({ length: 51 }, (_, index) => `prod_${index}`).join(",") },
    ]

    for (const query of invalidQueries) {
      const response = fakeResponse()
      await getSummaries(
        fakeRequest(service, { query }) as never,
        response as never,
      )
      expect(response.statusCode).toBe(400)
    }
    expect(mockResolveVisible).not.toHaveBeenCalled()
    expect(service.summarizeProductRatingsWithDistribution).not.toHaveBeenCalled()
  })

  it("devuelve solo resúmenes de productos visibles en el orden solicitado", async () => {
    const service = {
      summarizeProductRatingsWithDistribution: jest.fn(async (ids: string[]) =>
        ids.map((product_id) => ({
          product_id,
          average: 4.3,
          count: 3,
          distribution: { "1": 0, "2": 0, "3": 0, "4": 2, "5": 1 },
        })),
      ),
    }
    mockResolveVisible.mockResolvedValue(new Set(["prod_a"]))
    const response = fakeResponse()

    await getSummaries(
      fakeRequest(service, { query: { product_ids: "prod_b, prod_a, prod_b" } }) as never,
      response as never,
    )

    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({
      summaries: [
        {
          product_id: "prod_a",
          average: 4.3,
          count: 3,
          distribution: { "1": 0, "2": 0, "3": 0, "4": 2, "5": 1 },
        },
      ],
    })
    expect(mockResolveVisible).toHaveBeenCalledWith(
      expect.anything(),
      ["sc_1"],
      ["prod_b", "prod_a"],
    )
    expect(service.summarizeProductRatingsWithDistribution).toHaveBeenCalledWith(["prod_a"])
  })

  it("no consulta el módulo si ningún producto es visible", async () => {
    const service = { summarizeProductRatingsWithDistribution: jest.fn() }
    mockResolveVisible.mockResolvedValue(new Set())
    const response = fakeResponse()

    await getSummaries(
      fakeRequest(service, { query: { product_ids: "prod_a" } }) as never,
      response as never,
    )

    expect(response.body).toEqual({ summaries: [] })
    expect(service.summarizeProductRatingsWithDistribution).not.toHaveBeenCalled()
  })
})

describe("GET /store/jovy/product-ratings/me", () => {
  it("rechaza un product_id inválido con 400", async () => {
    const service = { listJovyProductRatings: jest.fn() }
    const response = fakeResponse()

    await getMyRating(
      fakeRequest(service, { query: { product_id: "producto" } }) as never,
      response as never,
    )

    expect(response.statusCode).toBe(400)
    expect(mockResolveVisible).not.toHaveBeenCalled()
  })

  it("responde 404 sin revelar existencia cuando el producto no es visible", async () => {
    const service = { listJovyProductRatings: jest.fn() }
    mockResolveVisible.mockResolvedValue(new Set())

    await expect(
      getMyRating(
        fakeRequest(service, { query: { product_id: "prod_hidden" } }) as never,
        fakeResponse() as never,
      ),
    ).rejects.toThrow(MedusaError)
    expect(service.listJovyProductRatings).not.toHaveBeenCalled()
  })

  it("devuelve null cuando el cliente aún no ha calificado", async () => {
    const service = { listJovyProductRatings: jest.fn(async () => []) }
    mockResolveVisible.mockResolvedValue(new Set(["prod_a"]))
    const response = fakeResponse()

    await getMyRating(
      fakeRequest(service, { query: { product_id: "prod_a", customer_id: "cus_otro" } }) as never,
      response as never,
    )

    expect(response.body).toEqual({ product_id: "prod_a", rating: null })
    expect(service.listJovyProductRatings).toHaveBeenCalledWith(
      { product_id: "prod_a", customer_id: "cus_1" },
      { take: 1 },
    )
  })

  it("devuelve la calificación activa del cliente autenticado", async () => {
    const service = { listJovyProductRatings: jest.fn(async () => [{ id: "jpr_1", rating: 4 }]) }
    mockResolveVisible.mockResolvedValue(new Set(["prod_a"]))
    const response = fakeResponse()

    await getMyRating(
      fakeRequest(service, { query: { product_id: "prod_a" } }) as never,
      response as never,
    )

    expect(response.body).toEqual({ product_id: "prod_a", rating: 4 })
  })
})

describe("POST /store/jovy/product-ratings", () => {
  it("envía al workflow el actor autenticado, los canales y el cuerpo validado", async () => {
    const result = {
      rating: { product_id: "prod_a", value: 5 },
      summary: { product_id: "prod_a", average: 4.5, count: 2 },
    }
    const run = jest.fn(async () => ({ result }))
    mockMutateProductRating.mockReturnValue({ run } as never)
    const mutation = { action: "rate", product_id: "prod_a", rating: 5 } as const
    const response = fakeResponse()

    await postRating(
      fakeRequest({}, {
        validatedBody: mutation,
        body: { ...mutation, customer_id: "cus_falso" },
      }) as never,
      response as never,
    )

    expect(run).toHaveBeenCalledWith({
      input: { customerId: "cus_1", channelIds: ["sc_1"], mutation },
    })
    expect(response.body).toEqual(result)
  })
})

describe("esquema estricto de calificaciones", () => {
  it("acepta enteros de 1 a 5 y la acción clear", () => {
    for (let rating = 1; rating <= 5; rating += 1) {
      expect(ProductRatingInput.safeParse({ action: "rate", product_id: "prod_a", rating }).success).toBe(true)
    }
    expect(ProductRatingInput.safeParse({ action: "clear", product_id: "prod_a" }).success).toBe(true)
  })

  it("rechaza rangos inválidos, fracciones, texto y campos desconocidos", () => {
    const invalid = [
      { action: "rate", product_id: "prod_a", rating: 0 },
      { action: "rate", product_id: "prod_a", rating: 6 },
      { action: "rate", product_id: "prod_a", rating: 2.5 },
      { action: "rate", product_id: "prod_a", rating: "5" },
      { action: "rate", product_id: "prod_a" },
      { action: "rate", product_id: "prod_a", rating: 5, comment: "no permitido" },
      { action: "rate", product_id: "prod_a", rating: 5, customer_id: "cus_otro" },
      { action: "clear", product_id: "prod_a", rating: 5 },
      { action: "delete", product_id: "prod_a" },
      { action: "rate", product_id: "not-a-product", rating: 5 },
    ]
    for (const input of invalid) {
      expect(ProductRatingInput.safeParse(input).success).toBe(false)
    }
  })

  it("registra autenticación y validación de cuerpo en las rutas privadas", () => {
    expect(productRatingMiddlewares).toEqual([
      expect.objectContaining({ matcher: "/store/jovy/product-ratings/me", methods: ["GET"] }),
      expect.objectContaining({ matcher: "/store/jovy/product-ratings", methods: ["POST"] }),
      expect.objectContaining({ matcher: "/store/jovy/product-ratings", methods: ["POST"] }),
    ])
    for (const route of productRatingMiddlewares) {
      expect(route.middlewares?.length).toBeGreaterThan(0)
    }
    const registered = middlewares.routes ?? []
    expect(registered.some((route) =>
      route.matcher === "/store/jovy/product-ratings/me" && route.methods?.includes("GET"),
    )).toBe(true)
    expect(registered.filter((route) =>
      route.matcher === "/store/jovy/product-ratings" && route.methods?.includes("POST"),
    )).toHaveLength(2)
  })
})
