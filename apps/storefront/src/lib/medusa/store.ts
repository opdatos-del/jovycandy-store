import "server-only"

import { createHash } from "node:crypto"
import {
  checkoutPaymentMode,
  MANUAL_PROVIDER,
  matchingStripeSession,
  PAYMENT_DISABLED_MESSAGE,
  STRIPE_PROVIDER,
  type NativePaymentSession,
} from "./checkout-payment-contract"
import { sortByWeight } from "@/lib/commerce/weight"
import {
  parseCardVisualOverrides,
  type CardVisualOverrides,
} from "@/lib/commerce/card-visual"
import {
  MEDUSA_BACKEND_URL as BACKEND,
  MEDUSA_PUBLISHABLE_API_KEY as PUBLISHABLE_KEY,
} from "@/lib/medusa/config"
import { publicMediaUrl } from "@/lib/media/public-url"
import {
  availabilityFor,
  unknownAvailability,
  type CartItemAvailability,
} from "@/lib/commerce/cart-availability"

/**
 * Cliente de lectura/escritura contra la Store API de Medusa.
 * Vive solo en servidor: la publishable key no es un secreto administrativo,
 * pero el carrito y las mutaciones siempre pasan por el BFF con cookie HttpOnly.
 */

const TIMEOUT_MS = 8_000
// Finalizar un pedido puede tardar más que una lectura: inventario, promociones
// y eventos corren dentro del workflow. No se usa para mutaciones de carrito.
const COMPLETE_TIMEOUT_MS = 12_000
const RETRY_DELAY_MS = 250

export class StoreApiError extends Error {
  status: number

  constructor(message: string, status = 500) {
    super(message)
    this.name = "StoreApiError"
    this.status = status
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "DELETE"
  body?: unknown
  cache?: RequestCache
  token?: string
  timeoutMs?: number
  /** Reintentos solo para operaciones idempotentes o garantizadas por Medusa. */
  retryOnTimeout?: number
  /** Estados transitorios que admiten reintento. Por defecto solo el timeout. */
  retryStatuses?: number[]
}

function storeHeaders(options: RequestOptions): Record<string, string> {
  return {
    "x-publishable-api-key": PUBLISHABLE_KEY,
    accept: "application/json",
    ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    ...(options.body ? { "content-type": "application/json" } : {}),
  }
}

function storeErrorMessage(
  payload: { message?: string; error?: string } | null,
  status: number,
): string {
  return payload?.message ??
    payload?.error ??
    (status === 404
      ? "El recurso no está disponible."
      : "No se pudo completar la operación comercial.")
}

function storeFetchError(error: unknown): StoreApiError {
  if (error instanceof StoreApiError) return error
  if (error instanceof Error && error.name === "AbortError") {
    return new StoreApiError("La tienda tardó demasiado en responder.", 504)
  }
  return new StoreApiError("No se pudo conectar con la tienda.", 503)
}

async function storeFetchOnce<T>(path: string, options: RequestOptions): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? TIMEOUT_MS,
  )
  const method = options.method ?? "GET"

  try {
    const response = await fetch(`${BACKEND}/store${path}`, {
      method,
      headers: storeHeaders(options),
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
      cache: options.cache ?? "no-store",
    })

    const payload = (await response.json().catch(() => null)) as
      | { message?: string; error?: string; type?: string }
      | null

    if (!response.ok) {
      throw new StoreApiError(storeErrorMessage(payload, response.status), response.status)
    }

    return payload as T
  } catch (error) {
    throw storeFetchError(error)
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Un timeout no siempre significa que Medusa no procesó la operación: el
 * socket puede haberse cerrado antes de la respuesta. Reintentar es seguro solo
 * cuando la operación es idempotente; para finalizar, Medusa devuelve el mismo
 * pedido si el carrito ya se completó.
 */
export async function storeFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET"
  // Las lecturas son idempotentes: si el socket se cerró antes de la respuesta,
  // un segundo intento evita un fallo espurio de navegación o checkout.
  const retries = options.retryOnTimeout ?? (method === "GET" ? 1 : 0)
  const attempts = 1 + Math.max(0, retries)
  const retryStatuses = options.retryStatuses ?? [504]
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await storeFetchOnce<T>(path, options)
    } catch (error) {
      const retryable =
        error instanceof StoreApiError && retryStatuses.includes(error.status)
      if (!retryable || attempt >= attempts) throw error
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
    }
  }
}

export type StoreRegion = {
  id: string
  name: string
  currency_code: string
}

export type CommerceVariant = {
  id: string
  title: string
  sku: string | null
  grams: number | null
  manageInventory: boolean
  allowBackorder: boolean
  inventoryQuantity: number | null
  price: number | null
  originalPrice: number | null
  onSale: boolean
  currencyCode: string | null
}

export type CommerceCategory = {
  id: string
  handle: string
  name: string
}

export type CommerceCollection = {
  id: string
  handle: string
  title: string
}

export type CommerceProduct = {
  id: string
  externalId: string | null
  handle: string
  title: string
  description: string | null
  thumbnail: string | null
  images: string[]
  specs: Array<{ label: string; value: string }>
  categories: CommerceCategory[]
  collection: CommerceCollection | null
  variants: CommerceVariant[]
  cardVisual: CardVisualOverrides | null
}

type RawVariant = {
  id?: string
  title?: string | null
  sku?: string | null
  weight?: number | null
  metadata?: Record<string, unknown> | null
  manage_inventory?: boolean | null
  allow_backorder?: boolean | null
  inventory_quantity?: number | null
  calculated_price?: {
    calculated_amount?: number | null
    original_amount?: number | null
    currency_code?: string | null
    calculated_price?: { price_list_type?: string | null } | null
  } | null
}

