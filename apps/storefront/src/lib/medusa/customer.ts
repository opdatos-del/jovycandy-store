import "server-only"

import { createHash } from "node:crypto"

import { StoreApiError, getCommerceProduct } from "./store"
import type {
  CustomerProductRating,
  ProductRatingMutationResult,
} from "./product-rating-types"
import {
  MEDUSA_BACKEND_URL as BACKEND,
  MEDUSA_PUBLISHABLE_API_KEY as PUBLISHABLE_KEY,
} from "./config"
import { publicMediaUrl } from "@/lib/media/public-url"

type RequestOptions = {
  method?: "GET" | "POST" | "DELETE"
  body?: unknown
  token?: string
  headers?: Record<string, string>
  timeoutMs?: number
  retry?: boolean
}

const ACCOUNT_READ_TIMEOUT_MS = 6_000

function accountHeaders(path: string, options: RequestOptions): Record<string, string> {
  return {
    accept: "application/json",
    ...(options.body ? { "content-type": "application/json" } : {}),
    ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    ...(path.startsWith("/store/") ? { "x-publishable-api-key": PUBLISHABLE_KEY } : {}),
    ...(options.headers ?? {}),
  }
}

function accountErrorMessage(payload: { message?: string; error?: string } | null): string {
  return payload?.message ?? payload?.error ?? "No se pudo completar la operación de cuenta."
}

type RequestFailure = { retry: true } | { retry: false; error: unknown }

function classifyRequestError(error: unknown, attempt: number, attempts: number): RequestFailure {
  if (error instanceof StoreApiError) return { retry: false, error }
  const timedOut = error instanceof Error && error.name === "AbortError"
  if (timedOut && attempt < attempts) return { retry: true }
  if (timedOut) return { retry: false, error: new StoreApiError("La cuenta tardó demasiado en responder.", 504) }
  return { retry: false, error }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET"
  const attempts = options.retry === false ? 1 : method === "GET" ? 2 : 1
  for (let attempt = 1; ; attempt += 1) {
    const controller = new AbortController()
    const timer = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? ACCOUNT_READ_TIMEOUT_MS,
    )
    try {
      const response = await fetch(`${BACKEND}${path}`, {
        method,
        headers: accountHeaders(path, options),
        body: options.body ? JSON.stringify(options.body) : undefined,
        cache: "no-store",
        signal: controller.signal,
      })
      const payload = (await response.json().catch(() => null)) as
        | { message?: string; error?: string }
        | null
      if (!response.ok) {
        throw new StoreApiError(accountErrorMessage(payload), response.status)
      }
      return payload as T
    } catch (error) {
      const failure = classifyRequestError(error, attempt, attempts)
      if (failure.retry) continue
      throw failure.error
    } finally {
      clearTimeout(timer)
    }
  }
}

export type Customer = {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  addresses: CustomerAddress[]
}

export type CustomerAddress = {
  id: string
  first_name: string | null
  last_name: string | null
  address_1: string | null
  address_2: string | null
  city: string | null
  province: string | null
  postal_code: string | null
  country_code: string | null
  phone: string | null
  is_default_shipping?: boolean
}

type CustomerOrderItem = {
  id: string
  title: string
  variantTitle: string | null
  variantId: string | null
  productId: string | null
  quantity: number
  unitPrice: number
  total: number
  thumbnail: string | null
}

type CustomerOrderAddress = {
  first_name: string | null
  last_name: string | null
  address_1: string | null
  address_2: string | null
  city: string | null
  province: string | null
  postal_code: string | null
  country_code: string | null
  phone: string | null
}

export type CustomerOrder = {
  id: string
  displayId: number | null
  status: string
  total: number
  currencyCode: string
  createdAt: string | null
  paymentStatus: string | null
  fulfillmentStatus: string | null
  email: string | null
  subtotal: number
  shippingTotal: number
  discountTotal: number
  shippingAddress: CustomerOrderAddress | null
  items: CustomerOrderItem[]
}

