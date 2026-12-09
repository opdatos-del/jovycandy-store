import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

import { renderAdminEmail } from "@jovy/lib/jovy/admin-email"
import { sendMail } from "@jovy/lib/jovy/mailer"

type InviteRow = {
  id?: string
  email?: string | null
  token?: string | null
  accepted?: boolean | null
  expires_at?: string | Date | null
}

type InviteEventPayload = Array<{ id?: string }> | { id?: string }

function inviteIds(data: InviteEventPayload | undefined): string[] {
  if (!data) return []
  const list = Array.isArray(data) ? data : [data]
  return list.map((item) => item?.id).filter((id): id is string => typeof id === "string" && !!id)
}

function expiryLabel(value: InviteRow["expires_at"]): string {
  if (!value) return "en los próximos días"
  try {
    return `el ${new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(new Date(value))}`
  } catch {
    return "en los próximos días"
  }
}

/**
 * Medusa emite `invite.created` y `invite.resent` con los IDs de la invitación;
 * no envía el correo por sí sola. Este subscriber entrega el enlace para que la
 * persona invitada cree su cuenta del Admin.
 */
export default async function jovyInviteEmail({
  event,
  container,
}: SubscriberArgs<InviteEventPayload>) {
  if (event.name !== "invite.created" && event.name !== "invite.resent") return

  const ids = inviteIds(event.data)
  if (!ids.length) return

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "invite",
    fields: ["id", "email", "token", "accepted", "expires_at"],
    filters: { id: ids },
  })
  const invites = data as InviteRow[]
  const base = (process.env.PUBLIC_MEDUSA_URL ?? "http://localhost:9000").replace(/\/+$/, "")

  for (const invite of invites) {
    if (!invite.email || !invite.token || invite.accepted) continue
    const link = `${base}/app/invite?token=${encodeURIComponent(invite.token)}`
    const message = renderAdminEmail({
      eyebrow: "JovyCandy · Admin",
      title: "Te invitaron al Admin",
      lead: "Crea tu cuenta para administrar catálogo, pedidos y contenido de JovyCandy.",
      ctaLabel: "Crear mi cuenta",
      ctaUrl: link,
      note: `La invitación caduca ${expiryLabel(invite.expires_at)} y solo puede usarse una vez. Si no esperabas esta invitación, ignora este correo.`,
    })
    const result = await sendMail({
      to: invite.email,
      subject: "Te invitaron al Admin de JovyCandy",
      text: message.text,
      html: message.html,
    })
    if (!result.delivered) {
      console.warn(`[invite-email] correo no entregado para ${invite.id} (${result.transport})`)
    }
  }
}

export const config: SubscriberConfig = {
  event: ["invite.created", "invite.resent"],
  context: { subscriberId: "jovy-invite-email" },
}
