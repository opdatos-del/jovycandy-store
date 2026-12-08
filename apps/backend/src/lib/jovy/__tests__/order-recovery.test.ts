import { createGuestOrderToken, resolveGuestOrderSecret, verifyGuestOrderToken } from "../order-access"
import {
  consumeOrderRecovery,
  emailsMatch,
  orderRecoveryLimit,
  parseOrderReference,
} from "../order-recovery"

const secret = "test-commerce-secret-32-characters!!"
const orderId = "order_01TESTRECOVERY"

describe("createGuestOrderToken", () => {
  it("emite un token que el verificador acepta", () => {
    const token = createGuestOrderToken(orderId, secret)
    expect(token).toMatch(/^[^.]+\.[^.]+$/)
    expect(verifyGuestOrderToken(token, orderId, secret)).toBe(true)
  })

  it("respeta la caducidad configurada", () => {
    const now = Date.now()
    const token = createGuestOrderToken(orderId, secret, { now, maxAgeMs: 1_000 })
    expect(verifyGuestOrderToken(token, orderId, secret, now + 500)).toBe(true)
    expect(verifyGuestOrderToken(token, orderId, secret, now + 2_000)).toBe(false)
  })

  it("rechaza identificadores que no son pedidos", () => {
    expect(() => createGuestOrderToken("cart_123", secret)).toThrow()
  })
})

describe("parseOrderReference", () => {
  it("acepta folio visible y ID opaco", () => {
    expect(parseOrderReference("#8")).toEqual({ kind: "display", displayId: 8 })
    expect(parseOrderReference(" 8 ")).toEqual({ kind: "display", displayId: 8 })
    expect(parseOrderReference(orderId)).toEqual({ kind: "id", id: orderId })
  })

  it("rechaza valores ambiguos o inválidos", () => {
    expect(parseOrderReference("0")).toBeNull()
    expect(parseOrderReference("")).toBeNull()
    expect(parseOrderReference("pedido-8")).toBeNull()
    expect(parseOrderReference("order_")).toBeNull()
    expect(parseOrderReference("9999999999")).toBeNull()
  })
})

describe("emailsMatch", () => {
  it("ignora mayúsculas y espacios", () => {
    expect(emailsMatch(" Comprador@Jovy.MX ", "comprador@jovy.mx")).toBe(true)
    expect(emailsMatch("otro@jovy.mx", "comprador@jovy.mx")).toBe(false)
    expect(emailsMatch(null, "comprador@jovy.mx")).toBe(false)
    expect(emailsMatch("comprador@jovy.mx", undefined)).toBe(false)
  })
})

describe("consumeOrderRecovery", () => {
  it("aplica un cooldown por pedido", () => {
    const now = Date.now()
    expect(consumeOrderRecovery("1.1.1.1", "#8", now)).toEqual({ allowed: true })
    const second = consumeOrderRecovery("1.1.1.1", "#8", now + 1_000)
    expect(second.allowed).toBe(false)
    expect(consumeOrderRecovery("1.1.1.1", "#8", now + orderRecoveryLimit.orderCooldownMs + 1))
      .toEqual({ allowed: true })
  })

  it("limita las solicitudes por IP", () => {
    const now = Date.now()
    for (let index = 0; index < orderRecoveryLimit.ipMaxRequests; index += 1) {
      expect(consumeOrderRecovery("2.2.2.2", `#${index}`, now + index)).toEqual({ allowed: true })
    }
    expect(consumeOrderRecovery("2.2.2.2", "#99", now + 100).allowed).toBe(false)
  })
})

describe("resolveGuestOrderSecret", () => {
  it("usa el secreto configurado y cae al respaldo solo fuera de producción", () => {
    expect(resolveGuestOrderSecret({ JOVY_COMMERCE_SECRET: "x" })).toBe("x")
    expect(resolveGuestOrderSecret({ NODE_ENV: "development" })).toBe("jovy-local-commerce-dev-secret")
    expect(resolveGuestOrderSecret({ NODE_ENV: "production" })).toBeNull()
  })
})