type RawProduct = {
  id?: string
  external_id?: string | null
  handle?: string | null
  title?: string | null
  description?: string | null
  thumbnail?: string | null
  images?: Array<{ url?: string | null }> | null
  metadata?: Record<string, unknown> | null
  categories?: Array<{ id?: string; handle?: string; name?: string }> | null
  collection?: { id?: string; handle?: string; title?: string } | null
  variants?: RawVariant[] | null
}

const PRODUCT_FIELDS =
  "id,external_id,title,description,handle,thumbnail,images.url,metadata,*categories,collection.id,collection.handle,collection.title,variants.id,variants.title,variants.sku,variants.weight,variants.metadata,variants.manage_inventory,variants.allow_backorder,variants.inventory_quantity,variants.calculated_price"

function normalizeSpecs(value: unknown): Array<{ label: string; value: string }> {
  if (!Array.isArray(value)) return []
  return value.filter(
    (spec): spec is { label: string; value: string } =>
      Boolean(
        spec &&
          typeof spec === "object" &&
          typeof (spec as { label?: unknown }).label === "string" &&
          typeof (spec as { value?: unknown }).value === "string",
      ),
  )
}

function normalizeCardVisualMetadata(metadata: unknown): unknown {
  if (!metadata || typeof metadata !== "object") return metadata
  const data = metadata as Record<string, unknown>
  const keys = [
    "card_hover_swap_url",
    "card_hover_overlay_url",
    "card_hover_full_url",
  ]
  let changed = false
  const copy: Record<string, unknown> = { ...data }
  for (const key of keys) {
    const current = copy[key]
    if (typeof current !== "string") continue
    const resolved = publicMediaUrl(current)
    if (resolved !== current) {
      copy[key] = resolved
      changed = true
    }
  }
  return changed ? copy : metadata
}

/**
 * Proyección pública de `product.metadata` para el visual de tarjetas.
 * La validación vive en `lib/commerce/card-visual`; aquí solo se normaliza el
 * producto comercial.
 */
function variantOnSale(
  priceListType: string | null | undefined,
  originalAmount: number | null | undefined,
  calculatedAmount: number | null | undefined,
): boolean {
  return priceListType === "sale" &&
    typeof originalAmount === "number" &&
    typeof calculatedAmount === "number" &&
    originalAmount > calculatedAmount
}

function normalizeVariant(variant: RawVariant & { id: string }): CommerceVariant {
  const calculated = variant.calculated_price
  const originalAmount = calculated?.original_amount
  const calculatedAmount = calculated?.calculated_amount
  const priceListType = calculated?.calculated_price?.price_list_type
  return {
    id: variant.id,
    title: variant.title ?? "",
    sku: variant.sku ?? null,
    grams: typeof variant.weight === "number" ? variant.weight : null,
    manageInventory: Boolean(variant.manage_inventory),
    allowBackorder: Boolean(variant.allow_backorder),
    inventoryQuantity:
      typeof variant.inventory_quantity === "number" ? variant.inventory_quantity : null,
    price: typeof calculatedAmount === "number" ? calculatedAmount : null,
    originalPrice: typeof originalAmount === "number" ? originalAmount : null,
    onSale: variantOnSale(priceListType, originalAmount, calculatedAmount),
    currencyCode: calculated?.currency_code ?? null,
  }
}

function normalizeCollection(raw: RawProduct["collection"]): CommerceCollection | null {
  if (!raw?.id || !raw.handle || !raw.title) return null
  return {
    id: raw.id,
    handle: raw.handle,
    title: raw.title,
  }
}

function normalizeCategories(raw: RawProduct["categories"]): CommerceCategory[] {
  return (raw ?? [])
    .filter(
      (category): category is { id: string; handle: string; name: string } =>
        Boolean(category.id && category.handle && category.name),
    )
    .map((category) => ({
      id: category.id,
      handle: category.handle,
      name: category.name,
    }))
}

function productImages(raw: RawProduct): string[] {
  return [
    ...new Set(
      [
        ...(raw.images ?? []).map((image) => publicMediaUrl(image.url)).filter((url): url is string => Boolean(url)),
        publicMediaUrl(raw.thumbnail) || null,
      ].filter((url): url is string => Boolean(url)),
    ),
  ]
}

function productCardVisual(raw: RawProduct): CommerceProduct["cardVisual"] {
  const visual = parseCardVisualOverrides(normalizeCardVisualMetadata(raw.metadata))
  if (!visual) return null
  return {
    ...visual,
    swapUrl: publicMediaUrl(visual.swapUrl) || null,
    overlayUrl: publicMediaUrl(visual.overlayUrl) || null,
    fullUrl: publicMediaUrl(visual.fullUrl) || null,
  }
}

// Compatibilidad temporal de lectura con productos importados antes del
// cambio de nombre. La importación nueva escribe `jovy_legacy_specs`.
function rawSpecs(raw: RawProduct): unknown {
  return raw.metadata?.jovy_specs ??
    raw.metadata?.jovy_legacy_specs ??
    raw.metadata?.jovy_official_specs
}

function normalizeProduct(raw: RawProduct): CommerceProduct | null {
  if (!raw.id || !raw.handle || !raw.title) return null

  const variants = sortByWeight(
    (raw.variants ?? [])
      .filter((variant): variant is RawVariant & { id: string } => Boolean(variant.id))
      .map(normalizeVariant),
  )

  return {
    id: raw.id,
    externalId: raw.external_id ?? null,
    handle: raw.handle,
    title: raw.title,
    description: raw.description ?? null,
    thumbnail: publicMediaUrl(raw.thumbnail) || null,
    images: productImages(raw),
    specs: normalizeSpecs(rawSpecs(raw)),
    categories: normalizeCategories(raw.categories),
    collection: normalizeCollection(raw.collection),
    variants,
    cardVisual: productCardVisual(raw),
  }
}

