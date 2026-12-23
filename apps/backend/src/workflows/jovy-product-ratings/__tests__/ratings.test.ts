import { resolveVisibleProductIds } from "@jovy/lib/jovy/product-visibility"
import {
  applyProductRatingMutation,
  mutateVisibleProductRating,
} from "../ratings"

jest.mock("@jovy/lib/jovy/product-visibility", () => ({
  resolveVisibleProductIds: jest.fn(),
}))

const mockResolveVisible = resolveVisibleProductIds as jest.MockedFunction<typeof resolveVisibleProductIds>

const summary = { product_id: "prod_a", average: 4.5, count: 2 }

function makeService(overrides: Record<string, jest.Mock> = {}) {
  return {
    listJovyProductRatings: jest.fn(async () => []),
    createJovyProductRatings: jest.fn(async () => ({ id: "jpr_1", rating: 5 })),
    updateJovyProductRatings: jest.fn(async () => ({ id: "jpr_1", rating: 4 })),
    softDeleteJovyProductRatings: jest.fn(async () => undefined),
    summarizeProductRating: jest.fn(async () => summary),
    ...overrides,
  }
}

function makeLocking() {
  const calls: string[] = []
  return {
    calls,
    execute: async <T>(key: string, job: () => Promise<T>): Promise<T> => {
      calls.push(key)
      return await job()
    },
  }
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe("mutación de calificación", () => {
  it("crea la calificación activa ausente bajo el lock del cliente y producto", async () => {
    let inLock = false
    const service = makeService({
      createJovyProductRatings: jest.fn(async () => {
        expect(inLock).toBe(true)
        return { id: "jpr_1", rating: 5 }
      }),
    })
    const lockCalls: string[] = []
    const locking = {
      execute: async <T>(key: string, job: () => Promise<T>): Promise<T> => {
        lockCalls.push(key)
        inLock = true
        try {
          return await job()
        } finally {
          inLock = false
        }
      },
    }

    const result = await applyProductRatingMutation(
      { service, locking },
      { customerId: "cus_1", mutation: { action: "rate", product_id: "prod_a", rating: 5 } },
    )

    expect(lockCalls).toEqual(["jovy:product-rating:cus_1:prod_a"])
    expect(service.listJovyProductRatings).toHaveBeenCalledWith(
      { product_id: "prod_a", customer_id: "cus_1" },
      { take: 1 },
    )
    expect(service.createJovyProductRatings).toHaveBeenCalledWith({
      product_id: "prod_a",
      customer_id: "cus_1",
      rating: 5,
    })
    expect(service.updateJovyProductRatings).not.toHaveBeenCalled()
    expect(service.summarizeProductRating).toHaveBeenCalledWith("prod_a")
    expect(result).toEqual({
      rating: { product_id: "prod_a", value: 5 },
      summary,
    })
  })

  it("actualiza la fila activa existente sin crear otra", async () => {
    const service = makeService({
      listJovyProductRatings: jest.fn(async () => [{ id: "jpr_1", rating: 3 }]),
      updateJovyProductRatings: jest.fn(async () => ({ id: "jpr_1", rating: 4 })),
    })
    const locking = makeLocking()

    const result = await applyProductRatingMutation(
      { service, locking },
      { customerId: "cus_1", mutation: { action: "rate", product_id: "prod_a", rating: 4 } },
    )

    expect(service.updateJovyProductRatings).toHaveBeenCalledWith({ id: "jpr_1", rating: 4 })
    expect(service.createJovyProductRatings).not.toHaveBeenCalled()
    expect(result).toEqual({
      rating: { product_id: "prod_a", value: 4 },
      summary,
    })
  })

  it("borra lógicamente la calificación activa al ejecutar clear", async () => {
    const service = makeService({
      listJovyProductRatings: jest.fn(async () => [{ id: "jpr_1", rating: 4 }]),
    })
    const locking = makeLocking()

    const result = await applyProductRatingMutation(
      { service, locking },
      { customerId: "cus_1", mutation: { action: "clear", product_id: "prod_a" } },
    )

    expect(service.softDeleteJovyProductRatings).toHaveBeenCalledWith("jpr_1")
    expect(service.updateJovyProductRatings).not.toHaveBeenCalled()
    expect(service.createJovyProductRatings).not.toHaveBeenCalled()
    expect(service.summarizeProductRating).toHaveBeenCalledWith("prod_a")
    expect(result).toEqual({ rating: null, summary })
  })

  it("clear es idempotente cuando no existe calificación activa", async () => {
    const service = makeService()
    const locking = makeLocking()

    const result = await applyProductRatingMutation(
      { service, locking },
      { customerId: "cus_1", mutation: { action: "clear", product_id: "prod_a" } },
    )

    expect(service.softDeleteJovyProductRatings).not.toHaveBeenCalled()
    expect(result).toEqual({ rating: null, summary })
  })
})

describe("visibilidad previa a la mutación", () => {
  const baseInput = {
    customerId: "cus_1",
    channelIds: ["sc_1"],
    mutation: { action: "rate", product_id: "prod_a", rating: 5 } as const,
  }

  it("rechaza con 404 un producto no visible sin mutar ni consultar el módulo", async () => {
    mockResolveVisible.mockResolvedValue(new Set())
    const service = makeService()
    const locking = makeLocking()

    await expect(
      mutateVisibleProductRating(
        { scope: { resolve: jest.fn() }, service, locking },
        baseInput,
      ),
    ).rejects.toThrow("Producto no encontrado.")
    expect(mockResolveVisible).toHaveBeenCalledWith(
      expect.anything(),
      ["sc_1"],
      ["prod_a"],
    )
    expect(service.listJovyProductRatings).not.toHaveBeenCalled()
    expect(locking.calls).toEqual([])
  })

  it("aplica la mutación cuando el producto es visible en el canal", async () => {
    mockResolveVisible.mockResolvedValue(new Set(["prod_a"]))
    const service = makeService()
    const locking = makeLocking()

    const result = await mutateVisibleProductRating(
      { scope: { resolve: jest.fn() }, service, locking },
      baseInput,
    )

    expect(service.createJovyProductRatings).toHaveBeenCalledWith({
      product_id: "prod_a",
      customer_id: "cus_1",
      rating: 5,
    })
    expect(result).toEqual({
      rating: { product_id: "prod_a", value: 5 },
      summary,
    })
  })
})
