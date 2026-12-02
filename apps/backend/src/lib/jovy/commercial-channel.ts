import { MedusaError } from "@medusajs/framework/utils"
import type { QueryGraph } from "./product-editorial-graph"

/**
 * Lee la designación explícita de la metadata administrativa de la tienda.
 * La configuración no debe proceder de una clave pública ni de una petición.
 */
export async function resolveJovyChannel(query: QueryGraph): Promise<string> {
  const { data } = await query.graph({
    entity: "store",
    fields: ["id", "metadata"],
    pagination: { take: 2, skip: 0 },
  })
  const stores = data as Array<{ metadata?: Record<string, unknown> | null }>
  const id = stores.length === 1 ? stores[0].metadata?.jovy_sales_channel_id : undefined
  if (typeof id !== "string" || !id.trim() || id !== id.trim()) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Identidad comercial Jovy inválida.")
  }
  const result = await query.graph({
    entity: "sales_channel",
    fields: ["id", "is_disabled"],
    filters: { id },
    pagination: { take: 2, skip: 0 },
  })
  const channels = result.data as Array<{ id?: string; is_disabled?: boolean }>
  if (channels.length !== 1 || channels[0].id !== id || channels[0].is_disabled !== false) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Identidad comercial Jovy inválida.")
  }
  return id
}

/** Comprueba la clave de aprovisionamiento sin modificar vínculos ni metadata. */
export async function checkJovyBootstrapIdentity(
  query: QueryGraph,
  keyId: string,
  configuredChannel?: string,
): Promise<string> {
  if (!keyId || keyId !== keyId.trim()) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Falta la identidad de la publishable key Jovy.")
  }
  const channelId = await resolveJovyChannel(query)
  if (configuredChannel !== undefined && configuredChannel !== channelId) {
    throw new MedusaError(MedusaError.Types.CONFLICT, "El canal configurado no coincide con la identidad Jovy persistida.")
  }
  const { data } = await query.graph({
    entity: "api_key",
    fields: ["id", "type", "revoked_at", "sales_channels.id"],
    filters: { id: keyId },
    pagination: { take: 2, skip: 0 },
  })
  const keys = data as Array<{
    id?: string
    type?: string
    revoked_at?: string | Date | null
    sales_channels?: Array<{ id?: string } | null> | null
  }>
  const key = keys[0]
  const revokedAt = key?.revoked_at == null ? null : new Date(key.revoked_at).getTime()
  const channels = key?.sales_channels
  if (keys.length !== 1 || key.id !== keyId || key.type !== "publishable" ||
    (revokedAt !== null && (!Number.isFinite(revokedAt) || revokedAt <= Date.now())) ||
    !Array.isArray(channels) || channels.length !== 1 || channels[0]?.id !== channelId) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "La publishable key Jovy no está activa o su asociación es inválida o ambigua.")
  }
  return channelId
}

/** Una key multicanal conserva restricciones si incluye el canal Jovy. */
export function shouldApplyJovyRestrictions(jovyChannel: string, channels: readonly string[]): boolean {
  if (!jovyChannel.trim() || !Array.isArray(channels) || !channels.length ||
    channels.some((id) => typeof id !== "string" || !id.trim() || id !== id.trim())) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Contexto comercial inválido.")
  }
  return channels.includes(jovyChannel)
}

/** El canal del carrito debe pertenecer al ámbito validado de la clave Store. */
export function assertKeyAllowsCartChannel(cartChannel: unknown, channels: unknown): void {
  if (typeof cartChannel !== "string" || !cartChannel.trim() ||
    !Array.isArray(channels) || !channels.length ||
    channels.some((id) => typeof id !== "string" || !id.trim()) ||
    !channels.includes(cartChannel)) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No se pudo validar el carrito del pago.")
  }
}

/** Resuelve el canal desde el carrito persistido; nunca desde la petición. */
export async function resolveCartCommercialContext(query: QueryGraph, cartId: unknown) {
  if (typeof cartId !== "string" || !cartId.trim()) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No se pudo validar el carrito.")
  }
  const [jovyChannel, result] = await Promise.all([
    resolveJovyChannel(query),
    query.graph({
      entity: "cart",
      fields: ["id", "sales_channel_id"],
      filters: { id: cartId },
      pagination: { take: 2, skip: 0 },
    }),
  ])
  const carts = result.data as Array<{ id?: string; sales_channel_id?: string | null }>
  const channelId = carts[0]?.sales_channel_id
  if (carts.length !== 1 || carts[0].id !== cartId ||
    typeof channelId !== "string" || !channelId.trim()) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No se pudo validar el carrito.")
  }
  return { channelId, applyJovyRestrictions: shouldApplyJovyRestrictions(jovyChannel, [channelId]) }
}
