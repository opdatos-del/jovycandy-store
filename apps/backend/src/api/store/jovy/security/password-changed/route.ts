import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError, Modules } from "@medusajs/framework/utils"

import { renderCustomerPasswordChangedEmail } from "@jovy/lib/jovy/customer-email"
import { sendMail } from "@jovy/lib/jovy/mailer"

/**
 * Envía la confirmación de contraseña cambiada. El storefront lo llama justo
 * después de actualizar la contraseña con el token de un solo uso y de volver a
 * iniciar sesión, así el aviso solo llega al correo del cliente autenticado.
 */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const customerId = req.auth_context.actor_id
  if (!customerId) {
    throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Authentication required")
  }

  const customerService = req.scope.resolve(Modules.CUSTOMER) as {
    retrieveCustomer: (id: string) => Promise<{ id: string; email?: string | null } | null>
  }
  const customer = await customerService.retrieveCustomer(customerId)
  if (!customer?.email) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Customer email not found")
  }

  const storefront = (process.env.PUBLIC_STOREFRONT_URL ?? "http://localhost:3000").replace(/\/+$/, "")
  const message = renderCustomerPasswordChangedEmail(`${storefront}/es/cuenta`)
  const result = await sendMail({
    to: customer.email,
    subject: "Tu contraseña cambió · JovyCandy",
    text: message.text,
    html: message.html,
  })

  res.status(202).json({ sent: result.delivered })
}
