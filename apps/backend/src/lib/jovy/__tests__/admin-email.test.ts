import { renderAdminEmail } from "../admin-email"

const base = {
  eyebrow: "JovyCandy · Admin",
  title: "Restablece tu contraseña",
  lead: "Solicitud de prueba.",
  ctaLabel: "Elegir nueva contraseña",
  ctaUrl: "http://localhost:9000/app/reset-password?token=abc",
  note: "Caduca en 15 minutos.",
}

describe("renderAdminEmail", () => {
  it("genera HTML con logo, CTA y nota", () => {
    const { html } = renderAdminEmail(base)
    expect(html).toContain("/assets/brand/logo/jovy-logo.png")
    expect(html).toContain(base.ctaUrl)
    expect(html).toContain(base.ctaLabel)
    expect(html).toContain(base.note)
    expect(html).toContain("JovyCandy · Admin")
  })

  it("incluye una versión de texto con el enlace", () => {
    const { text } = renderAdminEmail(base)
    expect(text).toContain(base.title)
    expect(text).toContain(`${base.ctaLabel}: ${base.ctaUrl}`)
  })
})
