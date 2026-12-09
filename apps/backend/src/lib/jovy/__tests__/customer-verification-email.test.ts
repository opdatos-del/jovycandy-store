import { renderCustomerVerificationEmail } from "../customer-verification-email"

const code = "0VKhSVNMbBAspgmici0DHmW9H5gJTcowtqo2S4lnXtY"

describe("renderCustomerVerificationEmail", () => {
  it("arma el enlace con botón, logo y caducidad", () => {
    const { html, text, verifyUrl } = renderCustomerVerificationEmail({
      code,
      expiresAt: new Date(Date.now() + 15 * 60_000),
    })
    expect(verifyUrl).toContain(`/es/verificar?token=${code}`)
    expect(html).toContain("Confirmar mi correo")
    expect(html).toContain(verifyUrl)
    expect(html).toContain("/assets/brand/logo/jovy-logo.png")
    expect(html).toContain("15 minutos")
    expect(text).toContain(verifyUrl)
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
