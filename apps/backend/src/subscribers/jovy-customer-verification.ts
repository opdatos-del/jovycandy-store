import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

import { renderCustomerVerificationEmail } from "@jovy/lib/jovy/customer-verification-email"
import { sendMail } from "@jovy/lib/jovy/mailer"

type VerificationRequestedPayload = {
  auth_identity_id?: string
  entity_id?: string
  entity_type?: string
  code?: string
  expires_at?: string | Date | null
}

type AuthIdentityRow = {
  id: string
  app_metadata?: Record<string, unknown> | null
}

/**
 * Medusa emite `auth.verification_requested` con el código OTP; el envío es
 * responsabilidad del proyecto. Solo se atiende la verificación de email de
 * clientes de tienda: si la identidad pertenece a un usuario del Admin se
 * omite, porque el Admin tiene su propio flujo de acceso.
 */
export default async function jovyCustomerVerification({
  event,
  container,
}: SubscriberArgs<VerificationRequestedPayload>) {
  if (event.name !== "auth.verification_requested") return

  const {
    auth_identity_id: authIdentityId,
    entity_id: email,
    entity_type: entityType,
    code,
    expires_at: expiresAt,
  } = event.data ?? {}
  if (!authIdentityId || !email || entityType !== "email" || !code) return

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { data } = await query.graph({
    entity: "auth_identity",
    fields: ["id", "app_metadata"],
    filters: { id: authIdentityId },
  })
  const identity = (data as AuthIdentityRow[])[0]
  if (!identity || identity.app_metadata?.user_id) return

  const message = renderCustomerVerificationEmail({ code, expiresAt })
  const result = await sendMail({
    to: email,
    subject: "Tu código de verificación · JovyCandy",
    text: message.text,
    html: message.html,
  })
  if (!result.delivered) {
    logger.warn(`[customer-verification] correo no entregado (${result.transport})`)
  }
}

export const config: SubscriberConfig = {
  event: ["auth.verification_requested"],
  context: { subscriberId: "jovy-customer-verification" },
}
