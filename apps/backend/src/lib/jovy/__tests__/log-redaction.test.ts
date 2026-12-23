import {
  flushHttpLogRedaction,
  installHttpLogRedaction,
  redactHttpLogLine,
  redactSensitiveQueryText,
  redactSensitiveUrl,
} from "../log-redaction"

describe("redactSensitiveUrl", () => {
  it("redacta los parámetros sensibles sin tocar ruta ni parámetros innocuos", () => {
    const redacted = redactSensitiveUrl(
      "/store/orders/order_01?limit=10&token=abc.def.ghi&handle=jovy&access_token=xyz",
    )
    expect(redacted).toBe(
      "/store/orders/order_01?limit=10&token=[REDACTED]&handle=jovy&access_token=[REDACTED]",
    )
    expect(redacted).not.toContain("abc.def.ghi")
    expect(redacted).not.toContain("xyz")
  })

  it("cubre la lista de claves sensibles con mayúsculas, codificación y arreglos", () => {
    const redacted = redactSensitiveUrl(
      "/x?TOKEN=1&authorization=2&code=3&secret=4&password=5&session=6&token%5B%5D=7&api_key=8&signature=9&jwt=10",
    )
    expect(redacted).toBe(
      "/x?TOKEN=[REDACTED]&authorization=[REDACTED]&code=[REDACTED]&secret=[REDACTED]&password=[REDACTED]&session=[REDACTED]&token%5B%5D=[REDACTED]&api_key=[REDACTED]&signature=[REDACTED]&jwt=[REDACTED]",
    )
  })

  it("redacta parámetros sensibles repetidos y conserva los valores no sensibles", () => {
    expect(redactSensitiveUrl("/x?token=a&token=b&q=ositos&q=nubes")).toBe(
      "/x?token=[REDACTED]&token=[REDACTED]&q=ositos&q=nubes",
    )
  })

  it("redacta parámetros sin valor y conserva el fragmento", () => {
    expect(redactSensitiveUrl("/x?token&a=1#frag")).toBe("/x?token=[REDACTED]&a=1#frag")
  })

  it("devuelve la URL intacta cuando no hay parámetros sensibles o no hay query", () => {
    expect(redactSensitiveUrl("/store/products?limit=10&offset=0")).toBe(
      "/store/products?limit=10&offset=0",
    )
    expect(redactSensitiveUrl("/health/ready")).toBe("/health/ready")
    expect(redactSensitiveUrl("/x?")).toBe("/x?")
  })

  it("conserva codificación de otros parámetros", () => {
    const url = "/x?fields=id%2Ctitle&fields=handle&q=ositos"
    expect(redactSensitiveUrl(url)).toBe(url)
  })
})

