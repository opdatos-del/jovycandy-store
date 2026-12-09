import { renderCustomerVerificationEmail } from "../customer-verification-email"

const code = "0VKhSVNMbBAspgmici0DHmW9H5gJTcowtqo2S4lnXtY"

describe("renderCustomerVerificationEmail", () => {
  it("incluye el código, el logo y la caducidad", () => {
    const { html, text } = renderCustomerVerificationEmail({
      code,
      expiresAt: new Date(Date.now() + 15 * 60_000),
    })
    expect(html).toContain(code)
    expect(html).toContain("/assets/brand/logo/jovy-logo.png")
    expect(html).toContain("15 minutos")
    expect(text).toContain(code)
    expect(text).toContain("Verifica tu correo")
  })

  it("no rompe cuando la caducidad ya pasó", () => {
    const { text } = renderCustomerVerificationEmail({
      code,
      expiresAt: new Date(Date.now() - 60_000),
    })
    expect(text).toContain("15 minutos")
  })
})
