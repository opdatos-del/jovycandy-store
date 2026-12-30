import { MedusaError } from "@medusajs/framework/utils"

import {
  assertAllowedPaymentProvider,
  STRIPE_PAYMENT_PROVIDER,
} from "@jovy/lib/jovy/payment-provider-policy"

/**
 * Integridad de pago en la finalización del carrito.
 *
 * Medusa valida que exista una sesión procesable, pero no compara el monto de
 * la Payment Collection/Session con el total vigente del carrito. Sin esta
 * comprobación, un carrito modificado después de crear la sesión podría
 * completarse con un importe anterior. La regla se ejecuta en el hook del
 * workflow, por lo que también cubre invocaciones internas.
 */

type PaymentSession = {
  id?: string
  provider_id?: string
  amount?: unknown
  currency_code?: unknown
  data?: {
    amount?: unknown
    currency?: unknown
    livemode?: unknown
  } | null
}

type PaymentCollection = {
  id?: string
  amount?: unknown
  currency_code?: unknown
  payment_sessions?: PaymentSession[] | null
}

export type CartWithPayment = {
  id?: string
  total?: unknown
  currency_code?: unknown
  payment_collection?: PaymentCollection | null
}

function invalid(message: string): never {
  throw new MedusaError(MedusaError.Types.NOT_ALLOWED, message)
}

function requireCart(cart: CartWithPayment | null | undefined): CartWithPayment {
  if (!cart || typeof cart !== "object") invalid("No se pudo validar el pago del carrito.")
  return cart
}

function assertCartTotal(cart: CartWithPayment): number {
  const total = cart.total
  if (typeof total !== "number" || !Number.isFinite(total) || total < 0) {
    invalid("No se pudo validar el total del carrito.")
  }
  return total
}

function assertCollectionMatchesCart(cart: CartWithPayment, total: number): PaymentCollection {
  const collection = cart.payment_collection
  if (!collection || typeof collection !== "object" ||
    typeof collection.amount !== "number" || collection.amount !== total ||
    collection.currency_code !== cart.currency_code) {
    invalid("El pago ya no coincide con el carrito. Vuelve a revisar el total.")
  }
  return collection
}

function assertSessionMatchesCart(
  session: PaymentSession,
  cart: CartWithPayment,
  total: number,
): void {
  if (!session || typeof session !== "object" ||
    typeof session.amount !== "number" || session.amount !== total ||
    session.currency_code !== cart.currency_code) {
    invalid("El pago ya no coincide con el carrito. Vuelve a revisar el total.")
  }
  assertAllowedPaymentProvider(session.provider_id)
  if (session.provider_id === STRIPE_PAYMENT_PROVIDER) {
    const intent = session.data
    if (!intent || intent.livemode !== false ||
      intent.currency !== cart.currency_code ||
      typeof intent.amount !== "number" || intent.amount !== Math.round(total * 100)) {
      invalid("El pago de Stripe ya no coincide con el carrito.")
    }
  }
}

export function assertCartPaymentIntegrity(cart: CartWithPayment | null | undefined): void {
  const validCart = requireCart(cart)
  const total = assertCartTotal(validCart)
  // Un carrito de total cero no requiere proveedor; Medusa lo permite.
  if (total <= 0) return

  const collection = assertCollectionMatchesCart(validCart, total)
  const sessions = collection.payment_sessions
  if (!Array.isArray(sessions) || sessions.length === 0) {
    invalid("El carrito no tiene una sesión de pago válida.")
  }
  for (const session of sessions) {
    assertSessionMatchesCart(session, validCart, total)
  }
}
