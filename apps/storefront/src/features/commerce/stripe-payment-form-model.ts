const CONFIRM_ERROR_TYPES = ["card_error", "validation_error", "integration_error"]

export function shouldBlockSubmit(
  inFlight: boolean,
  verifyOnly: boolean,
  stripe: unknown,
  elements: unknown,
  ready: boolean,
): boolean {
  if (inFlight) return true
  if (verifyOnly) return false
  return !stripe || !elements || !ready
}

export function paymentConfirmError(error: { type?: string } | undefined): boolean {
  return Boolean(error?.type && CONFIRM_ERROR_TYPES.includes(error.type))
}

export function confirmErrorMessage(message: string | undefined, spanish: boolean): string {
  return message ?? (spanish ? "Revisa los datos del pago." : "Check the payment details.")
}

export function declinedPaymentMessage(spanish: boolean): string {
  return spanish ? "Pago rechazado. Usa otra tarjeta." : "Payment declined. Try another card."
}

export function paymentFailureMessage(verifying: boolean, spanish: boolean): string {
  return verifying
    ? (spanish ? "El pedido todavía no está confirmado. Consulta su estado antes de volver a pagar." : "Your order is not confirmed yet. Check its status before paying again.")
    : (spanish ? "No se pudo verificar el total. Vuelve al resumen antes de pagar." : "We couldn't verify the total. Return to the summary before paying.")
}