describe("redactHttpLogLine", () => {
  const line = (overrides: Record<string, unknown> = {}) =>
    JSON.stringify({
      level: "http",
      client_ip: "172.18.0.1",
      request_id: "req-123",
      http_version: "1.1",
      method: "GET",
      path: "/store/orders/order_01FAKE?token=secreto-real&limit=1",
      status: 400,
      response_size: 81,
      request_size: 0,
      duration: 3.24,
      referrer: "http://localhost:8080/es/pedido/order_01FAKE?token=secreto-real",
      user_agent: "curl/8.14.1",
      timestamp: "2026-12-15T19:00:00.000Z",
      ...overrides,
    }) + "\n"

  it("redacta path y referrer conservando method, status, duración y request_id", () => {
    const out = redactHttpLogLine(line())
    expect(out).not.toContain("secreto-real")
    const parsed = JSON.parse(out) as Record<string, unknown>
    expect(parsed.path).toBe("/store/orders/order_01FAKE?token=[REDACTED]&limit=1")
    expect(parsed.referrer).toBe(
      "http://localhost:8080/es/pedido/order_01FAKE?token=[REDACTED]",
    )
    expect(parsed.method).toBe("GET")
    expect(parsed.status).toBe(400)
    expect(parsed.duration).toBe(3.24)
    expect(parsed.request_id).toBe("req-123")
    expect(out.endsWith("\n")).toBe(true)
  })

  it.each([200, 400, 401, 404, 429, 500])("redacta en respuestas %d sin alterar el estado", (status) => {
    const out = redactHttpLogLine(line({ status }))
    expect(out).not.toContain("secreto-real")
    expect((JSON.parse(out) as { status: number }).status).toBe(status)
  })

  it("deja intactas las líneas http sin datos sensibles y otros niveles", () => {
    const clean = line({ path: "/store/orders/order_01?limit=1", referrer: "-" })
    expect(redactHttpLogLine(clean)).toBe(clean)
    const errorLine = JSON.stringify({ level: "error", message: "token=abc" }) + "\n"
    expect(redactHttpLogLine(errorLine)).toBe(errorLine)
    expect(redactHttpLogLine("texto plano sin json")).toBe("texto plano sin json")
    expect(redactHttpLogLine("{json roto")).toBe("{json roto")
  })

  it("conserva Unicode y caracteres especiales en campos no sensibles", () => {
    const original = line({ user_agent: "curl/8.14.1 (ñandú; 日本語; emoji 🍬)" })
    const parsed = JSON.parse(redactHttpLogLine(original)) as Record<string, unknown>
    expect(parsed.user_agent).toBe("curl/8.14.1 (ñandú; 日本語; emoji 🍬)")
  })

  it("fallback: redacta líneas http malformadas o truncadas sin romper el texto", () => {
    const truncated = '{"level":"http","path":"/x?token=malformado-secret&limit=1","status":200'
    const out = redactHttpLogLine(truncated)
    expect(out).not.toContain("malformado-secret")
    expect(out).toContain("token=[REDACTED]")
    expect(out).toContain("limit=1")
    expect(out).toContain('"status":200')
  })

  it("fallback: redacta mensajes de log http de desarrollo y texto con path", () => {
    const dev = JSON.stringify({ level: "http", message: "GET /x?token=dev-secret&a=1 ← -", status: 200 })
    const parsed = JSON.parse(redactHttpLogLine(dev)) as Record<string, unknown>
    expect(String(parsed.message)).not.toContain("dev-secret")
    expect(String(parsed.message)).toContain("token=[REDACTED]")
    const plain = 'texto con "path":"/x?authorization=plain-secret&ok=1"'
    expect(redactHttpLogLine(plain)).not.toContain("plain-secret")
    expect(redactHttpLogLine(plain)).toContain("authorization=[REDACTED]")
  })

  it("redactSensitiveQueryText cubre claves, codificación y repetidos", () => {
    const input = "GET /x?TOKEN=a&token=b&access_token=c&q=ositos"
    const out = redactSensitiveQueryText(input)
    expect(out).not.toMatch(/TOKEN=a|token=b|access_token=c/)
    expect(out).toContain("TOKEN=[REDACTED]")
    expect(out).toContain("q=ositos")
    expect(redactSensitiveQueryText("/x?token%5B%5D=z")).not.toContain("=z")
    expect(redactSensitiveQueryText("sin parametros sensibles")).toBe("sin parametros sensibles")
  })
})