const MEXICO_REGION_TTL_MS = 5 * 60_000
let mexicoRegionCache: { region: StoreRegion | null; expires: number } | null = null

export async function getMexicoRegion(): Promise<StoreRegion | null> {
  // TTL con reloj monótono: evita `Date.now()` en prerender (Next lo reporta
  // como valor inestable) y conserva la caché corta entre peticiones.
  if (mexicoRegionCache && mexicoRegionCache.expires > performance.now()) {
    return mexicoRegionCache.region
  }
  const payload = await storeFetch<{ regions?: StoreRegion[] }>("/regions", {
    cache: "force-cache",
  })
  const region =
    payload.regions?.find((entry) => entry.currency_code === "mxn" || entry.name === "Mexico") ??
    null
  // La región de laboratorio es estable. Evita repetir una consulta que Medusa
  // puede bloquear en llamadas sucesivas después de completar un pedido.
  mexicoRegionCache = { region, expires: performance.now() + MEXICO_REGION_TTL_MS }
  return region
}

export async function listCommerceProducts(regionId: string): Promise<CommerceProduct[]> {
  const products: RawProduct[] = []
  const limit = 100
  let offset = 0

  while (true) {
    const payload = await storeFetch<{
      products?: RawProduct[]
      count?: number
    }>(
      `/products?region_id=${encodeURIComponent(regionId)}&limit=${limit}&offset=${offset}&fields=${PRODUCT_FIELDS}`,
    )
    const page = payload.products ?? []
    products.push(...page)
    offset += page.length

    if (
      page.length < limit ||
      (typeof payload.count === "number" && products.length >= payload.count)
    ) {
      break
    }
  }

  return products
    .map(normalizeProduct)
    .filter((product): product is CommerceProduct => Boolean(product))
}

type RawCategoryList = {
  product_categories?: Array<{ id?: string; handle?: string; name?: string }>
  count?: number
}

type RawCollectionList = {
  collections?: Array<{ id?: string; handle?: string; title?: string }>
  count?: number
}

/**
 * Las APIs de categorías y colecciones tienen paginación propia. Se recorren
 * todas las páginas para que la navegación no dependa de un límite fijo.
 */
export async function listCommerceCategories(): Promise<CommerceCategory[]> {
  const limit = 100
  const rows: Array<{ id?: string; handle?: string; name?: string }> = []
  let offset = 0

  while (true) {
    const payload = await storeFetch<RawCategoryList>(
      `/product-categories?limit=${limit}&offset=${offset}&fields=id,handle,name`,
    )
    const page = payload.product_categories ?? []
    rows.push(...page)
    offset += page.length
    if (
      page.length < limit ||
      (typeof payload.count === "number" && rows.length >= payload.count)
    ) {
      break
    }
  }

  return rows
    .filter(
      (category): category is { id: string; handle: string; name: string } =>
        Boolean(category.id && category.handle && category.name),
    )
    .map((category) => ({
      id: category.id,
      handle: category.handle,
      name: category.name,
    }))
}

export async function listCommerceCollections(): Promise<CommerceCollection[]> {
  const limit = 100
  const rows: Array<{ id?: string; handle?: string; title?: string }> = []
  let offset = 0

  while (true) {
    const payload = await storeFetch<RawCollectionList>(
      `/collections?limit=${limit}&offset=${offset}&fields=id,handle,title`,
    )
    const page = payload.collections ?? []
    rows.push(...page)
    offset += page.length
    if (
      page.length < limit ||
      (typeof payload.count === "number" && rows.length >= payload.count)
    ) {
      break
    }
  }

  return rows
    .filter(
      (collection): collection is { id: string; handle: string; title: string } =>
        Boolean(collection.id && collection.handle && collection.title),
    )
    .map((collection) => ({
      id: collection.id,
      handle: collection.handle,
      title: collection.title,
    }))
}

export async function getCommerceProduct(
  handle: string,
  regionId: string,
): Promise<CommerceProduct | null> {
  const payload = await storeFetch<{ products?: RawProduct[] }>(
    `/products?handle=${encodeURIComponent(handle)}&region_id=${encodeURIComponent(regionId)}&fields=${PRODUCT_FIELDS}`,
  )
  const product = payload.products?.[0]
  return product ? normalizeProduct(product) : null
}

export type StoreCartItem = {
  id: string
  variantId: string | null
  productId: string | null
  productHandle: string | null
  productTitle: string
  variantTitle: string
  thumbnail: string | null
  quantity: number
  unitPrice: number
  total: number
  discountTotal: number
  availability: CartItemAvailability
  /** Línea de alta aún no confirmada; nunca habilita checkout. */
  provisional?: boolean
}

type StorePromotion = {
  id: string
  code: string
  isAutomatic: boolean
}

export type StoreCart = {
  id: string
  regionId: string | null
  salesChannelId?: string | null
  currencyCode: string
  email: string | null
  items: StoreCartItem[]
  itemCount: number
  subtotal: number
  shippingTotal: number
  taxTotal: number
  discountTotal: number
  total: number
  promotions: StorePromotion[]
  shippingMethodId: string | null
  completedAt: string | null
  updatedAt: string | null
}

