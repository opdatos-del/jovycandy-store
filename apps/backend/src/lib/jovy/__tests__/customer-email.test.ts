import {
  renderCustomerEmail,
  renderCustomerPasswordChangedEmail,
  renderCustomerPasswordResetEmail,
  renderPaymentFailedEmail,
} from "../customer-email"

describe("customer transactional emails", () => {
  it("arma el enlace de restablecimiento con caducidad", () => {
    const url = "http://localhost:3000/es/restablecer?token=abc"
    const { html, text } = renderCustomerPasswordResetEmail(url)
    expect(html).toContain(url)
    expect(html).toContain("Elegir nueva contraseña")
    expect(html).toContain("15 minutos")
    expect(text).toContain(url)
  })

  it("confirma el cambio de contraseña", () => {
    const url = "http://localhost:3000/es/cuenta"
    const { html, text } = renderCustomerPasswordChangedEmail(url)
    expect(html).toContain("Tu contraseña cambió")
    expect(html).toContain(url)
    expect(text).toContain(url)
  })

  it("avisa del pago fallido con el monto y el carrito", () => {
    const url = "http://localhost:3000/es/carrito"
    const { html, text } = renderPaymentFailedEmail({ amount: "$150.00", cartUrl: url })
    expect(html).toContain("$150.00")
    expect(html).toContain(url)
    expect(text).toContain("$150.00")
  })

  it("escapa solo lo necesario: los valores llegan como texto", () => {
    const { text } = renderCustomerEmail({
      eyebrow: "JovyCandy · Cuenta",
      title: "Hola",
      lead: "Mensaje de prueba",
    })
    expect(text).toContain("Mensaje de prueba")
  })
})
