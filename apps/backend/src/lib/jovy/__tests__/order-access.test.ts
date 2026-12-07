import { createHmac } from "node:crypto"

import { verifyGuestOrderToken } from "../order-access"

const secret = "test-commerce-secret-32-characters!!"

function token(orderId: string, expires = Date.now() + 60_000) {
  const payload = Buffer.from(JSON.stringify({ o: orderId, e: expires })).toString("base64url")
  const signature = createHmac("sha256", secret).update(payload).digest("base64url")
  return `${payload}.${signature}`
}

describe("verifyGuestOrderToken", () => {
  const orderId = "order_01TESTGUESTACCESS"

  it("acepta un token vigente emitido para ese pedido", () => {
    expect(verifyGuestOrderToken(token(orderId), orderId, secret)).toBe(true)
  })

  it("rechaza otro pedido, otro secreto, firma manipulada y token vencido", () => {
    const valid = token(orderId)
    expect(verifyGuestOrderToken(valid, "order_01OTHER", secret)).toBe(false)
    expect(verifyGuestOrderToken(valid, orderId, `${secret}x`)).toBe(false)
    expect(verifyGuestOrderToken(`${valid}x`, orderId, secret)).toBe(false)
    const [payload, signature] = valid.split(".")
    const forged = Buffer.from(JSON.stringify({ o: orderId, e: Date.now() + 3_600_000 })).toString("base64url")
    expect(verifyGuestOrderToken(`${forged}.${signature}`, orderId, secret)).toBe(false)
    expect(verifyGuestOrderToken(valid, orderId, secret, Date.now() + 120_000)).toBe(false)
    expect(verifyGuestOrderToken(null, orderId, secret)).toBe(false)
    expect(verifyGuestOrderToken("sin-formato", orderId, secret)).toBe(false)
    expect(verifyGuestOrderToken(valid, orderId, "")).toBe(false)
  })
})