type RawLineItem = {
  id?: string
  variant_id?: string | null
  product_id?: string | null
  product_handle?: string | null
  product_title?: string | null
  variant_title?: string | null
  thumbnail?: string | null
  quantity?: number | null
  unit_price?: number | null
  total?: number | null
  discount_total?: number | null
}

type RawPromotion = {
  id?: string
  code?: string | null
  is_automatic?: boolean | null
}

/**
 * Subtotal de mercancía, sin envío.
 *
 * En Medusa v2 `subtotal` es `item_subtotal + shipping_subtotal`. Mostrarlo tal
 * cual en el checkout produce un desglose que no suma (subtotal 144 + envío 99
 * con total 144). Se prefiere `item_subtotal` cuando la respuesta lo incluye.
 */
function cartItemSubtotal(raw: { item_subtotal?: number | null; subtotal?: number | null }) {
  if (typeof raw.item_subtotal === "number") return raw.item_subtotal
  return raw.subtotal ?? 0
}

type RawCart = {
  id?: string
  region_id?: string | null
  sales_channel_id?: string | null
  currency_code?: string | null
  email?: string | null
  shipping_address?: Partial<StoreAddressFields> | null
  items?: RawLineItem[] | null
  subtotal?: number | null
  item_subtotal?: number | null
  shipping_total?: number | null
  tax_total?: number | null
  discount_total?: number | null
  total?: number | null
  promotions?: RawPromotion[] | null
  shipping_methods?: Array<{ id?: string | null }> | null
  completed_at?: string | null
  updated_at?: string | null
  payment_collection?: NativePaymentCollection | null
}

type StoreAddressFields = Record<
  "first_name" | "last_name" | "phone" | "address_1" | "address_2" | "city" | "province" | "postal_code",
  string | null
>

type NativePaymentCollection = {
  id?: string
  amount?: number
  currency_code?: string
  payment_sessions?: NativePaymentSession[]
}

export type CheckoutPayment =
  | { kind: "free" | "manual" }
  | { kind: "stripe"; publishableKey: string; clientSecret: string; sessionId: string; amount: number; cartVersion: string }

function normalizeCartItem(item: RawLineItem & { id: string }) {
  const quantity = typeof item.quantity === "number" ? item.quantity : 0
  const unitPrice = typeof item.unit_price === "number" ? item.unit_price : 0
  const gross = unitPrice * quantity
  const discountTotal =
    typeof item.discount_total === "number" ? item.discount_total : 0
  return {
    id: item.id,
    variantId: item.variant_id ?? null,
    productId: item.product_id ?? null,
    productHandle: item.product_handle ?? null,
    productTitle: item.product_title ?? "Producto",
    variantTitle: item.variant_title ?? "",
    thumbnail: publicMediaUrl(item.thumbnail) || null,
    quantity,
    unitPrice,
    total: typeof item.total === "number" ? item.total : gross - discountTotal,
    discountTotal,
    availability: unknownAvailability(quantity),
  }
}

function normalizePromotion(promotion: RawPromotion & { code: string }) {
  return {
    id: promotion.id ?? promotion.code,
    code: promotion.code,
    isAutomatic: Boolean(promotion.is_automatic),
  }
}

function normalizeCartIdentity(raw: RawCart) {
  return {
    regionId: raw.region_id ?? null,
    salesChannelId: raw.sales_channel_id ?? null,
    currencyCode: raw.currency_code ?? "mxn",
    email: raw.email ?? null,
  }
}

function normalizeCartAmounts(raw: RawCart) {
  return {
    // Medusa define `subtotal` como item_subtotal + shipping_subtotal; el
    // resumen del comprador necesita solo la mercancía para que el desglose
    // «subtotal + envío = total» cuadre.
    subtotal: cartItemSubtotal(raw),
    shippingTotal: raw.shipping_total ?? 0,
    taxTotal: raw.tax_total ?? 0,
    discountTotal: raw.discount_total ?? 0,
    total: raw.total ?? 0,
  }
}

function normalizeCartMeta(raw: RawCart) {
  return {
    shippingMethodId: raw.shipping_methods?.[0]?.id ?? null,
    completedAt: raw.completed_at ?? null,
    updatedAt: raw.updated_at ?? null,
  }
}

function normalizeCart(raw: RawCart): StoreCart | null {
  if (!raw.id) return null
  const items = (raw.items ?? [])
    .filter((item): item is RawLineItem & { id: string } => Boolean(item.id))
    .map(normalizeCartItem)

  return {
    id: raw.id,
    ...normalizeCartIdentity(raw),
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    ...normalizeCartAmounts(raw),
    promotions: (raw.promotions ?? [])
      .filter((promotion): promotion is RawPromotion & { code: string } =>
        Boolean(promotion.code),
      )
      .map(normalizePromotion),
    ...normalizeCartMeta(raw),
  }
}

export async function createStoreCart(regionId: string): Promise<StoreCart> {
  const payload = await storeFetch<{ cart?: RawCart }>("/carts", {
    method: "POST",
    body: { region_id: regionId },
  })
  const cart = normalizeCart(payload.cart ?? {})
  if (!cart) throw new StoreApiError("No se pudo crear el carrito.")
  return cart
}

export async function getStoreCart(cartId: string): Promise<StoreCart | null> {
  try {
    const payload = await storeFetch<{ cart?: RawCart }>(`/carts/${encodeURIComponent(cartId)}`)
    return normalizeCart(payload.cart ?? {})
  } catch (error) {
    if (error instanceof StoreApiError && error.status === 404) return null
    throw error
  }
}

/**
 * Completa las líneas con disponibilidad del catálogo en el mismo canal del
 * carrito. Una consulta agrupada por producto evita N+1; si falla, el carrito
 * sigue siendo válido y las líneas quedan como `not_checked`.
 */