type RawCustomer = {
  id?: string
  email?: string
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
  addresses?: CustomerAddress[] | null
}

function normalizeCustomer(raw: RawCustomer): Customer | null {
  if (!raw.id || !raw.email) return null
  return {
    id: raw.id,
    email: raw.email,
    first_name: raw.first_name ?? null,
    last_name: raw.last_name ?? null,
    phone: raw.phone ?? null,
    addresses: raw.addresses ?? [],
  }
}

export type AuthVerification = {
  id?: string
  entity_id?: string
  entity_type?: string
  code_provider?: string
  verified_at?: string | null
}

export type CustomerAuth = {
  token: string
  verificationRequired: boolean
  verification: AuthVerification | null
}

type RawAuthResponse = {
  token?: string
  verification_required?: boolean
  verification?: AuthVerification | null
}

async function authRequest(path: string, body: unknown): Promise<CustomerAuth> {
  const payload = await request<RawAuthResponse>(path, { method: "POST", body })
  if (!payload.token) throw new StoreApiError("Correo o contraseña incorrectos.", 401)
  return {
    token: payload.token,
    verificationRequired: payload.verification_required === true,
    verification: payload.verification ?? null,
  }
}

export function loginCustomer(email: string, password: string): Promise<CustomerAuth> {
  return authRequest("/auth/customer/emailpass", { email, password })
}

async function createCustomerAccount(
  token: string,
  input: { email: string; first_name: string; last_name: string },
) {
  await request("/store/customers", {
    method: "POST",
    token,
    body: { email: input.email, first_name: input.first_name, last_name: input.last_name },
  })
}

/**
 * Registra o recupera la identidad del cliente. Si Medusa exige verificar el
 * correo, devuelve `verificationRequired` con el token sin actor: ese token
 * solo sirve para pedir y confirmar el código, nunca como sesión.
 */
export async function registerCustomer(input: {
  email: string
  password: string
  first_name: string
  last_name: string
}): Promise<CustomerAuth> {
  let result: CustomerAuth
  try {
    result = await authRequest("/auth/customer/emailpass/register", {
      email: input.email,
      password: input.password,
    })
  } catch (error) {
    if (!(error instanceof StoreApiError) || error.status !== 401) throw error
    return loginCustomer(input.email, input.password)
  }

  await createCustomerAccount(result.token, input)
  if (result.verificationRequired) return result
  return loginCustomer(input.email, input.password)
}

export async function requestCustomerVerification(
  token: string,
  entityId: string,
  entityType = "email",
) {
  const payload = await request<{ verification?: AuthVerification }>("/auth/verification/request", {
    method: "POST",
    token,
    body: { entity_id: entityId, entity_type: entityType, code_provider: "token" },
  })
  return payload.verification ?? null
}

export async function confirmCustomerVerification(code: string, token?: string) {
  try {
    return await request<AuthVerification>("/auth/verification/confirm", {
      method: "POST",
      ...(token ? { token } : {}),
      body: { code, code_provider: "token" },
    })
  } catch (error) {
    if (error instanceof StoreApiError && [400, 401, 403].includes(error.status)) {
      throw new StoreApiError("El código no es válido o ya venció.", 400)
    }
    throw error
  }
}

export async function requestCustomerPasswordReset(email: string) {
  await request("/auth/customer/emailpass/reset-password", {
    method: "POST",
    body: { identifier: email },
  })
}

export async function updateCustomerPassword(token: string, password: string) {
  await request("/auth/customer/emailpass/update", {
    method: "POST",
    token,
    body: { password },
  })
}

/** Avisa a Medusa para que envíe la confirmación de contraseña cambiada. */
export async function notifyPasswordChanged(token: string) {
  await request("/store/jovy/security/password-changed", { method: "POST", token, body: {} })
}

