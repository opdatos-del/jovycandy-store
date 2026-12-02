import { MedusaError } from "@medusajs/framework/utils"
import {
  addToCartWorkflow,
  completeCartWorkflow,
  updateLineItemInCartWorkflow,
  updateCartWorkflow,
} from "@medusajs/medusa/core-flows"
import { assertVariantsSellable } from "@jovy/lib/jovy/commercial-mode"
import { buildCommercialModeDeps } from "@jovy/lib/jovy/commercial-mode-deps"
import { assertCartChannelUnchanged } from "@jovy/lib/jovy/cart-channel-transition"
import { resolveCartCommercialContext } from "@jovy/lib/jovy/commercial-channel"
import { assertCartPaymentIntegrity } from "@jovy/lib/jovy/payment-integrity"

/**
 * Registro de los hooks `validate` del carrito. Medusa importa los archivos de
 * `src/workflows/hooks` al cargar los workflows, así que basta con el efecto de
 * importar este módulo: no se registra nada en `medusa-config.ts`.
 *
 * Ocultar el botón "Comprar" no es una medida de seguridad; la modalidad se
 * comprueba aquí, en servidor, al añadir/actualizar/completar el carrito.
 */

type HookContainer = { resolve: (key: string) => unknown }

async function assertAllowed(data: unknown, container: HookContainer) {
  const deps = buildCommercialModeDeps(container)
  const cartId = (data as { cart?: { id?: string } })?.cart?.id
  const context = await resolveCartCommercialContext(deps.query, cartId)
  const allowed = await assertVariantsSellable(data, deps, context)
  if (allowed !== true) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "La compra no está disponible temporalmente.",
    )
  }
}

addToCartWorkflow.hooks.validate(async (data, { container }) => {
  await assertAllowed(data, container)
})

updateLineItemInCartWorkflow.hooks.validate(async (data, { container }) => {
  await assertAllowed(data, container)
})

completeCartWorkflow.hooks.validate(async (data, { container }) => {
  await assertAllowed(data, container)
  assertCartPaymentIntegrity((data as { cart?: Parameters<typeof assertCartPaymentIntegrity>[0] })?.cart)
})

updateCartWorkflow.hooks.validate(async (data) => {
  assertCartChannelUnchanged(data)
})