export async function enrichStoreCartAvailability(cart: StoreCart): Promise<StoreCart> {
  if (!cart.items.length) return cart
  const productIds = [...new Set(cart.items.map((item) => item.productId).filter((id): id is string => Boolean(id)))]
  if (!productIds.length) {
    return {
      ...cart,
      items: cart.items.map((item) => ({
        ...item,
        availability: { ...item.availability, status: "unavailable" },
      })),
    }
  }

  const variants = new Map<string, {
    manageInventory: boolean
    allowBackorder: boolean
    availableQuantity: number | null
    hasPrice: boolean
  }>()

  try {
    for (let index = 0; index < productIds.length; index += 40) {
      const query = new URLSearchParams({
        cart_id: cart.id,
        ...(cart.regionId ? { region_id: cart.regionId } : {}),
        ...(cart.salesChannelId ? { sales_channel_id: cart.salesChannelId } : {}),
        fields: [
          "id",
          "variants.id",
          "variants.manage_inventory",
          "variants.allow_backorder",
          "variants.inventory_quantity",
          "variants.calculated_price",
        ].join(","),
      })
      for (const id of productIds.slice(index, index + 40)) query.append("id[]", id)
      const payload = await storeFetch<{
        products?: Array<{
          variants?: Array<{
            id?: string
            manage_inventory?: boolean | null
            allow_backorder?: boolean | null
            inventory_quantity?: number | null
            calculated_price?: { calculated_amount?: number | null } | null
          }> | null
        }> | null
      }>(`/products?${query}`)

      for (const product of payload.products ?? []) {
        for (const variant of product.variants ?? []) {
          if (!variant.id) continue
          variants.set(variant.id, {
            manageInventory: Boolean(variant.manage_inventory),
            allowBackorder: Boolean(variant.allow_backorder),
            availableQuantity: typeof variant.inventory_quantity === "number" ? variant.inventory_quantity : null,
            hasPrice: typeof variant.calculated_price?.calculated_amount === "number",
          })
        }
      }
    }
  } catch {
    return cart
  }

  return {
    ...cart,
    items: cart.items.map((item) => {
      const variant = item.variantId ? variants.get(item.variantId) : undefined
      if (!variant) {
        return { ...item, availability: { ...item.availability, status: "unavailable" } }
      }
      if (!variant.hasPrice) {
        return { ...item, availability: { ...item.availability, status: "unavailable" } }
      }
      return {
        ...item,
        availability: availabilityFor({
          manageInventory: variant.manageInventory,
          allowBackorder: variant.allowBackorder,
          availableQuantity: variant.availableQuantity,
          requestedQuantity: item.quantity,
        }),
      }
    }),
  }
}

/** Comprueba disponibilidad antes de crear o confirmar un pago. */
async function assertStoreCartAvailability(cartId: string) {
  const cart = await getStoreCart(cartId)
  if (!cart) throw new StoreApiError("No hay un carrito activo.", 404)
  const enriched = await enrichStoreCartAvailability(cart)
  const blocking = enriched.items.find((item) =>
    ["limited", "out_of_stock", "unavailable"].includes(item.availability.status))
  if (blocking) {
    throw new StoreApiError(
      `Revisa «${blocking.productTitle}»: la disponibilidad cambió y no podemos continuar con el pago.`,
      409,
    )
  }
  return enriched
}

export async function addStoreCartItem(
  cartId: string,
  variantId: string,
  quantity: number,
): Promise<StoreCart> {
  const payload = await storeFetch<{ cart?: RawCart }>(
    `/carts/${encodeURIComponent(cartId)}/line-items`,
    {
      method: "POST",
      body: { variant_id: variantId, quantity },
    },
  )
  const cart = normalizeCart(payload.cart ?? {})
  if (!cart) throw new StoreApiError("No se pudo actualizar el carrito.")
  return cart
}

/** Recupera solo los datos introducidos en el carrito activo al recargar checkout. */
export async function getCheckoutDraft(cartId: string) {
  const { cart } = await storeFetch<{ cart?: RawCart }>(`/carts/${encodeURIComponent(cartId)}`)
  if (cart?.completed_at || !cart?.shipping_address) return null
  const { first_name, last_name, phone, address_1, address_2, city, province, postal_code } = cart.shipping_address
  return { email: cart.email, first_name, last_name, phone, address_1, address_2, city, province, postal_code }
}

export type CheckoutDraft = Awaited<ReturnType<typeof getCheckoutDraft>>

function variantCanFulfill(
  variant: RawVariant | undefined,
  existingQuantity: number,
  quantity: number,
): boolean {
  if (typeof variant?.calculated_price?.calculated_amount !== "number") return false
  if (!variant.manage_inventory || variant.allow_backorder) return true
  return (variant.inventory_quantity ?? 0) >= existingQuantity + quantity
}

/** Consulta la oferta actual en el contexto del mismo carrito y canal. */
export async function canReorderVariant(cart: StoreCart, productId: string, variantId: string, quantity: number) {
  if (!cart.regionId || !cart.salesChannelId) return false
  const search = new URLSearchParams({
    cart_id: cart.id,
    sales_channel_id: cart.salesChannelId,
    fields: "id,variants.id,variants.manage_inventory,variants.allow_backorder,variants.inventory_quantity,variants.calculated_price",
  })
  try {
    const { product } = await storeFetch<{ product?: RawProduct }>(
      `/products/${encodeURIComponent(productId)}?${search}`,
    )
    const variant = product?.variants?.find((item) => item.id === variantId)
    const existingQuantity = cart.items.find((item) => item.variantId === variantId)?.quantity ?? 0
    return variantCanFulfill(variant, existingQuantity, quantity)
  } catch (error) {
    if (error instanceof StoreApiError && error.status === 404) return false
    throw error
  }
}

