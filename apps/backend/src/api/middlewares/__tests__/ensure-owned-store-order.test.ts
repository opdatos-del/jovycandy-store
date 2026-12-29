import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

import { createGuestOrderToken } from "@jovy/lib/jovy/order-access"

import { ensureOwnedStoreOrder } from "../ensure-owned-store-order"

const ORDER_ID = "order_01TEST"
const TEST_SECRET = "guest-order-test-secret-0123456789abcdefghijklmnopqrstuvwxyz"
const DEFAULT_GUEST_FIELDS = [
  "id",
  "status",
  "display_id",
  "total",
  "currency_code",
  "created_at",
  "*items",
  "payment_status",
  "fulfillment_status",
]

const originalSecret = process.env.JOVY_COMMERCE_SECRET

function createRequest(overrides: Record<string, unknown> = {}) {
  const graph = jest.fn().mockResolvedValue({ data: [] })
  const req: Record<string, unknown> = {
    params: { id: ORDER_ID },
    headers: {},
    queryConfig: { fields: ["id", "status"] },
    scope: {
      resolve: (key: string) => {
        if (key === ContainerRegistrationKeys.QUERY) return { graph }
        throw new Error("unexpected dependency")
      },
    },
    ...overrides,
  }
  return { req, graph, next: jest.fn() }
}

beforeEach(() => {
  process.env.JOVY_COMMERCE_SECRET = TEST_SECRET
})

afterEach(() => {
  if (originalSecret === undefined) delete process.env.JOVY_COMMERCE_SECRET
  else process.env.JOVY_COMMERCE_SECRET = originalSecret
})

describe("ensureOwnedStoreOrder", () => {
  it("autoriza al cliente autenticado titular del pedido", async () => {
    const { req, graph, next } = createRequest({ auth_context: { actor_id: "cus_1" } })
    graph.mockResolvedValue({ data: [{ id: ORDER_ID }] })

    await ensureOwnedStoreOrder(req as never, {} as never, next)

    expect(graph).toHaveBeenCalledWith({
      entity: "order",
      fields: ["id"],
      filters: { id: ORDER_ID, customer_id: "cus_1", is_draft_order: false },
    })
    expect(next).toHaveBeenCalledWith()
  })

  it("oculta con 404 un pedido ajeno o inexistente", async () => {
    const { req, next } = createRequest({ auth_context: { actor_id: "cus_1" } })

    await ensureOwnedStoreOrder(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_FOUND,
      message: "Pedido no encontrado.",
    }))
  })

  it("autoriza un enlace invitado válido y limita los campos solicitados", async () => {
    const token = createGuestOrderToken(ORDER_ID, TEST_SECRET)
    const { req, graph, next } = createRequest({
      headers: { "x-order-access-token": token },
      queryConfig: { fields: ["id", "email", "items.title", "+items.quantity", "metadata.secret"] },
    })

    await ensureOwnedStoreOrder(req as never, {} as never, next)

    expect(graph).not.toHaveBeenCalled()
    expect(req.queryConfig).toEqual({ fields: ["id", "items.title", "+items.quantity"] })
    expect(next).toHaveBeenCalledWith()
  })

  it("acepta el token en la primera posición de un encabezado repetido", async () => {
    const token = createGuestOrderToken(ORDER_ID, TEST_SECRET)
    const { req, next } = createRequest({
      headers: { "x-order-access-token": [token] },
      queryConfig: { fields: "id,email,items.title" },
    })

    await ensureOwnedStoreOrder(req as never, {} as never, next)

    expect(req.queryConfig).toEqual({ fields: ["id", "items.title"] })
    expect(next).toHaveBeenCalledWith()
  })

  it("usa los campos mínimos cuando el invitado no pide campos seguros", async () => {
    const token = createGuestOrderToken(ORDER_ID, TEST_SECRET)
    const { req, next } = createRequest({
      headers: { "x-order-access-token": token },
      queryConfig: { fields: ["email", "metadata.secret"] },
    })

    await ensureOwnedStoreOrder(req as never, {} as never, next)

    expect(req.queryConfig).toEqual({ fields: DEFAULT_GUEST_FIELDS })
    expect(next).toHaveBeenCalledWith()
  })

  it("rechaza un invitado sin token o con token inválido", async () => {
    const { req: missingToken, next: nextMissing } = createRequest()
    const { req: invalidToken, next: nextInvalid } = createRequest({
      headers: { "x-order-access-token": "token.invalido" },
    })

    await ensureOwnedStoreOrder(missingToken as never, {} as never, nextMissing)
    await ensureOwnedStoreOrder(invalidToken as never, {} as never, nextInvalid)

    expect(nextMissing).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_FOUND,
    }))
    expect(nextInvalid).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_FOUND,
    }))
  })

  it("desactiva los enlaces si no hay secreto comercial configurado", async () => {
    delete process.env.JOVY_COMMERCE_SECRET
    const token = createGuestOrderToken(ORDER_ID, TEST_SECRET)
    const { req, next } = createRequest({
      headers: { "x-order-access-token": token },
    })

    await ensureOwnedStoreOrder(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_FOUND,
    }))
  })

  it("desactiva los enlaces con un secreto público conocido", async () => {
    process.env.JOVY_COMMERCE_SECRET = "jovy-local-commerce-dev-secret"
    const token = createGuestOrderToken(ORDER_ID, "jovy-local-commerce-dev-secret")
    const { req, next } = createRequest({
      headers: { "x-order-access-token": token },
    })

    await ensureOwnedStoreOrder(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_FOUND,
    }))
  })
})
