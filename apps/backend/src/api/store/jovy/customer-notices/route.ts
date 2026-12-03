import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { markCustomerNoticeRead, setCustomerMarketingEmail } from "@jovy/workflows/jovy-customer-space/notices"
import type { NoticeInput } from "./middlewares"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "jovy_customer_notice",
    fields: [
      "id", "kind", "order_id", "variant_id", "product_title", "variant_title",
      "product_handle", "created_at", "read_at",
    ],
    filters: { customer_id: req.auth_context.actor_id },
    pagination: { take: 20, order: { created_at: "DESC" } },
  })
  const { data: [preference] } = await query.graph({
    entity: "jovy_communication_preference",
    fields: ["marketing_email"],
    filters: { customer_id: req.auth_context.actor_id },
    pagination: { take: 1 },
  })
  const toIso = (value: unknown) =>
    value instanceof Date ? value.toISOString() : typeof value === "string" ? value : null
  const payload = {
    notices: (data as Array<Record<string, unknown>>).map((notice) => ({
      id: notice.id,
      kind: notice.kind,
      order_id: notice.order_id ?? null,
      variant_id: notice.variant_id ?? null,
      product_title: notice.product_title ?? null,
      variant_title: notice.variant_title ?? null,
      product_handle: notice.product_handle ?? null,
      created_at: toIso(notice.created_at),
      read_at: toIso(notice.read_at),
    })),
    marketingEmail: preference?.marketing_email === true,
  }
  const body = JSON.stringify(payload)
  res.status(200).type("application/json").setHeader("Content-Length", Buffer.byteLength(body))
  res.send(body)
}

export async function POST(req: AuthenticatedMedusaRequest<NoticeInput>, res: MedusaResponse) {
  const customerId = req.auth_context.actor_id
  const action = req.validatedBody
  const { result } = action.action === "read"
    ? await markCustomerNoticeRead(req.scope).run({ input: { customerId, id: action.id } })
    : await setCustomerMarketingEmail(req.scope).run({ input: { customerId, enabled: action.enabled } })
  return res.json(result)
}