export async function updateStoreCartItem(
  cartId: string,
  itemId: string,
  quantity: number,
): Promise<StoreCart> {
  const payload = await storeFetch<{ cart?: RawCart }>(
    `/carts/${encodeURIComponent(cartId)}/line-items/${encodeURIComponent(itemId)}`,
    {
      method: "POST",
      body: { quantity },
    },
  )
  const cart = normalizeCart(payload.cart ?? {})
  if (!cart) throw new StoreApiError("No se pudo actualizar el carrito.")
  return cart
}

export async function removeStoreCartItem(cartId: string, itemId: string): Promise<StoreCart> {
  // Medusa 2.22 devuelve `parent` con el carrito completo tras el DELETE.
  // Se reutiliza ese carrito; solo se relee si la respuesta no lo incluye.
  const payload = await storeFetch<{ id?: string; deleted?: boolean; parent?: RawCart }>(
    `/carts/${encodeURIComponent(cartId)}/line-items/${encodeURIComponent(itemId)}`,
    { method: "DELETE" },
  )
  const cart = normalizeCart(payload.parent ?? {})
  if (cart) return cart
  const fallback = await getStoreCart(cartId)
  if (!fallback) throw new StoreApiError("No se pudo actualizar el carrito.")
  return fallback
}

function promotionApplied(cart: StoreCart | null, code: string) {
  return Boolean(
    cart?.promotions.some(
      (promotion) => promotion.code.toUpperCase() === code.toUpperCase(),
    ),
  )
}

async function readCartForPromotion(cartId: string): Promise<StoreCart | null> {
  try {
    return await getStoreCart(cartId)
  } catch {
    return null
  }
}

async function applyStoreCartPromotionOnce(
  cartId: string,
  code: string,
): Promise<StoreCart> {
  const payload = await storeFetch<{ cart?: RawCart }>(
    `/carts/${encodeURIComponent(cartId)}/promotions`,
    { method: "POST", body: { promo_codes: [code] } },
  )
  const cart = normalizeCart(payload.cart ?? {})
  if (!cart) throw new StoreApiError("No se pudo aplicar el cupón.")
  // Medusa puede aceptar la petición y no conceder nada si el código no es
  // elegible. El cliente debe ver un resultado honesto, no un falso positivo.
  if (!promotionApplied(cart, code)) {
    throw new StoreApiError("El cupón no es válido o ya no está vigente.", 422)
  }
  return cart
}

/**
 * Medusa es la autoridad del descuento: el storefront solo envía el código y
 * vuelve a leer el carrito con sus totales y ajustes calculados. Si la respuesta
 * se pierde, se reconcilia antes de reintentar para no aplicar dos veces.
 */
export async function applyStoreCartPromotion(
  cartId: string,
  code: string,
): Promise<StoreCart> {
  try {
    return await applyStoreCartPromotionOnce(cartId, code)
  } catch (error) {
    if (!(error instanceof StoreApiError) || ![503, 504].includes(error.status)) throw error
    const current = await readCartForPromotion(cartId)
    if (promotionApplied(current, code)) return current as StoreCart
    return applyStoreCartPromotionOnce(cartId, code)
  }
}

async function removeStoreCartPromotionOnce(
  cartId: string,
  code: string,
): Promise<StoreCart> {
  const payload = await storeFetch<{ cart?: RawCart }>(
    `/carts/${encodeURIComponent(cartId)}/promotions`,
    { method: "DELETE", body: { promo_codes: [code] } },
  )
  const cart = normalizeCart(payload.cart ?? {})
  if (!cart) throw new StoreApiError("No se pudo retirar el cupón.")
  return cart
}

export async function removeStoreCartPromotion(
  cartId: string,
  code: string,
): Promise<StoreCart> {
  try {
    return await removeStoreCartPromotionOnce(cartId, code)
  } catch (error) {
    if (!(error instanceof StoreApiError) || ![503, 504].includes(error.status)) throw error
    const current = await readCartForPromotion(cartId)
    if (current && !promotionApplied(current, code)) return current
    return removeStoreCartPromotionOnce(cartId, code)
  }
}

export type ShippingOption = {
  id: string
  name: string
  amount: number
  currencyCode: string
}

export async function listStoreShippingOptions(cartId: string): Promise<ShippingOption[]> {
  type RawShippingOption = {
    id?: string
    name?: string
    amount?: number | null
    calculated_price?: { calculated_amount?: number | null; currency_code?: string | null } | null
  }
  const payload = await storeFetch<{ shipping_options?: RawShippingOption[] }>(
    `/shipping-options?cart_id=${encodeURIComponent(cartId)}`,
  )

  return (payload.shipping_options ?? [])
    .filter((option): option is RawShippingOption & { id: string } => Boolean(option.id))
    .map((option) => ({
      id: option.id,
      name: option.name ?? "Envío",
      amount: option.calculated_price?.calculated_amount ?? option.amount ?? 0,
      currencyCode: option.calculated_price?.currency_code ?? "mxn",
    }))
}

export async function setStoreCartShippingMethod(
  cartId: string,
  optionId: string,
): Promise<StoreCart> {
  const payload = await storeFetch<{ cart?: RawCart }>(
    `/carts/${encodeURIComponent(cartId)}/shipping-methods`,
    { method: "POST", body: { option_id: optionId } },
  )
  const cart = normalizeCart(payload.cart ?? {})
  if (!cart) throw new StoreApiError("No se pudo seleccionar el envío.")
  return cart
}

