type RecoveryMail = {
  to: string
  orderLabel: string
  link: string
}

type MailResult = { delivered: boolean }

/**
 * Envío del enlace de recuperación. Usa Resend por HTTP para no añadir
 * dependencias; si faltan credenciales devuelve `delivered: false` y el
 * llamador decide (en desarrollo muestra el enlace, en el resto responde
 * genérico). Nunca registra correos ni tokens.
 */
export async function sendOrderRecoveryEmail(
  { to, orderLabel, link }: RecoveryMail,
): Promise<MailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.JOVY_MAIL_FROM?.trim()
  if (!apiKey || !from) return { delivered: false }

  const subject = `Tu pedido ${orderLabel} · JovyCandy`
  const text = [
    `Pedido ${orderLabel}`,
    "",
    "Abre este enlace para ver el estado de tu compra:",
    link,
    "",
    "El enlace caduca en 30 días. Si no solicitaste este correo, ignóralo.",
  ].join("\n")
  const html = [
    `<p>Pedido <strong>${orderLabel}</strong></p>`,
    `<p><a href="${link}">Ver el estado de tu compra</a></p>`,
    "<p>El enlace caduca en 30 días. Si no solicitaste este correo, ignóralo.</p>",
  ].join("")

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, text, html }),
      signal: AbortSignal.timeout(8_000),
    })
    if (!response.ok) {
      console.warn("[order-recovery] proveedor de correo respondió", response.status)
      return { delivered: false }
    }
    return { delivered: true }
  } catch (error) {
    console.warn(
      "[order-recovery] no se pudo contactar al proveedor de correo:",
      error instanceof Error ? error.name : "error",
    )
    return { delivered: false }
  }
}
