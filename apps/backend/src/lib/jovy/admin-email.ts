type AdminEmailContent = {
  eyebrow: string
  title: string
  lead: string
  ctaLabel: string
  ctaUrl: string
  note: string
}

/**
 * Plantilla HTML de los correos operativos del Admin. Usa tablas e inline
 * styles porque los clientes de correo no aplican bien CSS moderno.
 */
export function renderAdminEmail({
  eyebrow,
  title,
  lead,
  ctaLabel,
  ctaUrl,
  note,
}: AdminEmailContent) {
  const storefront = (process.env.PUBLIC_STOREFRONT_URL ?? "http://localhost:3000").replace(/\/+$/, "")
  const logo = `${storefront}/assets/brand/logo/jovy-logo.png`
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
                ${eyebrow}
              </td>
            </tr>
            <tr>
              <td align="center" style="font-size:28px;line-height:1.1;font-weight:800;text-transform:uppercase;color:#fff5d4;padding-bottom:14px;">
                ${title}
              </td>
            </tr>
            <tr>
              <td align="center" style="font-size:14px;line-height:1.65;color:#c6d5e4;padding-bottom:26px;">
                ${lead}
              </td>
            </tr>
            <tr>
              <td align="center" style="padding-bottom:26px;">
                <a href="${ctaUrl}" style="display:inline-block;padding:14px 28px;border-radius:10px;background:#007f7b;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">
                  ${ctaLabel}
                </a>
              </td>
            </tr>
            <tr>
              <td align="center" style="font-size:12px;line-height:1.6;color:#c6d5e4;padding-bottom:18px;">
                ${note}
              </td>
            </tr>
            <tr>
              <td align="center" style="border-top:1px solid rgba(255,255,255,0.14);padding-top:16px;font-size:11px;line-height:1.6;color:#9fb4c9;">
                Acceso exclusivo del equipo JovyCandy. Si no reconoces este correo, ignóralo.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = [
    title,
    "",
    lead,
    "",
    `${ctaLabel}: ${ctaUrl}`,
    "",
    note,
    "",
    "Acceso exclusivo del equipo JovyCandy.",
  ].join("\n")

  return { html, text }
}