describe("installHttpLogRedaction", () => {
  const makeTarget = () => {
    const writes: string[] = []
    const target = {
      write(chunk: string | Uint8Array, _enc?: unknown, _cb?: unknown) {
        writes.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8"))
        return true
      },
    }
    return { target, writes }
  }
  const httpLine = (path: string, extra: Record<string, unknown> = {}) =>
    JSON.stringify({
      level: "http",
      method: "POST",
      path,
      status: 202,
      duration: 12.3,
      request_id: "abc",
      referrer: "-",
      ...extra,
    }) + "\n"

  it("redacta antes de escribir y no se instala dos veces", () => {
    const { target, writes } = makeTarget()
    installHttpLogRedaction(target)
    installHttpLogRedaction(target)
    target.write(httpLine("/store/jovy/orders/recover?token=secret-value"))
    expect(writes).toHaveLength(1)
    expect(writes[0]).not.toContain("secret-value")
    const parsed = JSON.parse(writes[0]) as Record<string, unknown>
    expect(parsed.path).toBe("/store/jovy/orders/recover?token=[REDACTED]")
    expect(parsed.status).toBe(202)
    expect(parsed.method).toBe("POST")
    expect(parsed.request_id).toBe("abc")
  })

  it("procesa varias líneas en una misma escritura", () => {
    const { target, writes } = makeTarget()
    installHttpLogRedaction(target)
    const chunk =
      httpLine("/a?token=uno") +
      JSON.stringify({ level: "info", message: "hola" }) + "\n" +
      httpLine("/b?secret=dos", { status: 500 })
    target.write(chunk)
    const out = writes.join("")
    expect(out).not.toContain("uno")
    expect(out).not.toContain("dos")
    expect(out).toContain('"message":"hola"')
    expect(out.split("\n").filter(Boolean)).toHaveLength(3)
    const last = JSON.parse(out.trim().split("\n").pop() as string) as Record<string, unknown>
    expect(last.status).toBe(500)
  })

  it("redacta líneas escritas en varios fragmentos sin filtrar valores parciales", () => {
    const { target, writes } = makeTarget()
    installHttpLogRedaction(target)
    const full = httpLine("/x?token=frag-secreto-123")
    target.write(full.slice(0, 25))
    target.write(full.slice(25, 60))
    target.write(full.slice(60))
    expect(writes.some((w) => w.includes("frag-secreto"))).toBe(false)
    expect(writes.every((w) => w === "" || !w.includes("frag-secreto-123"))).toBe(true)
    const out = writes.find((w) => w.length > 0) ?? ""
    expect(JSON.parse(out).path).toBe("/x?token=[REDACTED]")
  })

  it("maneja Buffer UTF-8 partido entre fragmentos y conserva Unicode", () => {
    const { target, writes } = makeTarget()
    installHttpLogRedaction(target)
    const full = httpLine("/p?token=buf-secreto", { user_agent: "ñandú 🍬" })
    const bytes = Buffer.from(full, "utf8")
    target.write(bytes.subarray(0, 30))
    target.write(bytes.subarray(30, 31))
    target.write(bytes.subarray(31))
    const out = writes.join("")
    expect(out).not.toContain("buf-secreto")
    const parsed = JSON.parse(out) as Record<string, unknown>
    expect(parsed.path).toBe("/p?token=[REDACTED]")
    expect(parsed.user_agent).toBe("ñandú 🍬")
  })

  it("vacía el búfer en flush aunque falte el salto de línea final", () => {
    const { target, writes } = makeTarget()
    installHttpLogRedaction(target)
    target.write('{"level":"http","path":"/z?token=sin-newline","status":200}')
    expect(writes.join("")).toBe("")
    flushHttpLogRedaction(target)
    expect(writes.join("")).not.toContain("sin-newline")
    expect(writes.join("")).toContain("/z?token=[REDACTED]")
  })

  it("deja pasar líneas que no son http y procesa lotes secuenciales sin pérdida", () => {
    const { target, writes } = makeTarget()
    installHttpLogRedaction(target)
    target.write('{"level":"info","message":"inicio"}\n')
    for (let i = 0; i < 50; i++) target.write(httpLine("/store/products?token=s" + i + "&limit=5"))
    const out = writes.join("")
    expect(out).toContain('{"level":"info","message":"inicio"}')
    expect(out).not.toMatch(/token=s\d+/)
    expect(out.split("\n").filter((l) => l.includes('"level":"http"'))).toHaveLength(50)
  })
})
