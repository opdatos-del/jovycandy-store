import { MedusaError } from "@medusajs/framework/utils"
import { resolveCommercialMode, type CommercialMode } from "@jovy/lib/jovy/product-editorial"
import type { QueryGraph } from "@jovy/lib/jovy/product-editorial-graph"

/**
 * Resolución de modalidad comercial para los hooks del carrito. Toda la E/S se
 * inyecta para que la regla sea comprobable sin arrancar Medusa. La decisión se
 * toma siempre en servidor: el cliente nunca aporta `product_id` ni metadata.
 */

export type CommercialModeEditorialService = {
  listProductEditorials: (
    filters: Record<string, unknown>,
  ) => Promise<Array<{ product_id: string; commercial_mode?: CommercialMode | null }>>
}

export type CommercialModeDeps = {
  query: QueryGraph
  editorialService: CommercialModeEditorialService
  catalogueService: {
    listCatalogueCategories: () => Promise<Array<{
      active: boolean
      coming_soon: boolean
      medusa_category_id?: string | null
    }>>
  }
  /** Aviso acotado cuando la tabla editorial aún no existe (arranque/db:migrate). */
  onMissingTable?: (error: unknown) => void
  /** Diagnóstico saneado para fallos de validación no esperados. */
  onValidationError?: (error: unknown) => void
}

function addVariantId(value: unknown, ids: Set<string>): void {
  if (typeof value === "string" && value.trim()) ids.add(value.trim())
}

function addFromItems(items: unknown, ids: Set<string>): void {
  if (!Array.isArray(items)) return
  for (const item of items) {
    if (!item || typeof item !== "object") continue
    addVariantId((item as Record<string, unknown>).variant_id, ids)
  }
}

/**
 * Extrae los `variant_id` de los tres hooks de carrito. Se leen del `input` y
 * del `cart` del servidor; nunca de `metadata` ni de un `product_id` enviado por
 * el cliente. Se agrupan para resolverlos en una sola consulta.
 */
export function extractVariantIds(data: unknown): string[] {
  const ids = new Set<string>()
  if (!data || typeof data !== "object") return []

  const root = data as Record<string, unknown>
  const input = root.input
  if (input && typeof input === "object") {
    const source = input as Record<string, unknown>
    addVariantId(source.variant_id, ids)
    addFromItems(source.items, ids)
    if (source.update && typeof source.update === "object") {
      addVariantId((source.update as Record<string, unknown>).variant_id, ids)
    }
  }

  const cart = root.cart
  if (cart && typeof cart === "object") addFromItems((cart as Record<string, unknown>).items, ids)

  return [...ids]
}

/** Error de esquema de PostgreSQL (o SQLite) por tabla editorial no migrada. */
export function isEditorialTableMissing(error: unknown): boolean {
  if (!error || typeof error !== "object") return false
  const message = "message" in error && typeof error.message === "string" ? error.message : String(error)
  return message.includes("jovy_product_editorial") && /(does not exist|not exist|undefined table|no such table|42P01)/i.test(message)
}

/** Resuelve cada variante a su producto con una sola consulta al graph. */
export async function resolveVariantProductIds(
  query: QueryGraph,
  variantIds: readonly string[],
): Promise<string[]> {
  if (!variantIds.length) return []
  const { data } = await query.graph({
    entity: "product_variant",
    fields: ["id", "product_id"],
    filters: { id: [...variantIds] },
    pagination: { take: Math.max(variantIds.length, 50), skip: 0 },
  })

  const productIds = new Set<string>()
  const resolvedVariantIds = new Set<string>()
  for (const variant of data as Array<{ id?: string | null; product_id?: string | null }>) {
    if (typeof variant?.id !== "string" || typeof variant.product_id !== "string" || !variant.product_id.trim()) continue
    resolvedVariantIds.add(variant.id)
    productIds.add(variant.product_id)
  }

  // Un conjunto parcialmente resuelto no autoriza la compra: no se puede
  // garantizar la modalidad de todas las variantes del carrito.
  if (resolvedVariantIds.size !== variantIds.length || productIds.size === 0) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "No se pudo validar la disponibilidad del carrito.",
    )
  }

  return [...productIds]
}

/**
 * Rechaza el carrito si alguna variante resuelve a un producto con ficha
 * editorial explícita cuya modalidad efectiva no es SELLABLE (CATALOG_ONLY,
 * draft heredado o null histórico). Un producto sin ficha se considera vendible
 * porque ya fue publicado en Medusa; el catálogo lo sintetiza igual. Es
 * fail-closed ante fallos del subsistema editorial: si no se puede comprobar una
 * ficha existente, la compra se rechaza. Nunca muta el carrito.
 */
export async function assertVariantsSellable(
  data: unknown,
  deps: CommercialModeDeps,
  context?: { channelId: string; applyJovyRestrictions: boolean },
): Promise<boolean> {
  const variantIds = extractVariantIds(data)
  if (!variantIds.length) return true

  try {
    const productIds = await resolveVariantProductIds(deps.query, variantIds)
    const [records, categories] = await Promise.all([
      deps.editorialService.listProductEditorials({ product_id: productIds }),
      deps.catalogueService.listCatalogueCategories(),
    ])
    const restrictedIds = new Set(
      categories
        .filter((category) => category.coming_soon || !category.active)
        .map((category) => category.medusa_category_id)
        .filter((id): id is string => Boolean(id)),
    )
    if (restrictedIds.size || context) {
      const { data } = await deps.query.graph({
        entity: "product",
        fields: ["id", "categories.id", ...(context ? ["sales_channels.id", "status"] : [])],
        filters: { id: productIds },
        pagination: { take: Math.max(productIds.length, 50), skip: 0 },
      })
      const products = data as Array<{
        id: string
        status?: string
        categories?: Array<{ id: string }> | null
        sales_channels?: Array<{ id: string }> | null
      }>
      const resolved = new Set(products.map((product) => product.id))
      if (productIds.some((id) => !resolved.has(id)) || products.some((product) =>
        (context && (product.status !== "published" ||
          !Array.isArray(product.sales_channels) ||
          !product.sales_channels.some((channel) => channel.id === context.channelId))) ||
        ((context?.applyJovyRestrictions ?? true) && restrictedIds.size > 0 &&
          (!Array.isArray(product.categories) ||
          product.categories.some((category) => restrictedIds.has(category.id)))),
      )) {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Uno de los productos del carrito no está disponible para compra.",
        )
      }
    }
    const modes = new Map(
      records.map((record) => [record.product_id, resolveCommercialMode(record.commercial_mode)]),
    )

    for (const productId of productIds) {
      // Producto sin ficha ⇒ la publicación comercial de Medusa es la decisión
      // por defecto y se permite comprar; una ficha explícita CATALOG_ONLY,
      // draft o legacy null sigue bloqueando.
      const mode = modes.get(productId)
      if (modes.has(productId) && mode !== "SELLABLE") {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Uno de los productos del carrito no está disponible para compra.",
        )
      }
    }
    return true
  } catch (error) {
    if (error instanceof MedusaError) throw error
    if (isEditorialTableMissing(error)) {
      deps.onMissingTable?.(error)
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "La compra no está disponible temporalmente.",
      )
    }
    deps.onValidationError?.(error)
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "No se pudo validar la compra. Intenta de nuevo más tarde.",
    )
  }
}