export async function getCustomer(token: string): Promise<Customer | null> {
  const payload = await request<{ customer?: RawCustomer }>("/store/customers/me", { token })
  return normalizeCustomer(payload.customer ?? {})
}

type CustomerOrdersPage = { orders: CustomerOrder[]; count: number; offset: number; limit: number }

const customerOrderCache = new Map<string, { order: CustomerOrder; expires: number }>()

type RawCustomerOrder = {
  id?: string
  display_id?: number | null
  status?: string | null
  total?: number | null
  currency_code?: string | null
  created_at?: string | null
  email?: string | null
  subtotal?: number | null
  item_subtotal?: number | null
  shipping_total?: number | null
  discount_total?: number | null
  payment_status?: string | null
  fulfillment_status?: string | null
  shipping_address?: CustomerOrderAddress | null
  items?: Array<{
    id?: string
    title?: string
    product_title?: string | null
    variant_title?: string | null
    variant_id?: string | null
    product_id?: string | null
    quantity?: number
    unit_price?: number | null
    total?: number | null
    thumbnail?: string | null
  }> | null
}

const CUSTOMER_ORDER_FIELDS = [
  "+*items",
  "+payment_status",
  "+fulfillment_status",
  "+email",
  "+item_subtotal",
  "+shipping_total",
  "+discount_total",
  "+shipping_address.*",
].join(",")

/**
 * Campos mínimos para el detalle de un invitado: sin dirección, teléfono ni
 * correo. La protección es el enlace firmado de la página, no el ID solo.
 */
const GUEST_ORDER_FIELDS = [
  "+*items",
  "+payment_status",
  "+fulfillment_status",
  "+shipping_total",
  "+discount_total",
].join(",")

function normalizeCustomerOrder(order: RawCustomerOrder): CustomerOrder {
  const items = (order.items ?? []).flatMap((item) => item.id ? [{
    id: item.id,
    title: item.product_title ?? item.title ?? "",
    variantTitle: item.variant_title ?? null,
    variantId: item.variant_id ?? null,
    productId: item.product_id ?? null,
    quantity: item.quantity ?? 0,
    unitPrice: item.unit_price ?? 0,
    total: item.total ?? 0,
    thumbnail: publicMediaUrl(item.thumbnail) || null,
  }] : [])
  return {
    id: order.id as string,
    displayId: order.display_id ?? null,
    status: order.status ?? "pending",
    total: order.total ?? 0,
    currencyCode: order.currency_code ?? "mxn",
    createdAt: order.created_at ?? null,
    paymentStatus: order.payment_status ?? null,
    fulfillmentStatus: order.fulfillment_status ?? null,
    email: order.email ?? null,
    subtotal: order.item_subtotal ?? order.subtotal ?? items.reduce((sum, item) => sum + item.total, 0),
    shippingTotal: order.shipping_total ?? 0,
    discountTotal: order.discount_total ?? 0,
    shippingAddress: order.shipping_address ?? null,
    items,
  }
}

/** Incluso con ID, se consulta el listado cuyo filtro por cliente aplica Medusa. */
export async function listCustomerOrders(
  token: string,
  { offset = 0, limit = 10, id }: { offset?: number; limit?: number; id?: string } = {},
): Promise<CustomerOrdersPage> {
  const search = new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
    order: "-created_at",
    fields: CUSTOMER_ORDER_FIELDS,
    ...(id ? { id } : {}),
  })
  const payload = await request<{ orders?: RawCustomerOrder[]; count?: number }>(`/store/orders?${search}`, { token })
  const orders = (payload.orders ?? [])
    .filter((order): order is RawCustomerOrder & { id: string } => Boolean(order.id))
    .map(normalizeCustomerOrder)
  return { orders, count: payload.count ?? orders.length, offset, limit }
}

