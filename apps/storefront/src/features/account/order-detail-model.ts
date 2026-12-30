export function orderDetailErrorMessage(reason: unknown, spanish: boolean): string {
  if (reason instanceof Error) return reason.message
  return spanish ? "No se pudo cargar el pedido." : "We couldn't load the order."
}
