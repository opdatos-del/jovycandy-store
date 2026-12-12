import { createAuthRateLimit } from "@jovy/lib/jovy/auth-rate-limit"

function fakeResponse() {
  return {
    statusCode: 200,
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) {
      this.headers[name] = value
    },
    status(code: number) {
      this.statusCode = code
      return this
    },
    json(body: unknown) {
      this.body = body
      return this
    },
    once() {
      return this
    },
    body: null as unknown,
  }
}

describe("rate limit de autenticación", () => {
  it("bloquea después del límite por identidad y no revela la cuenta", () => {
    const middleware = createAuthRateLimit("admin")
    const ip = `test-${Date.now()}`
    let nextCalls = 0
    let blocked: ReturnType<typeof fakeResponse> | null = null

    for (let attempt = 0; attempt < 11; attempt += 1) {
      const response = fakeResponse()
      middleware(
        { ip, body: { email: "audit@example.test" } } as never,
        response as never,
        (() => { nextCalls += 1 }) as never,
      )
      if (response.statusCode === 429) blocked = response
    }

    expect(nextCalls).toBe(10)
    expect(blocked?.statusCode).toBe(429)
    expect(blocked?.headers["Retry-After"]).toBeDefined()
    expect(JSON.stringify(blocked?.body)).not.toContain("audit@example.test")
  })

  it("usa X-Real-IP del gateway en lugar de la IP del socket", () => {
    const middleware = createAuthRateLimit("admin")
    const socketIp = `socket-${Date.now()}`
    const first = fakeResponse()
    const second = fakeResponse()
    middleware(
      {
        ip: socketIp,
        headers: { "x-real-ip": `203.0.113.10-${Date.now()}` },
        body: { email: "a@example.test" },
      } as never,
      first as never,
      (() => {}) as never,
    )
    middleware(
      {
        ip: socketIp,
        headers: { "x-real-ip": `203.0.113.11-${Date.now()}` },
        body: { email: "a@example.test" },
      } as never,
      second as never,
      (() => {}) as never,
    )
    expect(first.statusCode).toBe(200)
    expect(second.statusCode).toBe(200)
  })

  it("trata cada IP/identidad como un bucket independiente", () => {
    const middleware = createAuthRateLimit("admin")
    const first = fakeResponse()
    const second = fakeResponse()
    middleware(
      { ip: `ip-a-${Date.now()}`, body: { email: "a@example.test" } } as never,
      first as never,
      (() => {}) as never,
    )
    middleware(
      { ip: `ip-b-${Date.now()}`, body: { email: "b@example.test" } } as never,
      second as never,
      (() => {}) as never,
    )
    expect(first.statusCode).toBe(200)
    expect(second.statusCode).toBe(200)
  })
})
