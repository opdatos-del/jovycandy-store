import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

import { resolveCartCommercialContext } from "@jovy/lib/jovy/commercial-channel"
import { assertVariantsSellable } from "@jovy/lib/jovy/commercial-mode"
import { buildCommercialModeDeps } from "@jovy/lib/jovy/commercial-mode-deps"
import { assertAllowedPaymentProvider } from "@jovy/lib/jovy/payment-provider-policy"

import { validateCartPayment } from "../validate-cart-payment"

jest.mock("@jovy/lib/jovy/payment-provider-policy", () => ({
  assertAllowedPaymentProvider: jest.fn(),
}))
jest.mock("@jovy/lib/jovy/commercial-mode", () => ({
  assertVariantsSellable: jest.fn(),
}))
jest.mock("@jovy/lib/jovy/commercial-mode-deps", () => ({
  buildCommercialModeDeps: jest.fn(),
}))
jest.mock("@jovy/lib/jovy/commercial-channel", () => ({
  ...jest.requireActual("@jovy/lib/jovy/commercial-channel"),
  resolveCartCommercialContext: jest.fn(),
}))

const mockedProvider = assertAllowedPaymentProvider as unknown as jest.Mock
const mockedSellable = assertVariantsSellable as unknown as jest.Mock
const mockedDeps = buildCommercialModeDeps as unknown as jest.Mock
const mockedContext = resolveCartCommercialContext as unknown as jest.Mock

const CART_ID = "cart_1"
const CHANNEL_ID = "sc_jovy"

function validCart() {
  return {
    id: CART_ID,
    sales_channel_id: CHANNEL_ID,
    items: [{ variant_id: "var_1" }],
  }
}

function setup(options: {
  params?: Record<string, unknown>
  body?: Record<string, unknown>
  remoteRelations?: unknown[]
  cartData?: unknown[]
  channels?: string[]
} = {}) {
  const remoteQuery = jest.fn().mockResolvedValue(options.remoteRelations ?? [])
  const graph = jest.fn().mockResolvedValue({ data: options.cartData ?? [] })
  const scope = {
    resolve: (key: string) => {
      if (key === ContainerRegistrationKeys.REMOTE_QUERY) return remoteQuery
      if (key === ContainerRegistrationKeys.QUERY) return { graph }
      throw new Error("unexpected dependency")
    },
  }
  const req = {
    params: options.params ?? {},
    body: options.body,
    publishable_key_context: { sales_channel_ids: options.channels ?? [CHANNEL_ID] },
    scope,
  }
  return { req, next: jest.fn(), remoteQuery, graph }
}

beforeEach(() => {
  jest.clearAllMocks()
  mockedProvider.mockImplementation(() => undefined)
  mockedSellable.mockResolvedValue(undefined)
  mockedDeps.mockReturnValue({ mode: "test-deps" })
  mockedContext.mockResolvedValue({ channelId: CHANNEL_ID, applyJovyRestrictions: true })
})

describe("validateCartPayment", () => {
  it("rechaza un proveedor de pago no autorizado antes de consultar el carrito", async () => {
    const failure = new MedusaError(MedusaError.Types.NOT_ALLOWED, "El método de pago solicitado no está autorizado.")
    mockedProvider.mockImplementation(() => {
      throw failure
    })
    const { req, next, graph } = setup({ body: { provider_id: "pp_unknown" } })

    await validateCartPayment(req as never, {} as never, next)

    expect(mockedProvider).toHaveBeenCalledWith("pp_unknown")
    expect(next).toHaveBeenCalledWith(failure)
    expect(graph).not.toHaveBeenCalled()
  })

  it("exige un carrito válido cuando no hay id de colección de pago", async () => {
    const { req, next } = setup({ body: {} })

    await validateCartPayment(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.INVALID_DATA,
      message: "Se requiere un carrito válido.",
    }))
  })

  it("rechaza una colección de pago sin carrito asociado", async () => {
    const { req, next, remoteQuery } = setup({
      params: { id: "paycol_1" },
      remoteRelations: [],
    })

    await validateCartPayment(req as never, {} as never, next)

    expect(remoteQuery).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_ALLOWED,
      message: "No se pudo validar el carrito del pago.",
    }))
  })

  it("valida un carrito identificado en el cuerpo de la petición", async () => {
    const cart = validCart()
    const { req, next } = setup({ body: { cart_id: CART_ID }, cartData: [cart] })

    await validateCartPayment(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith()
    expect(mockedSellable).toHaveBeenCalledWith(
      { cart },
      { mode: "test-deps" },
      { channelId: CHANNEL_ID, applyJovyRestrictions: true },
    )
  })

  it("valida un carrito resuelto desde la colección de pago", async () => {
    const cart = validCart()
    const { req, next, remoteQuery, graph } = setup({
      params: { id: "paycol_1" },
      remoteRelations: [{ cart_id: CART_ID }],
      cartData: [cart],
    })

    await validateCartPayment(req as never, {} as never, next)

    expect(remoteQuery).toHaveBeenCalledTimes(1)
    expect(graph).toHaveBeenCalledWith(expect.objectContaining({
      entity: "cart",
      filters: { id: CART_ID },
    }))
    expect(next).toHaveBeenCalledWith()
  })

  it("rechaza un carrito con líneas sin variante", async () => {
    const { req, next } = setup({
      body: { cart_id: CART_ID },
      cartData: [{ id: CART_ID, sales_channel_id: CHANNEL_ID, items: [{}] }],
    })

    await validateCartPayment(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_ALLOWED,
      message: "No se pudo validar el carrito del pago.",
    }))
  })

  it("rechaza un carrito cuyo canal no coincide con la identidad persistida", async () => {
    mockedContext.mockResolvedValue({ channelId: "sc_other", applyJovyRestrictions: false })
    const { req, next } = setup({ body: { cart_id: CART_ID }, cartData: [validCart()] })

    await validateCartPayment(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_ALLOWED,
      message: "No se pudo validar el carrito del pago.",
    }))
  })

  it("rechaza un carrito fuera del ámbito de la publishable key", async () => {
    const { req, next } = setup({
      body: { cart_id: CART_ID },
      cartData: [validCart()],
      channels: ["sc_other"],
    })

    await validateCartPayment(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_ALLOWED,
      message: "No se pudo validar el carrito del pago.",
    }))
  })

  it("propaga un fallo de variantes no vendibles", async () => {
    const failure = new Error("variante no vendible")
    mockedSellable.mockRejectedValueOnce(failure)
    const { req, next } = setup({ body: { cart_id: CART_ID }, cartData: [validCart()] })

    await validateCartPayment(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(failure)
  })
})
