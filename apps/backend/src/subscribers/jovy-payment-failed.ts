import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  MathBN,
  Modules,
  PaymentActions,
  PaymentWebhookEvents,
} from "@medusajs/framework/utils"

import { renderPaymentFailedEmail } from "@jovy/lib/jovy/customer-email"
import { sendMail } from "@jovy/lib/jovy/mailer"

type WebhookPayload = {
  provider?: string
  payload?: {
    rawData?: { type?: string; data?: number[] }
    [key: string]: unknown
  }
}

type PaymentSessionRow = {
  id: string
  amount: number | { toString(): string }
  currency_code: string
  data: Record<string, unknown>
  payment_collection_id: string
  metadata?: Record<string, unknown> | null
}

type PaymentService = {
  getWebhookActionAndData: (input: WebhookPayload) => Promise<{
    action?: string
    data?: { session_id?: string }
  }>
  retrievePaymentSession: (id: string) => Promise<PaymentSessionRow>
  updatePaymentSession: (input: {
    id: string
    data: Record<string, unknown>
    currency_code: string
    amount: PaymentSessionRow["amount"]
    metadata: Record<string, unknown>
  }) => Promise<unknown>
}

function formatAmount(amount: PaymentSessionRow["amount"], currency: string) {
  const value = MathBN.convert(amount as never).toNumber()
  try {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(value)
  } catch {
    return `${value} ${currency.toUpperCase()}`
  }
}

type SubscriberContainer = SubscriberArgs<WebhookPayload>["container"]

async function resolveCartEmail(
  container: SubscriberContainer,
  paymentCollectionId: string,
): Promise<string | null> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: links } = await query.graph({
    entity: "cart_payment_collection",
    fields: ["cart_id"],
    filters: { payment_collection_id: paymentCollectionId },
  })
  const cartId = (links as Array<{ cart_id?: string }>)[0]?.cart_id
  if (!cartId) return null

  const { data: carts } = await query.graph({
    entity: "cart",
    fields: ["id", "email"],
    filters: { id: cartId },
  })
  return (carts as Array<{ email?: string | null }>)[0]?.email ?? null
}

async function notifyPaymentFailure(
  paymentService: PaymentService,
  session: PaymentSessionRow,
  email: string,
): Promise<void> {
  await paymentService.updatePaymentSession({
    id: session.id,
    data: session.data,
    currency_code: session.currency_code,
    amount: session.amount,
    metadata: {
      ...(session.metadata ?? {}),
      jovy_failure_email_at: new Date().toISOString(),
    },
  })

  const storefront = (process.env.PUBLIC_STOREFRONT_URL ?? "http://localhost:3000").replace(/\/+$/, "")
  const message = renderPaymentFailedEmail({
    amount: formatAmount(session.amount, session.currency_code),
    cartUrl: `${storefront}/es/carrito`,
  })
  const result = await sendMail({
    to: email,
    subject: "No pudimos procesar tu pago · JovyCandy",
    text: message.text,
    html: message.html,
  })
  if (!result.delivered) {
    console.warn(`[payment-failed] correo no entregado (${result.transport})`)
  }
}

async function processFailedWebhook(
  input: WebhookPayload,
  container: SubscriberContainer,
): Promise<void> {
  if (input.payload?.rawData?.type === "Buffer" && Array.isArray(input.payload.rawData.data)) {
    input.payload.rawData = Buffer.from(input.payload.rawData.data) as never
  }

  const paymentService = container.resolve(Modules.PAYMENT) as unknown as PaymentService
  const processed = await paymentService.getWebhookActionAndData(input)
  if (processed.action !== PaymentActions.FAILED || !processed.data?.session_id) return

  const session = await paymentService.retrievePaymentSession(processed.data.session_id)
  if (session.metadata?.jovy_failure_email_at) return

  const email = await resolveCartEmail(container, session.payment_collection_id)
  if (!email) return

  await notifyPaymentFailure(paymentService, session, email)
}

/**
 * Medusa ignora los webhooks de pago fallido, así que el cliente nunca se
 * enteraba. Este subscriber escucha el mismo evento, resuelve el carrito por la
 * colección de pago y envía un aviso con enlace para reintentar.
 *
 * Se marca la sesión antes de enviar para no duplicar correos si Stripe
 * reintenta el webhook.
 */
export default async function jovyPaymentFailed({
  event,
  container,
}: SubscriberArgs<WebhookPayload>) {
  if (event.name !== PaymentWebhookEvents.WebhookReceived) return

  setImmediate(() => {
    void (async () => {
      try {
        await processFailedWebhook(event.data, container)
      } catch (error) {
        console.error(
          `[payment-failed] no se pudo avisar: ${error instanceof Error ? error.message : "error"}`,
        )
      }
    })()
  })
}

export const config: SubscriberConfig = {
  event: [PaymentWebhookEvents.WebhookReceived],
  context: { subscriberId: "jovy-payment-failed" },
}
