import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

import { renderAdminEmail } from "@jovy/lib/jovy/admin-email"
import { renderCustomerPasswordResetEmail } from "@jovy/lib/jovy/customer-email"
import { sendMail } from "@jovy/lib/jovy/mailer"

type PasswordResetPayload = {
  entity_id?: string
  actor_type?: string
  token?: string
}

const ADMIN_RESET_TTL_MINUTES = 15

/**
 * Medusa no envía el correo de restablecimiento por sí sola: emite
 * `auth.password_reset` con el token y deja el envío al proyecto.
 *
 * El Admin usa `/app/reset-password`; los clientes usan la página del
 * storefront, que a su vez valida el token de un solo uso contra Medusa.
 */
export default async function jovyPasswordReset({
  event,
  container,
}: SubscriberArgs<PasswordResetPayload>) {
  if (event.name !== "auth.password_reset") return

  const { entity_id: email, actor_type: actorType, token } = event.data ?? {}
  if (!email || !token) return

  if (actorType === "customer") {
    const storefront = (process.env.PUBLIC_STOREFRONT_URL ?? "http://localhost:3000").replace(/\/+$/, "")
    const link = `${storefront}/es/restablecer?token=${encodeURIComponent(token)}`
    const message = renderCustomerPasswordResetEmail(link)
    const result = await sendMail({
      to: email,
      subject: "Restablece tu contraseña · JovyCandy",
      text: message.text,
      html: message.html,
    })
    if (!result.delivered) {
      console.warn(`[password-reset] correo de cliente no entregado (${result.transport})`)
    }
    return
  }

  if (actorType !== "user") {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER) as {
      info: (message: string) => void
    }
    logger.info("[password-reset] actor sin plantilla de restablecimiento; correo omitido")
    return
  }

  const base = (process.env.PUBLIC_MEDUSA_URL ?? "http://localhost:9000").replace(/\/+$/, "")
  const link = `${base}/app/reset-password?token=${encodeURIComponent(token)}`
  const message = renderAdminEmail({
    eyebrow: "JovyCandy · Admin",
    title: "Restablece tu contraseña",
    lead: "Recibimos una solicitud para restablecer la contraseña de tu cuenta de administración.",
    ctaLabel: "Elegir nueva contraseña",
    ctaUrl: link,
    note: `El enlace caduca en ${ADMIN_RESET_TTL_MINUTES} minutos y solo puede usarse una vez. Si no solicitaste este cambio, ignora este correo.`,
  })

  const result = await sendMail({
    to: email,
    subject: "Restablece tu contraseña · JovyCandy Admin",
    text: message.text,
    html: message.html,
  })
  if (!result.delivered) {
    console.warn(`[password-reset] correo no entregado (${result.transport})`)
  }
}

export const config: SubscriberConfig = {
  event: ["auth.password_reset"],
  context: { subscriberId: "jovy-password-reset" },
}
