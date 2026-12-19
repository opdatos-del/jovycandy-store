import { sanitizeGuestOrder } from "@jovy/lib/jovy/guest-order-payload"
import {
  assertAllowedPaymentProvider,
  isPaymentProviderAllowed,
  resolvePaymentProviderPolicy,
} from "@jovy/lib/jovy/payment-provider-policy"

describe("política de proveedores de pago", () => {
  it("solo permite Stripe en un perfil comercial", () => {
    const environment = {
      JOVY_DEMO_MODE: "false",
      DEPLOYMENT_ENV: "production",
      JOVY_MANUAL_CHECKOUT_FOR_E2E: "true",
    }
    expect(resolvePaymentProviderPolicy(environment)).toMatchObject({
      demoMode: false,
      manualAllowed: false,
    })
    expect(isPaymentProviderAllowed("pp_stripe_stripe", environment)).toBe(true)
    expect(isPaymentProviderAllowed("pp_system_default", environment)).toBe(false)
    expect(() => assertAllowedPaymentProvider("pp_system_default", environment))
      .toThrow("no está autorizado")
  })

  it("permite el pago manual solo con demo y flag explícitos", () => {
    const demo = {
      JOVY_DEMO_MODE: "true",
      DEPLOYMENT_ENV: "development",
      JOVY_MANUAL_CHECKOUT_FOR_E2E: "true",
    }
    expect(isPaymentProviderAllowed("pp_system_default", demo)).toBe(true)
    expect(isPaymentProviderAllowed("pp_system_default", {
      ...demo,
      JOVY_MANUAL_CHECKOUT_FOR_E2E: "false",
    })).toBe(false)
    expect(isPaymentProviderAllowed("pp_system_default", {
      ...demo,
      DEPLOYMENT_ENV: "staging",
    })).toBe(false)
    expect(isPaymentProviderAllowed("pp_system_default", {
      ...demo,
      JOVY_DEMO_MODE: "false",
    })).toBe(false)
  })

  it("en desarrollo elige un solo proveedor según el modo compartido", () => {
    const stripeMode = {
      JOVY_DEMO_MODE: "true",
      DEPLOYMENT_ENV: "development",
      JOVY_STRIPE_SANDBOX_ENABLED: "true",
      JOVY_MANUAL_CHECKOUT_FOR_E2E: "true",
    }
    expect(isPaymentProviderAllowed("pp_stripe_stripe", stripeMode)).toBe(true)
    expect(isPaymentProviderAllowed("pp_system_default", stripeMode)).toBe(false)
    expect(resolvePaymentProviderPolicy(stripeMode).allowedProviders.size).toBe(1)

    const manualMode = { ...stripeMode, JOVY_STRIPE_SANDBOX_ENABLED: "false" }
    expect(isPaymentProviderAllowed("pp_system_default", manualMode)).toBe(true)
    expect(isPaymentProviderAllowed("pp_stripe_stripe", manualMode)).toBe(false)
    expect(resolvePaymentProviderPolicy(manualMode).allowedProviders.size).toBe(1)

    for (const disabled of [
      { ...manualMode, JOVY_MANUAL_CHECKOUT_FOR_E2E: "false" },
      { ...stripeMode, JOVY_DEMO_MODE: "false" },
    ]) {
      expect(resolvePaymentProviderPolicy(disabled).allowedProviders.size).toBe(0)
    }
  })

  it("rechaza identificadores desconocidos y valores no string", () => {
    const demo = {
      JOVY_DEMO_MODE: "true",
      DEPLOYMENT_ENV: "development",
      JOVY_MANUAL_CHECKOUT_FOR_E2E: "true",
    }
    expect(isPaymentProviderAllowed("pp_evil", demo)).toBe(false)
    expect(isPaymentProviderAllowed(undefined, demo)).toBe(false)
    expect(isPaymentProviderAllowed({ provider_id: "pp_system_default" }, demo)).toBe(false)
  })
})

describe("proyección pública del pedido invitado", () => {
  it("elimina datos personales, pagos y metadata interna", () => {
    const order = sanitizeGuestOrder({
      id: "order_test",
      display_id: 40,
      status: "pending",
      total: 609,
      currency_code: "mxn",
      created_at: "2026-12-11T20:38:44.394Z",
      email: "buyer@example.test",
      shipping_address: { address_1: "Calle privada" },
      customer_id: "cus_private",
      payment_collections: [{ id: "pay_col_private", amount: 609 }],
      metadata: { internal: true },
      items: [{
        id: "ordli_public",
        title: "Chamoy Rings",
        product_title: "Chamoy Rings",
        variant_id: "variant_private",
        product_id: "prod_private",
        variant_title: "1kg",
        quantity: 2,
        unit_price: 255,
        total: 510,
        thumbnail: "/static/public.webp",
        metadata: { internal: true },
        detail: { raw_quantity: 2 },
      }],
    })

    expect(order).toMatchObject({
      id: "order_test",
      display_id: 40,
      total: 609,
      items: [{
        title: "Chamoy Rings",
        variant_title: "1kg",
        quantity: 2,
        unit_price: 255,
        total: 510,
      }],
    })
    expect(order).not.toHaveProperty("email")
    expect(order).not.toHaveProperty("shipping_address")
    expect(order).not.toHaveProperty("customer_id")
    expect(order).not.toHaveProperty("payment_collections")
    expect(order).not.toHaveProperty("metadata")
    expect(order?.items[0]).not.toHaveProperty("variant_id")
    expect(order?.items[0]).not.toHaveProperty("product_id")
    expect(order?.items[0]).not.toHaveProperty("metadata")
    expect(order?.items[0]).not.toHaveProperty("detail")
  })
})
