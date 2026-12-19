import { assertCartPaymentIntegrity } from "../payment-integrity"

const previousEnvironment = {
  JOVY_DEMO_MODE: process.env.JOVY_DEMO_MODE,
  DEPLOYMENT_ENV: process.env.DEPLOYMENT_ENV,
  JOVY_STRIPE_SANDBOX_ENABLED: process.env.JOVY_STRIPE_SANDBOX_ENABLED,
  JOVY_MANUAL_CHECKOUT_FOR_E2E: process.env.JOVY_MANUAL_CHECKOUT_FOR_E2E,
}

beforeAll(() => {
  process.env.JOVY_DEMO_MODE = "true"
  process.env.DEPLOYMENT_ENV = "development"
  process.env.JOVY_STRIPE_SANDBOX_ENABLED = "false"
  process.env.JOVY_MANUAL_CHECKOUT_FOR_E2E = "true"
})

afterAll(() => {
  for (const [key, value] of Object.entries(previousEnvironment)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
})

const manualCart = {
  id: "cart_1",
  total: 100,
  currency_code: "mxn",
  payment_collection: {
    id: "pay_col_1",
    amount: 100,
    currency_code: "mxn",
    payment_sessions: [{
      id: "payses_1",
      provider_id: "pp_system_default",
      amount: 100,
      currency_code: "mxn",
    }],
  },
}

describe("integridad de pago al completar carrito", () => {
  it("acepta un carrito de total cero sin proveedor", () => {
    expect(() => assertCartPaymentIntegrity({
      total: 0, currency_code: "mxn", payment_collection: null,
    })).not.toThrow()
  })

  it("acepta una sesión manual cuyo monto coincide", () => {
    expect(() => assertCartPaymentIntegrity(manualCart)).not.toThrow()
  })

  it("rechaza collection o sesión con monto anterior", () => {
    expect(() => assertCartPaymentIntegrity({
      ...manualCart,
      total: 120,
    })).toThrow("El pago ya no coincide")
    expect(() => assertCartPaymentIntegrity({
      ...manualCart,
      payment_collection: {
        ...manualCart.payment_collection,
        amount: 120,
      },
    })).toThrow("El pago ya no coincide")
    expect(() => assertCartPaymentIntegrity({
      ...manualCart,
      payment_collection: {
        ...manualCart.payment_collection,
        payment_sessions: [{
          ...manualCart.payment_collection.payment_sessions[0],
          amount: 80,
        }],
      },
    })).toThrow("El pago ya no coincide")
  })

  it("rechaza moneda distinta o ausencia de sesión", () => {
    expect(() => assertCartPaymentIntegrity({
      ...manualCart, currency_code: "usd",
    })).toThrow()
    expect(() => assertCartPaymentIntegrity({
      ...manualCart,
      payment_collection: { ...manualCart.payment_collection, payment_sessions: [] },
    })).toThrow("sesión de pago")
  })

  it("valida el PaymentIntent de Stripe en modo test y monto exacto", () => {
    const previousStripeSandbox = process.env.JOVY_STRIPE_SANDBOX_ENABLED
    process.env.JOVY_STRIPE_SANDBOX_ENABLED = "true"
    try {
      const stripeCart = {
      ...manualCart,
      payment_collection: {
        ...manualCart.payment_collection,
        payment_sessions: [{
          id: "payses_stripe",
          provider_id: "pp_stripe_stripe",
          amount: 100,
          currency_code: "mxn",
          data: {
            amount: 10_000,
            currency: "mxn",
            livemode: false,
          },
        }],
      },
    }
      expect(() => assertCartPaymentIntegrity(stripeCart)).not.toThrow()

      for (const data of [
        { amount: 10_000, currency: "mxn", livemode: true },
        { amount: 9_999, currency: "mxn", livemode: false },
        { amount: 10_000, currency: "usd", livemode: false },
      ]) {
        expect(() => assertCartPaymentIntegrity({
          ...stripeCart,
          payment_collection: {
            ...stripeCart.payment_collection,
            payment_sessions: [{
              ...stripeCart.payment_collection.payment_sessions[0],
              data,
            }],
          },
        })).toThrow("Stripe")
      }
    } finally {
      process.env.JOVY_STRIPE_SANDBOX_ENABLED = previousStripeSandbox
    }
  })

  it("falla cerrado ante total inválido", () => {
    for (const cart of [null, {}, { total: "100" }, { total: Number.NaN }]) {
      expect(() => assertCartPaymentIntegrity(cart as never)).toThrow()
    }
  })
})