/** Detalle de invitado usando la ruta oficial no autenticada y el ID opaco. */
export async function getGuestOrder(id: string, accessToken: string) {
  if (!/^order_[A-Za-z0-9]+$/.test(id)) return null
  const payload = await request<{ order?: RawCustomerOrder }>(
    `/store/orders/${encodeURIComponent(id)}?fields=${encodeURIComponent(GUEST_ORDER_FIELDS)}`,
    { headers: { "x-order-access-token": accessToken } },
  )
  return payload.order?.id ? normalizeCustomerOrder(payload.order) : null
}

export async function getCustomerOrder(token: string, id: string) {
  const cacheKey = createHash("sha256").update(`${token}:${id}`).digest("hex")
  const cached = customerOrderCache.get(cacheKey)
  if (cached && cached.expires > Date.now()) return cached.order
  const payload = await request<{ order?: RawCustomerOrder }>(
    `/store/orders/${encodeURIComponent(id)}?fields=${encodeURIComponent(CUSTOMER_ORDER_FIELDS)}`,
    { token },
  )
  const order = payload.order?.id ? normalizeCustomerOrder(payload.order) : null
  if (order) {
    // Medusa puede bloquear una segunda consulta idéntica inmediata del mismo
    // pedido. El detalle ya fue autorizado por el middleware de propiedad; se
    // reutiliza brevemente para el reorder sin repetir la consulta.
    customerOrderCache.set(cacheKey, { order, expires: Date.now() + 30_000 })
  }
  return order
}

export async function updateCustomerProfile(
  token: string,
  body: { first_name: string; last_name: string; phone: string },
) {
  const payload = await request<{ customer?: RawCustomer }>("/store/customers/me", {
    method: "POST", token, body,
  })
  return normalizeCustomer(payload.customer ?? {})
}

export async function addCustomerAddress(
  token: string,
  address: Record<string, string>,
): Promise<CustomerAddress | null> {
  const payload = await request<{ customer?: RawCustomer }>("/store/customers/me/addresses", {
    method: "POST",
    token,
    body: address,
  })
  const customer = normalizeCustomer(payload.customer ?? {})
  return customer?.addresses.at(-1) ?? null
}

export async function transferCartToCustomer(cartId: string, token: string) {
  await request(`/store/carts/${encodeURIComponent(cartId)}/customer`, {
    method: "POST",
    token,
    body: {},
  })
}

export async function updateCustomerAddress(
  token: string,
  id: string,
  address: Record<string, string | boolean>,
) {
  await request(`/store/customers/me/addresses/${encodeURIComponent(id)}`, {
    method: "POST", token, body: address,
  })
}

export async function deleteCustomerAddress(token: string, id: string) {
  await request(`/store/customers/me/addresses/${encodeURIComponent(id)}`, { method: "DELETE", token })
}

type CustomerListVariant = {
  id: string
  title: string
  product: { id: string; title: string; handle: string }
  price?: number | null
  originalPrice?: number | null
  currencyCode?: string | null
  available?: boolean
  thumbnail?: string | null
}

export type CustomerList = {
  id: string
  name: string | null
  items: Array<{
    id: string
    variant: CustomerListVariant | null
  }>
}

/**
 * Completa cada lista con precio y disponibilidad vigentes del catálogo.
 *
 * La lista guarda solo el vínculo a la presentación; el precio nunca se
 * almacena ahí. Se consulta el producto en el momento de mostrar la lista, en
 * la región del carrito, para no duplicar datos comerciales.
 */
