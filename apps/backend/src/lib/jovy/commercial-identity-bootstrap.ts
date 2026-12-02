import { MedusaError } from "@medusajs/framework/utils"
import { updateStoresWorkflow } from "@medusajs/medusa/core-flows"
import type { QueryGraph } from "./product-editorial-graph"
import { resolveJovyChannel } from "./commercial-channel"

/**
 * Inicialización de la identidad comercial Jovy en `Store.metadata`.
 *
 * La identidad es explícita y persistente: nunca se deduce del nombre del
 * canal, de la posición en una lista ni de un identificador enviado por el
 * cliente. Si ya existe, solo se valida; las contradicciones abortan en lugar
 * de "corregirse" eligiendo otro canal.
 */

type StoreRow = {
  id?: string
  metadata?: Record<string, unknown> | null
  default_sales_channel_id?: string | null
}

type ChannelRow = { id?: string; is_disabled?: boolean }

export type JovyIdentityStatus = "created" | "validated"

export type JovyIdentityResult = {
  storeId: string
  channelId: string
  status: JovyIdentityStatus
  metadataPreserved: boolean
}

export type InitializeOptions = {
  /** Autoriza escribir la identidad solo en un flujo de aprovisionamiento. */
  authorizeInit: boolean
  /** Solo lectura: valida sin crear ni modificar nada. */
  checkOnly?: boolean
  /** Entrada explícita de aprovisionamiento; se valida antes de usarse. */
  configuredChannelId?: string
  /** Clave publishable de Jovy que debe quedar vinculada al canal. */
  jovyPublishableKeyId?: string
}

async function readSingleStore(query: QueryGraph): Promise<StoreRow> {
  const { data } = await query.graph({
    entity: "store",
    fields: ["id", "metadata", "default_sales_channel_id"],
    pagination: { take: 2, skip: 0 },
  })
  const stores = data as StoreRow[]
  if (stores.length !== 1 || typeof stores[0]?.id !== "string") {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "Se requiere exactamente una Store para inicializar la identidad Jovy.",
    )
  }
  return stores[0]
}

async function readEnabledChannel(query: QueryGraph, channelId: string): Promise<ChannelRow> {
  const { data } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "is_disabled"],
    filters: { id: channelId },
    pagination: { take: 2, skip: 0 },
  })
  const channels = data as ChannelRow[]
  if (channels.length !== 1 || channels[0]?.id !== channelId || channels[0].is_disabled !== false) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `El canal ${channelId} no existe o está deshabilitado.`,
    )
  }
  return channels[0]
}

/** Resuelve el único canal candidato cuando no hay configuración explícita. */
async function resolveUniqueEnabledChannel(query: QueryGraph): Promise<string> {
  const { data } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "is_disabled"],
    pagination: { take: 1_000, skip: 0 },
  })
  const enabled = (data as ChannelRow[]).filter(
    (channel) => typeof channel.id === "string" && channel.is_disabled !== true,
  )
  if (enabled.length !== 1) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      `No hay una relación única e inequívoca: ${enabled.length} canales habilitados. ` +
        "Configure JOVY_SALES_CHANNEL_ID o registre la identidad de forma administrativa.",
    )
  }
  return enabled[0].id as string
}

/** Comprueba la asociación de la key sin modificarla. */
export async function assertJovyKeyLink(
  query: QueryGraph,
  keyId: string,
  channelId: string,
): Promise<"linked" | "unlinked"> {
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
  if (keys.length !== 1 || key.id !== keyId || key.type !== "publishable" ||
    (revokedAt !== null && (!Number.isFinite(revokedAt) || revokedAt <= Date.now()))) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "La publishable key Jovy no existe, no es pública o está revocada.",
    )
  }
  const links = (key.sales_channels ?? []).map((channel) => channel?.id)
  if (links.some((id) => id !== channelId)) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "La publishable key Jovy ya está asociada a otro canal; no se crea un segundo vínculo.",
    )
  }
  return links.includes(channelId) ? "linked" : "unlinked"
}

/**
 * Inicializa o valida la identidad Jovy. En modo `authorizeInit: false` nunca
 * escribe: solo admite una identidad ya persistida y válida.
 */
export async function initializeJovyCommercialIdentity(
  container: { resolve: (key: string) => unknown },
  query: QueryGraph,
  options: InitializeOptions,
): Promise<JovyIdentityResult> {
  const store = await readSingleStore(query)
  const storeId = store.id as string
  const persisted = store.metadata?.jovy_sales_channel_id

  if (typeof persisted === "string" && persisted.trim() && persisted === persisted.trim()) {
    await readEnabledChannel(query, persisted)
    if (options.configuredChannelId !== undefined && options.configuredChannelId !== persisted) {
      throw new MedusaError(
        MedusaError.Types.CONFLICT,
        "La configuración de aprovisionamiento contradice la identidad Jovy persistida. " +
          "No se reemplaza automáticamente.",
      )
    }
    if (options.jovyPublishableKeyId) {
      await assertJovyKeyLink(query, options.jovyPublishableKeyId, persisted)
    }
    const resolved = await resolveJovyChannel(query)
    if (resolved !== persisted) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        "El resolver no devolvió la identidad persistida.",
      )
    }
    return { storeId, channelId: persisted, status: "validated", metadataPreserved: true }
  }

  if (options.checkOnly) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "La identidad Jovy no está registrada; el modo check no la crea.",
    )
  }
  if (!options.authorizeInit) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "La identidad Jovy no está registrada y el flujo no está autorizado para inicializarla.",
    )
  }

  const candidate = options.configuredChannelId !== undefined
    ? options.configuredChannelId
    : await resolveUniqueEnabledChannel(query)
  if (typeof candidate !== "string" || !candidate.trim() || candidate !== candidate.trim()) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "El canal de aprovisionamiento no es válido.")
  }
  await readEnabledChannel(query, candidate)

  const metadata = { ...(store.metadata ?? {}) }
  metadata.jovy_sales_channel_id = candidate

  await updateStoresWorkflow(container as never).run({
    input: { selector: { id: storeId }, update: { metadata } },
  })

  const { data } = await query.graph({
    entity: "store",
    fields: ["id", "metadata"],
    filters: { id: storeId },
    pagination: { take: 1, skip: 0 },
  })
  const reread = (data as StoreRow[])[0]
  if (reread?.metadata?.jovy_sales_channel_id !== candidate) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "La identidad Jovy no se persistió correctamente en Store.metadata.",
    )
  }
  const before = store.metadata ?? {}
  const after = reread.metadata ?? {}
  const metadataPreserved = Object.keys(before).every(
    (key) => key === "jovy_sales_channel_id" || JSON.stringify(before[key]) === JSON.stringify(after[key]),
  )
  const resolved = await resolveJovyChannel(query)
  if (resolved !== candidate) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "El resolver no devolvió el canal recién persistido.",
    )
  }
  if (options.jovyPublishableKeyId) {
    await assertJovyKeyLink(query, options.jovyPublishableKeyId, candidate)
  }
  return { storeId, channelId: candidate, status: "created", metadataPreserved }
}
