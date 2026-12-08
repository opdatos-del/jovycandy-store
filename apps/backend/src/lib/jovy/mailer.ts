import nodemailer, { type Transporter } from "nodemailer"

type MailMessage = {
  to: string
  subject: string
  text: string
  html: string
}

type MailResult = { delivered: boolean; transport: "smtp" | "resend" | "none" }

type SmtpConfiguration = {
  host: string
  port: number
  secure: boolean
  user?: string
  password?: string
}

const FROM_FALLBACK = "JovyCandy <pedidos@jovycandy.mx>"

function mailFrom() {
  return process.env.JOVY_MAIL_FROM?.trim() || FROM_FALLBACK
}

/**
 * SMTP configurado por variables. Sirve igual para Mailpit local
 * (`SMTP_HOST=127.0.0.1`, `SMTP_PORT=1025`), Mailtrap o un proveedor real.
 */
function smtpConfiguration(): SmtpConfiguration | null {
  const host = process.env.SMTP_HOST?.trim()
  if (!host) return null
  const port = Number(process.env.SMTP_PORT?.trim() || "1025")
  if (!Number.isFinite(port) || port <= 0) return null
  return {
    host,
    port,
    secure: process.env.SMTP_SECURE?.trim() === "true",
    user: process.env.SMTP_USER?.trim() || undefined,
    password: process.env.SMTP_PASS?.trim() || undefined,
  }
}

let cachedTransporter: { key: string; transporter: Transporter } | null = null

function smtpTransporter(config: SmtpConfiguration): Transporter {
  const key = `${config.host}:${config.port}:${config.user ?? ""}`
  if (cachedTransporter?.key === key) return cachedTransporter.transporter
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    ...(config.user
      ? { auth: { user: config.user, pass: config.password ?? "" } }
      : {}),
  })
  cachedTransporter = { key, transporter }
  return transporter
}

/**
 * Envía con SMTP si hay configuración; si no, con Resend. Sin ninguna de las
 * dos devuelve `delivered: false` y el llamador decide (en desarrollo se
 * muestra el enlace, en el resto la respuesta es genérica). Nunca registra
 * correos ni tokens.
 */
export async function sendMail(message: MailMessage): Promise<MailResult> {
  const from = mailFrom()

  const smtp = smtpConfiguration()
  if (smtp) {
    try {
      await smtpTransporter(smtp).sendMail({
        from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      })
      return { delivered: true, transport: "smtp" }
    } catch (error) {
      console.warn(
        "[mail] SMTP falló:",
        error instanceof Error ? error.name : "error",
      )
      return { delivered: false, transport: "smtp" }
    }
  }

  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) return { delivered: false, transport: "none" }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
      signal: AbortSignal.timeout(8_000),
    })
    if (!response.ok) {
      console.warn("[mail] Resend respondió", response.status)
      return { delivered: false, transport: "resend" }
    }
    return { delivered: true, transport: "resend" }
  } catch (error) {
    console.warn(
      "[mail] no se pudo contactar a Resend:",
      error instanceof Error ? error.name : "error",
    )
    return { delivered: false, transport: "resend" }
  }
}

export async function sendOrderRecoveryEmail(
  { to, orderLabel, link }: { to: string; orderLabel: string; link: string },
): Promise<MailResult> {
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
  return sendMail({ to, subject, text, html })
}

export async function sendOrderConfirmationEmail(
  { to, orderLabel, link, total }: { to: string; orderLabel: string; link: string; total: string },
): Promise<MailResult> {
  const subject = `Confirmamos tu pedido ${orderLabel} · JovyCandy`
  const text = [
    `Gracias por tu compra. Pedido ${orderLabel} por ${total}.`,
    "",
    "Sigue el estado de tu pedido aquí:",
    link,
    "",
    "Guarda este enlace: es tu acceso al seguimiento. Caduca en 30 días.",
  ].join("\n")
  const html = [
    `<p>Gracias por tu compra. Pedido <strong>${orderLabel}</strong> por <strong>${total}</strong>.</p>`,
    `<p><a href="${link}">Seguir el estado de tu pedido</a></p>`,
    "<p>Guarda este enlace: es tu acceso al seguimiento. Caduca en 30 días.</p>",
  ].join("")
  return sendMail({ to, subject, text, html })
}