export async function enrichCustomerLists(
  lists: CustomerList[],
  regionId: string | null,
): Promise<CustomerList[]> {
  // Sin región no se puede calcular precio. No enviar `region_id=` vacío:
  // Medusa lo rechaza tras una espera prolongada y bloquea peticiones
  // posteriores del mismo proceso.
  if (!regionId) return lists
  const handles = [...new Set(
    lists.flatMap((list) => list.items.map((item) => item.variant?.product.handle))
      .filter((handle): handle is string => Boolean(handle)),
  )]
  const products = new Map<string, Awaited<ReturnType<typeof getCommerceProduct>>>()
  for (let index = 0; index < handles.length; index += 6) {
    const batch = handles.slice(index, index + 6)
    const loaded = await Promise.all(batch.map((handle) =>
      getCommerceProduct(handle, regionId ?? "").catch(() => null)))
    batch.forEach((handle, position) => products.set(handle, loaded[position]))
  }

  return lists.map((list) => ({
    ...list,
    items: list.items.map((item) => {
      const variant = item.variant
      const product = variant ? products.get(variant.product.handle) : null
      const match = product?.variants.find((entry) => entry.id === variant?.id)
      return {
        ...item,
        variant: variant && match ? {
          ...variant,
          price: match.price,
          originalPrice: match.originalPrice,
          currencyCode: match.currencyCode,
          available: match.price !== null &&
            (!match.manageInventory || match.allowBackorder || (match.inventoryQuantity ?? 0) > 0),
          thumbnail: publicMediaUrl(product?.thumbnail) || null,
        } : variant,
      }
    }),
  }))
}

export type CustomerNotice = {
  id: string
  kind: "order_placed" | "order_canceled" | "restock_available"
  order_id: string | null
  variant_id?: string | null
  product_title?: string | null
  variant_title?: string | null
  product_handle?: string | null
  created_at: string
  read_at: string | null
}

export type RestockSubscription = {
  id: string
  variant_id: string
  sales_channel_id: string | null
  status: "pending" | "notified" | "canceled"
  notified_at: string | null
  created_at: string
  product_title?: string | null
  variant_title?: string | null
  product_handle?: string | null
}

export function getCustomerLists(token: string) {
  return request<{ lists: CustomerList[] }>("/store/jovy/customer-lists", { token })
}

export function changeCustomerList(token: string, body: unknown) {
  return request<{ id: string }>("/store/jovy/customer-lists", { token, method: "POST", body })
}

export function getCustomerNotices(token: string) {
  return request<{ notices: CustomerNotice[]; marketingEmail: boolean }>("/store/jovy/customer-notices", { token })
}

export function readCustomerNotice(token: string, id: string) {
  return request<{ id: string }>("/store/jovy/customer-notices", { token, method: "POST", body: { action: "read", id } })
}

export function setMarketingEmail(token: string, enabled: boolean) {
  return request<{ marketingEmail: boolean }>("/store/jovy/customer-notices", {
    token, method: "POST", body: { action: "set_marketing_email", enabled },
  })
}

export function getRestockSubscriptions(token: string) {
  return request<{ subscriptions: RestockSubscription[] }>("/store/jovy/restock-subscriptions", { token })
}

export function subscribeRestock(token: string, variantId: string) {
  return request<{ subscription: RestockSubscription }>("/store/jovy/restock-subscriptions", {
    token, method: "POST", body: { action: "subscribe", variant_id: variantId },
  })
}

export function cancelRestock(token: string, id: string) {
  return request<{ id: string; status: string }>("/store/jovy/restock-subscriptions", {
    token, method: "POST", body: { action: "cancel", id },
  })
}

export type {
  CustomerProductRating,
  ProductRatingMutationResult,
} from "./product-rating-types"

export function getCustomerProductRating(
  token: string,
  productId: string,
  options: { timeoutMs?: number; retry?: boolean } = {},
) {
  return request<CustomerProductRating>(
    `/store/jovy/product-ratings/me?product_id=${encodeURIComponent(productId)}`,
    { token, ...options },
  )
}

export function rateProduct(token: string, productId: string, rating: number) {
  return request<ProductRatingMutationResult>("/store/jovy/product-ratings", {
    token, method: "POST", body: { action: "rate", product_id: productId, rating },
  })
}

export function clearProductRating(token: string, productId: string) {
  return request<ProductRatingMutationResult>("/store/jovy/product-ratings", {
    token, method: "POST", body: { action: "clear", product_id: productId },
  })
}