export async function updateStoreCartCustomer(
  cartId: string,
  input: {
    email: string
    shippingAddress: Record<string, string>
    regionId?: string | null
  },
): Promise<StoreCart> {
  const body = {
    // Enviar la región evita que el workflow de Medusa trate la actualización
    // como un cambio de región y reemplace la dirección por solo el país.
    ...(input.regionId ? { region_id: input.regionId } : {}),
    email: input.email,
    shipping_address: input.shippingAddress,
    billing_address: input.shippingAddress,
  }

  const send = () =>
    storeFetch<{ cart?: RawCart }>(`/carts/${encodeURIComponent(cartId)}`, {
      method: "POST",
      body,
    })

  let payload = await send()
  // En Medusa 2.22, la primera actualización de un carrito recién creado puede
  // dejar solo `country_code` si el workflow interpreta la operación como un
  // cambio de región. Se relee el carrito persistido y, solo si la dirección
  // quedó incompleta, se repite la escritura completa.
  const persisted = await storeFetch<{ cart?: RawCart }>(
    `/carts/${encodeURIComponent(cartId)}`,
  )
  if (!persisted.cart?.shipping_address?.first_name) {
    payload = await send()
  }

  const cart = normalizeCart(payload.cart ?? {})
  if (!cart) throw new StoreApiError("No se pudieron guardar los datos de envío.")
  return cart
}

async function paymentCart(cartId: string) {
  const { cart } = await storeFetch<{ cart?: RawCart }>(
    `/carts/${encodeURIComponent(cartId)}?${new URLSearchParams({
      fields: "+payment_collection.payment_sessions.data",
    })}`,
  )
  if (!cart?.id || cart.currency_code !== "mxn" ||
      typeof cart.total !== "number" || !Number.isFinite(cart.total) || cart.total < 0) {
    throw new StoreApiError("No se pudo verificar el importe del carrito.", 409)
  }
  return { ...cart, total: cart.total }
}

function paymentProvider(cart: Awaited<ReturnType<typeof paymentCart>>) {
  if (cart.total === 0) return null
  const mode = checkoutPaymentMode(process.env)
  if (mode === "disabled") throw new StoreApiError(PAYMENT_DISABLED_MESSAGE, 503)
  return mode === "stripe" ? STRIPE_PROVIDER : MANUAL_PROVIDER
}

/**
 * Una cookie de cliente puede sobrevivir a un cambio de base. Sin esta
 * comprobación, Medusa intenta crear el account holder de un cliente que ya
 * no existe y la sesión de pago falla con un error interno.
 */
async function usableCustomerToken(token?: string | null) {
  if (!token) return undefined
  try {
    const { customer } = await storeFetch<{ customer?: { id?: string } }>(
      "/customers/me", { token },
    )
    return customer?.id ? token : undefined
  } catch (error) {
    if (error instanceof StoreApiError && [401, 403, 404].includes(error.status)) return undefined
    throw error
  }
}

type PaymentCart = Awaited<ReturnType<typeof paymentCart>>
type ReadyPaymentCart = PaymentCart & {
  id: string
  email: string
  items: NonNullable<PaymentCart["items"]>
  shipping_methods: NonNullable<PaymentCart["shipping_methods"]>
}
type PaymentExpectation = { sessionId: string; cartVersion: string } | undefined
type PaymentRequestOptions = { method: "POST"; token?: string }

function assertCartReady(cart: PaymentCart): asserts cart is ReadyPaymentCart {
  if (cart.completed_at) throw new StoreApiError("Este carrito ya fue completado.", 409)
  if (!cart.email || !cart.shipping_methods?.length || !cart.items?.length) {
    throw new StoreApiError("Completa los datos de contacto y envío antes de pagar.", 400)
  }
}

function stalePaymentError(): StoreApiError {
  return new StoreApiError("El pago ya no coincide con el carrito. Vuelve a revisar el total.", 409)
}

async function ensurePaymentCollection(
  cartId: string,
  cart: ReadyPaymentCart,
  expected: PaymentExpectation,
  requestOptions: PaymentRequestOptions,
): Promise<NativePaymentCollection & { id: string }> {
  let collection = cart.payment_collection
  if (!collection && !expected) {
    const result = await storeFetch<{ payment_collection?: NativePaymentCollection }>(
      "/payment-collections", { ...requestOptions, body: { cart_id: cartId } },
    )
    collection = result.payment_collection
  }
  if (!collection?.id || collection.amount !== cart.total || collection.currency_code !== "mxn") {
    throw stalePaymentError()
  }
  return { ...collection, id: collection.id }
}

async function ensurePaymentSession(
  collection: NativePaymentCollection & { id: string },
  provider: string,
  expected: PaymentExpectation,
  requestOptions: PaymentRequestOptions,
): Promise<NativePaymentSession | undefined> {
  let session = collection.payment_sessions?.find((item) => item.provider_id === provider)
  if (!session && !expected && !collection.payment_sessions?.length) {
    const result = await storeFetch<{ payment_collection?: NativePaymentCollection }>(
      `/payment-collections/${encodeURIComponent(collection.id)}/payment-sessions`,
      { ...requestOptions, body: { provider_id: provider } },
    )
    session = result.payment_collection?.payment_sessions?.find((item) => item.provider_id === provider)
  }
  return session
}

