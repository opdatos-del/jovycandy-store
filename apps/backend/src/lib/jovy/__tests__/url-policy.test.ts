import { isSafeCtaUrl } from "@jovy/lib/jovy/url-policy"

describe("polÃ­tica de URL de CTA", () => {
  it("acepta rutas internas", () => {
    expect(isSafeCtaUrl("/tienda")).toBe(true)
    expect(isSafeCtaUrl("/es/productos/jovy-ositos-surtidos")).toBe(true)
    expect(isSafeCtaUrl("/?cupon=abc")).toBe(true)
  })

  it("acepta HTTPS explÃ­cito sin credenciales", () => {
    expect(isSafeCtaUrl("https://example.com/promo")).toBe(true)
    expect(isSafeCtaUrl("https://user:pass@example.com/")).toBe(false)
  })

  it("rechaza protocol-relative, esquemas, barras invertidas y control", () => {
    for (const value of [
      "//evil.example",
      "http://evil.example",
      "javascript:alert(1)",
      "data:text/html,x",
      "/\\evil.example",
      "/tienda\\..\\evil",
      "/tienda\nheader: x",
      "tienda",
    ]) {
      expect(isSafeCtaUrl(value)).toBe(false)
    }
  })
})
