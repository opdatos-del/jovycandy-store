import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, remoteQueryObjectFromString } from "@medusajs/framework/utils"
import { assertVariantsSellable } from "@jovy/lib/jovy/commercial-mode"
import type { QueryGraph } from "@jovy/lib/jovy/product-editorial-graph"
import { buildCommercialModeDeps } from "@jovy/lib/jovy/commercial-mode-deps"
import { assertKeyAllowsCartChannel, resolveCartCommercialContext } from "@jovy/lib/jovy/commercial-channel"
import { assertAllowedPaymentProvider } from "@jovy/lib/jovy/payment-provider-policy"

async function resolveCartId(req: MedusaRequest): Promise<string> {
  if (req.params.id) {
    const remoteQuery = req.scope.resolve(ContainerRegistrationKeys.REMOTE_QUERY) as (
      input: unknown,
    ) => Promise<Array<{ cart_id?: string | null }>>
    const relations = await remoteQuery(remoteQueryObjectFromString({
      entryPoint: "cart_payment_collection",
      variables: { filters: { payment_collection_id: req.params.id } },
      fields: ["cart_id"],
    }))
    if (relations.length !== 1 || !relations[0].cart_id) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No se pudo validar el carrito del pago.")
    }
    return relations[0].cart_id
  }

  const body = req.body as { cart_id?: unknown } | undefined
  if (typeof body?.cart_id !== "string" || !body.cart_id.trim()) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Se requiere un carrito válido.")
  }
  return body.cart_id
}

async function loadValidCart(query: QueryGraph, cartId: string) {
  const { data } = await query.graph({
    entity: "cart",
    fields: ["id", "sales_channel_id", "items.variant_id"],
    filters: { id: cartId },
  })
  const cart = data[0] as {
    id?: string
    sales_channel_id?: string | null
    items?: Array<{ variant_id?: string | null }>
  } | undefined
  if (data.length !== 1 || cart?.id !== cartId || !Array.isArray(cart.items) ||
    cart.items.some((item) => typeof item.variant_id !== "string" || !item.variant_id)) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No se pudo validar el carrito del pago.")
  }
  return cart
}

/**
 * Comprueba el carrito persistido antes de crear o actualizar sesiones de pago.
 * No modifica sesiones existentes ni decide cancelar autorizaciones.
 */
export async function validateCartPayment(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  try {
    const requestedProvider = (req.body as { provider_id?: unknown } | undefined)?.provider_id
    if (requestedProvider !== undefined) {
      assertAllowedPaymentProvider(requestedProvider)
    }

    const cartId = await resolveCartId(req)
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
    const cart = await loadValidCart(query, cartId)
    const keyContext = (req as MedusaRequest & {
      publishable_key_context?: { sales_channel_ids?: string[] }
    }).publishable_key_context
    assertKeyAllowsCartChannel(cart.sales_channel_id, keyContext?.sales_channel_ids)
    const context = await resolveCartCommercialContext(query, cartId)
    if (context.channelId !== cart.sales_channel_id) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No se pudo validar el carrito del pago.")
    }
    await assertVariantsSellable({ cart }, buildCommercialModeDeps(req.scope), context)
    next()
  } catch (error) {
    next(error)
  }
}
