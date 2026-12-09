type CustomerEmailContent = {
  eyebrow: string
  title: string
  lead: string
  ctaLabel?: string
  ctaUrl?: string
  note?: string
}

/**
 * Plantilla de los correos transaccionales para clientes de la tienda.
 * Usa tablas e inline styles porque los clientes de correo no aplican bien
 * CSS moderno.
 */
export function renderCustomerEmail({
  eyebrow,
  title,
  lead,
  ctaLabel,
  ctaUrl,
  note,
}: CustomerEmailContent) {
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
            ${ctaLabel && ctaUrl
              ? `<tr>
              <td align="center" style="padding-bottom:26px;">
                <a href="${ctaUrl}" style="display:inline-block;padding:14px 28px;border-radius:10px;background:#007f7b;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">
                  ${ctaLabel}
                </a>
              </td>
            </tr>`
              : ""}
            ${note
              ? `<tr>
              <td align="center" style="font-size:12px;line-height:1.6;color:#c6d5e4;padding-bottom:18px;">
                ${note}
              </td>
            </tr>`
              : ""}
            <tr>
              <td align="center" style="border-top:1px solid rgba(255,255,255,0.14);padding-top:16px;font-size:11px;line-height:1.6;color:#9fb4c9;">
                JovyCandy · Hechos para convivir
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
    ...(ctaLabel && ctaUrl ? ["", `${ctaLabel}: ${ctaUrl}`] : []),
    ...(note ? ["", note] : []),
    "",
    "JovyCandy · Hechos para convivir",
  ].join("\n")

  return { html, text }
}

const RESET_TTL_MINUTES = 15

export function renderCustomerPasswordResetEmail(resetUrl: string) {
  return renderCustomerEmail({
    eyebrow: "JovyCandy · Cuenta",
    title: "Restablece tu contraseña",
    lead: "Recibimos una solicitud para cambiar la contraseña de tu cuenta.",
    ctaLabel: "Elegir nueva contraseña",
    ctaUrl: resetUrl,
    note: `El enlace caduca en ${RESET_TTL_MINUTES} minutos y solo puede usarse una vez. Si no solicitaste este cambio, ignora este correo.`,
  })
}

export function renderCustomerPasswordChangedEmail(accountUrl: string) {
  return renderCustomerEmail({
    eyebrow: "JovyCandy · Cuenta",
    title: "Tu contraseña cambió",
    lead: "La contraseña de tu cuenta se actualizó correctamente.",
    ctaLabel: "Ir a mi cuenta",
    ctaUrl: accountUrl,
    note: "Si no hiciste este cambio, responde a este correo o contacta a JovyCandy de inmediato.",
  })
}

export function renderPaymentFailedEmail({
  amount,
  cartUrl,
}: {
  amount: string
  cartUrl: string
}) {
  return renderCustomerEmail({
    eyebrow: "JovyCandy · Pedido",
    title: "No pudimos procesar tu pago",
    lead: `El intento de pago por ${amount} no se completó. Tu carrito sigue guardado.`,
    ctaLabel: "Volver a intentar",
    ctaUrl: cartUrl,
    note: "Puedes probar con otro método de pago. Si el problema continúa, contacta a JovyCandy.",
  })
}
