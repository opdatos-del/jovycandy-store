import { normalizeMediaUrlsInPayload } from "@jovy/lib/jovy/media-url"

import { normalizeMediaUrls } from "../normalize-media-urls"
import { sanitizeGuestOrderResponse } from "../sanitize-guest-order"

jest.mock("@jovy/lib/jovy/media-url", () => ({
  normalizeMediaUrlsInPayload: jest.fn(),
}))

const mockedNormalize = jest.mocked(normalizeMediaUrlsInPayload)

function createResponse() {
  const originalJson = jest.fn((body: unknown) => body)
  const response = { json: originalJson } as unknown as {
    json: (body?: unknown) => unknown
  }
  return { response, originalJson }
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe("normalizeMediaUrls", () => {
  it("normaliza el payload antes de responder y continúa la cadena", () => {
    mockedNormalize.mockReturnValue({ url: "/api/medusa/static/a.png" })
    const { response, originalJson } = createResponse()
    const next = jest.fn()

    normalizeMediaUrls({} as never, response as never, next)
    response.json({ url: "/static/a.png" })

    expect(mockedNormalize).toHaveBeenCalledWith({ url: "/static/a.png" })
    expect(originalJson).toHaveBeenCalledWith({ url: "/api/medusa/static/a.png" })
    expect(next).toHaveBeenCalledWith()
  })

  it("responde el payload original si la normalización falla", () => {
    mockedNormalize.mockImplementation(() => {
      throw new Error("media policy failure")
    })
    const { response, originalJson } = createResponse()
    const next = jest.fn()
    const payload = { url: "/static/a.png" }

    normalizeMediaUrls({} as never, response as never, next)
    response.json(payload)

    expect(originalJson).toHaveBeenCalledWith(payload)
    expect(next).toHaveBeenCalledWith()
  })
})

describe("sanitizeGuestOrderResponse", () => {
  it("proyecta el pedido invitado y elimina datos internos", () => {
    const { response, originalJson } = createResponse()
    const next = jest.fn()

    sanitizeGuestOrderResponse({ auth_context: null } as never, response as never, next)
    response.json({
      order: {
        id: "order_1",
        status: "pending",
        total: 120,
        email: "cliente@example.com",
        metadata: { internal: true },
        payment_collections: [{ id: "pay_1" }],
        items: [{ id: "item_1", title: "Café", quantity: 2, unit_price: 60, total: 120 }],
      },
    })

    expect(next).toHaveBeenCalledWith()
    const argument = originalJson.mock.calls[0][0] as { order: Record<string, unknown> }
    expect(argument.order).toMatchObject({
      id: "order_1",
      status: "pending",
      total: 120,
      items: [{ id: "item_1", title: "Café", quantity: 2, unit_price: 60, total: 120 }],
    })
    expect(argument.order).not.toHaveProperty("email")
    expect(argument.order).not.toHaveProperty("metadata")
    expect(argument.order).not.toHaveProperty("payment_collections")
  })

  it("conserva la respuesta completa de un cliente autenticado", () => {
    const { response, originalJson } = createResponse()
    const next = jest.fn()
    const body = { order: { id: "order_1", email: "cliente@example.com" } }

    sanitizeGuestOrderResponse({ auth_context: { actor_id: "cus_1" } } as never, response as never, next)
    response.json(body)

    expect(originalJson).toHaveBeenCalledWith(body)
    expect(next).toHaveBeenCalledWith()
  })

  it("no altera cuerpos que no contienen un pedido", () => {
    const { response, originalJson } = createResponse()
    const next = jest.fn()
    const body = { products: [{ id: "prod_1" }] }

    sanitizeGuestOrderResponse({ auth_context: null } as never, response as never, next)
    response.json(body)

    expect(originalJson).toHaveBeenCalledWith(body)
    expect(next).toHaveBeenCalledWith()
  })
})
