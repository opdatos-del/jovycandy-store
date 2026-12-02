import { MedusaError } from "@medusajs/framework/utils"

/**
 * El cambio de canal requiere reconstruir precios y conciliar pagos existentes.
 * Hasta disponer de ese flujo explícito, ningún carrito existente cambia canal.
 */
export function assertCartChannelUnchanged(data: unknown): void {
  if (!data || typeof data !== "object") {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No se pudo validar el canal del carrito.")
  }
  const { input, cart } = data as {
    input?: { sales_channel_id?: unknown }
    cart?: { sales_channel_id?: unknown }
  }
  const current = cart?.sales_channel_id
  const requested = input?.sales_channel_id
  if (typeof current !== "string" || !current.trim() ||
    (requested !== undefined && (typeof requested !== "string" || requested !== current))) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "No se puede cambiar el canal de un carrito existente.",
    )
  }
}
