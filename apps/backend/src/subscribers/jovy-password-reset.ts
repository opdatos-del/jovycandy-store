import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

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
 * Este subscriber cubre el acceso del Admin (actor_type `user`). Para clientes
 * de la tienda hace falta una ruta de restablecimiento en el storefront, que
 * todavía no existe; se omite para no enviar enlaces rotos.
 */
export default async function jovyPasswordReset({
  event,
  container,
}: SubscriberArgs<PasswordResetPayload>) {
  if (event.name !== "auth.password_reset") return

  const { entity_id: email, actor_type: actorType, token } = event.data ?? {}
  if (!email || !token) return

  if (actorType !== "user") {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER) as {
      info: (message: string) => void
    }
    logger.info("[password-reset] actor de tienda sin ruta de restablecimiento; correo omitido")
    return
  }

  const base = (process.env.PUBLIC_MEDUSA_URL ?? "http://localhost:9000").replace(/\/+$/, "")
  const link = `${base}/app/reset-password?token=${encodeURIComponent(token)}`
  const subject = "Restablece tu contraseña · JovyCandy Admin"
  const text = [
    "Recibimos una solicitud para restablecer la contraseña de tu cuenta de administración.",
    "",
    "Abre este enlace para elegir una nueva contraseña:",
    link,
    "",
    `El enlace caduca en ${ADMIN_RESET_TTL_MINUTES} minutos y solo puede usarse una vez.`,
    "Si no solicitaste este cambio, ignora este correo.",
  ].join("\n")
  const html = [
    "<p>Recibimos una solicitud para restablecer la contraseña de tu cuenta de administración.</p>",
    `<p><a href="${link}">Elegir una nueva contraseña</a></p>`,
    `<p>El enlace caduca en ${ADMIN_RESET_TTL_MINUTES} minutos y solo puede usarse una vez.</p>`,
    "<p>Si no solicitaste este cambio, ignora este correo.</p>",
  ].join("")

  const result = await sendMail({ to: email, subject, text, html })
  if (!result.delivered) {
    console.warn(`[password-reset] correo no entregado (${result.transport})`)
  }
}

export const config: SubscriberConfig = {
  event: ["auth.password_reset"],
  context: { subscriberId: "jovy-password-reset" },
}