function cartVersionFor(cart: ReadyPaymentCart): string {
  return createHash("sha256").update(JSON.stringify([
    cart.id, cart.updated_at, cart.total,
    cart.items.map(({ id, quantity, total }) => [id, quantity, total]).sort(),
    cart.shipping_methods.map(({ id }) => id).sort(),
    cart.promotions?.map(({ id, code }) => [id, code]).sort(),
  ])).digest("hex")
}

export async function prepareStorePayment(
  cartId: string,
  token?: string | null,
  expected?: { sessionId: string; cartVersion: string },
): Promise<CheckoutPayment> {
  const customerToken = await usableCustomerToken(token)
  const cart = await paymentCart(cartId)
  assertCartReady(cart)
  const provider = paymentProvider(cart)
  if (!provider) {
    if (expected) throw stalePaymentError()
    return { kind: "free" }
  }

  const requestOptions = { method: "POST" as const, token: customerToken }
  const collection = await ensurePaymentCollection(cartId, cart, expected, requestOptions)
  const session = await ensurePaymentSession(collection, provider, expected, requestOptions)
  if (provider === MANUAL_PROVIDER && session?.id && !expected) return { kind: "manual" }
  const stripeSession = matchingStripeSession(cart, session)
  const cartVersion = cartVersionFor(cart)
  if (!stripeSession || (expected && (stripeSession.sessionId !== expected.sessionId || cartVersion !== expected.cartVersion))) {
    throw stalePaymentError()
  }

  return { kind: "stripe", publishableKey: process.env.STRIPE_PUBLISHABLE_KEY!, amount: cart.total, cartVersion, ...stripeSession }
}

export async function verifyStorePaymentForCompletion(cartId: string) {
  const cart = await paymentCart(cartId)
  if (cart.total > 0) await assertStoreCartAvailability(cartId)
  const provider = paymentProvider(cart)
  const sessions = cart.payment_collection?.payment_sessions ?? []
  if (!provider) {
    if (sessions.some((session) => session.provider_id === STRIPE_PROVIDER)) {
      throw new StoreApiError("El carrito cambió durante el pago. Revisa el importe antes de continuar.", 409)
    }
    return
  }
  const session = sessions.length === 1 ? sessions[0] : undefined
  if (session?.provider_id !== provider ||
      (provider === STRIPE_PROVIDER && !matchingStripeSession(cart, session))) {
    throw new StoreApiError("El pago ya no coincide con el carrito. Vuelve a revisar el total.", 409)
  }
}

export type CompletedOrder = {
  id: string
  displayId: number | null
  email: string | null
  currencyCode: string
  subtotal: number
  shippingTotal: number
  discountTotal: number
  total: number
  status: string
  createdAt: string | null
  items: Array<{
    title: string
    variantTitle: string
    quantity: number
    total: number
    thumbnail: string | null
  }>
}

type RawOrder = {
  id?: string
  display_id?: number | null
  email?: string | null
  currency_code?: string | null
  subtotal?: number | null
  item_subtotal?: number | null
  shipping_total?: number | null
  discount_total?: number | null
  total?: number | null
  status?: string | null
  created_at?: string | null
  items?: Array<{
    title?: string | null
    variant_title?: string | null
    quantity?: number | null
    total?: number | null
    thumbnail?: string | null
    unit_price?: number | null
  }> | null
}

function normalizeOrder(raw: RawOrder): CompletedOrder | null {
  if (!raw.id) return null
  return {
    id: raw.id,
    displayId: raw.display_id ?? null,
    email: raw.email ?? null,
    currencyCode: raw.currency_code ?? "mxn",
    subtotal: cartItemSubtotal(raw),
    shippingTotal: raw.shipping_total ?? 0,
    discountTotal: raw.discount_total ?? 0,
    total: raw.total ?? 0,
    status: raw.status ?? "pending",
    createdAt: raw.created_at ?? null,
    items: (raw.items ?? []).map((item) => ({
      title: item.title ?? "Producto",
      variantTitle: item.variant_title ?? "",
      quantity: item.quantity ?? 0,
      total: item.total ?? (item.unit_price ?? 0) * (item.quantity ?? 0),
      thumbnail: publicMediaUrl(item.thumbnail) || null,
    })),
  }
}

export async function completeStoreCart(cartId: string): Promise<CompletedOrder> {
  const send = () =>
    storeFetch<{
      type?: string
      order?: RawOrder
      error?: { message?: string } | null
    }>(`/carts/${encodeURIComponent(cartId)}/complete`, {
      method: "POST",
      body: {},
      timeoutMs: COMPLETE_TIMEOUT_MS,
    })

  let payload: Awaited<ReturnType<typeof send>>
  try {
    payload = await send()
  } catch (error) {
    // Un 503/504 no prueba que Medusa no haya creado el pedido: el socket pudo
    // cerrarse después de ejecutar el workflow. Antes de reintentar se consulta
    // el carrito; el reintento es seguro porque `completeCartWorkflow` devuelve
    // el pedido existente cuando ya existe el vínculo order↔cart.
    if (!(error instanceof StoreApiError) || ![503, 504].includes(error.status)) {
      throw error
    }
    await storeFetch<{ cart?: { completed_at?: string | null } }>(
      `/carts/${encodeURIComponent(cartId)}?fields=id,completed_at`,
      { retryOnTimeout: 1 },
    ).catch(() => null)
    payload = await send()
  }

  if (payload.type !== "order" || !payload.order) {
    throw new StoreApiError(
      payload.error?.message ?? "No se pudo completar el pedido. Revisa el carrito e intenta de nuevo.",
      409,
    )
  }

  const order = normalizeOrder(payload.order)
  if (!order) throw new StoreApiError("La orden no devolvió datos válidos.")
  return order
}
