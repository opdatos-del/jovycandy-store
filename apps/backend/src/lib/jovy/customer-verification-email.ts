type CustomerVerificationEmail = {
  code: string
  expiresAt?: string | Date | null
}

const CODE_FONT =
  "font-family:'Courier New',Courier,monospace;font-size:18px;letter-spacing:0.06em;font-weight:700;color:#0d2f55;word-break:break-all;"

/**
 * Correo con el código OTP que Medusa genera para verificar el email de un
 * cliente de tienda. Usa tablas e inline styles por compatibilidad con los
 * clientes de correo.
 */
export function renderCustomerVerificationEmail({
  code,
  expiresAt,
}: CustomerVerificationEmail) {
  const storefront = (process.env.PUBLIC_STOREFRONT_URL ?? "http://localhost:3000").replace(/\/+$/, "")
  const logo = `${storefront}/assets/brand/logo/jovy-logo.png`
  const minutes = expiryMinutes(expiresAt)
  const expiryNote = `El código caduca en ${minutes} minutos y solo puede usarse una vez.`

  const html = `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:0;background:#fff5d4;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff5d4;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0d2f55;border-radius:20px;padding:36px 32px;font-family:Arial,Helvetica,sans-serif;color:#fff5d4;">
            <tr>
              <td align="center" style="padding-bottom:22px;">
                <img src="${logo}" width="132" alt="Jovy" style="display:block;border:0;outline:none;text-decoration:none;" />
              </td>
            </tr>
            <tr>
              <td align="center" style="font-size:11px;font-weight:700;letter-spacing:0.28em;text-transform:uppercase;color:#00afaa;padding-bottom:10px;">
                JovyCandy · Cuenta
              </td>
            </tr>
            <tr>
              <td align="center" style="font-size:28px;line-height:1.1;font-weight:800;text-transform:uppercase;color:#fff5d4;padding-bottom:14px;">
                Verifica tu correo
              </td>
            </tr>
            <tr>
              <td align="center" style="font-size:14px;line-height:1.65;color:#c6d5e4;padding-bottom:24px;">
                Escribe este código en la tienda para activar tu cuenta.
              </td>
            </tr>
            <tr>
              <td align="center" style="padding-bottom:24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" style="background:#fff5d4;border-radius:14px;max-width:100%;">
                  <tr>
                    <td style="padding:18px 24px;${CODE_FONT}">${code}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="font-size:12px;line-height:1.6;color:#c6d5e4;padding-bottom:18px;">
                ${expiryNote} Si no creaste una cuenta, ignora este correo.
              </td>
            </tr>
            <tr>
              <td align="center" style="border-top:1px solid rgba(255,255,255,0.14);padding-top:16px;font-size:11px;line-height:1.6;color:#9fb4c9;">
                Nunca compartas este código. El equipo de JovyCandy no te lo pedirá.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = [
    "Verifica tu correo · JovyCandy",
    "",
    `Tu código de verificación es: ${code}`,
    "",
    `${expiryNote} Si no creaste una cuenta, ignora este correo.`,
    "Nunca compartas este código.",
  ].join("\n")

  return { html, text }
}

function expiryMinutes(expiresAt: CustomerVerificationEmail["expiresAt"]) {
  if (!expiresAt) return 15
  const remaining = new Date(expiresAt).getTime() - Date.now()
  if (!Number.isFinite(remaining) || remaining <= 0) return 15
  return Math.max(1, Math.round(remaining / 60_000))
}
