import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

import { createGuestOrderToken, resolveGuestOrderSecret } from "@jovy/lib/jovy/order-access"
import { sendOrderRecoveryEmail } from "@jovy/lib/jovy/mailer"
import {
  consumeOrderRecovery,
  emailsMatch,
  parseOrderReference,
  publicOrderRecoverySchema,
} from "@jovy/lib/jovy/order-recovery"
import { resolveDeploymentEnvironment } from "@jovy/lib/jovy/runtime-configuration"

type OrderRow = { id?: string; display_id?: number | null; email?: string | null }

type ParsedReference = NonNullable<ReturnType<typeof parseOrderReference>>

function orderFilters(reference: ParsedReference) {
  return reference.kind === "id"
    ? { id: reference.id }
    : { display_id: String(reference.displayId) }
}

function previewEnabled(): boolean {
  return (
    process.env.JOVY_ORDER_RECOVERY_PREVIEW?.trim() === "true" &&
    process.env.JOVY_DEMO_MODE?.trim() === "true" &&
    resolveDeploymentEnvironment() === "development"
  )
}

async function sendRecoveryLink(order: OrderRow & { id: string }, secret: string) {
  const storefront = (process.env.PUBLIC_STOREFRONT_URL ?? "http://localhost:3000")
    .replace(/\/+$/, "")
  const token = createGuestOrderToken(order.id, secret)
  const link = `${storefront}/es/pedido/${encodeURIComponent(order.id)}?token=${encodeURIComponent(token)}`
  const mail = await sendOrderRecoveryEmail({
    to: order.email as string,
    orderLabel: `#${order.display_id ?? ""}`.trim(),
    link,
  })
  return { delivered: mail.delivered, link }
}

/**
 * Envía por correo el enlace firmado del pedido cuando el folio y el correo
 * coinciden. Responde 202 siempre que la solicitud sea válida: no confirma si
 * el pedido existe, si el correo es el correcto ni si el envío salió.
 *
 * El `previewUrl` solo se devuelve en un laboratorio demo explícito mediante
 * `JOVY_ORDER_RECOVERY_PREVIEW=true`. Nunca se activa solo por `DEPLOYMENT_ENV`.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = publicOrderRecoverySchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: "La solicitud no es válida" })
  }

  const reference = parseOrderReference(parsed.data.order)
  const ip = req.ip || "unknown"
  const limit = consumeOrderRecovery(ip, parsed.data.order.toLowerCase())
  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfterSeconds))
    return res.status(429).json({ message: "Espera antes de solicitar otro enlace" })
  }
  if (!reference) {
    return res.status(202).json({ accepted: true })
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "email"],
    filters: orderFilters(reference),
  })
  const order = (data as OrderRow[]).find((row) =>
    emailsMatch(row.email, parsed.data.email),
  )
  if (!order?.id) {
    return res.status(202).json({ accepted: true })
  }

  const secret = resolveGuestOrderSecret()
  if (!secret) {
    console.error("[order-recovery] JOVY_COMMERCE_SECRET no está configurado")
    return res.status(202).json({ accepted: true })
  }

  const { delivered, link } = await sendRecoveryLink(order as OrderRow & { id: string }, secret)

  const body: { accepted: true; previewUrl?: string } = { accepted: true }
  if (!delivered && previewEnabled()) {
    body.previewUrl = link
  }
  return res.status(202).json(body)
}
