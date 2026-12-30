import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

import { createOrderAccessToken } from "@/lib/commerce/order-access"

import {
  createStoreCart,
  getMexicoRegion,
  getStoreCart,
  type CompletedOrder,
  type StoreCart,
} from "./store"
import { getCustomerToken } from "./customer-session"
import { getCustomer, transferCartToCustomer } from "./customer"
import { commerceSigningSecret, secureCommerceCookie } from "./cookie-security"

const CART_COOKIE = "jovy_cart_id"
const ORDER_COOKIE = "jovy_last_order"

const CART_MAX_AGE = 60 * 60 * 24 * 30
const ORDER_MAX_AGE = 60 * 10

function sign(value: string) {
  return createHmac("sha256", commerceSigningSecret()).update(value).digest("base64url")
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function getCartId() {
  return (await cookies()).get(CART_COOKIE)?.value ?? null
}

async function setCartId(cartId: string) {
  ;(await cookies()).set(CART_COOKIE, cartId, {
    httpOnly: true,
    sameSite: "lax",
    secure: await secureCommerceCookie(),
    path: "/",
    maxAge: CART_MAX_AGE,
  })
}

export async function clearCartId() {
  ;(await cookies()).delete(CART_COOKIE)
}

export async function clearCompletedOrderCookie() {
  ;(await cookies()).delete(ORDER_COOKIE)
}

/** Nunca traslada el carrito activo entre dos identidades autenticadas. */
export async function attachCartOnLogin(newToken: string) {
  await clearCompletedOrderCookie()
  const cartId = await getCartId()
  if (!cartId) return
  const previousToken = await getCustomerToken()
  if (previousToken) {
    const [previous, next] = await Promise.all([getCustomer(previousToken), getCustomer(newToken)])
      .catch(() => [null, null] as const)
    if (!previous || previous.id !== next?.id) {
      await clearCartId()
      return
    }
  }
  await transferCartToCustomer(cartId, newToken).catch(() => undefined)
}

export async function getCart(): Promise<StoreCart | null> {
  const cartId = await getCartId()
  if (!cartId) return null
  return getStoreCart(cartId)
}

export async function getOrCreateCart(): Promise<StoreCart> {
  const current = await getCart()
  if (current && !current.completedAt) return current

  const region = await getMexicoRegion()
  if (!region) {
    throw new Error("La región de compra México/MXN no está configurada.")
  }

  const cart = await createStoreCart(region.id)
  const token = await getCustomerToken()
  if (token) await transferCartToCustomer(cart.id, token).catch(() => undefined)
  await setCartId(cart.id)
  return cart
}

export async function setCompletedOrderCookie(order: CompletedOrder) {
  const payload = Buffer.from(
    JSON.stringify({
      id: order.id,
      displayId: order.displayId,
      currencyCode: order.currencyCode,
      subtotal: order.subtotal,
      shippingTotal: order.shippingTotal,
      discountTotal: order.discountTotal,
      total: order.total,
      status: order.status,
      createdAt: order.createdAt,
      items: order.items,
      access: createOrderAccessToken(order.id, commerceSigningSecret()),
      exp: Date.now() + ORDER_MAX_AGE * 1000,
    }),
  ).toString("base64url")

  ;(await cookies()).set(ORDER_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: await secureCommerceCookie(),
    path: "/",
    maxAge: ORDER_MAX_AGE,
  })
}

type StoredOrder = {
  id?: string
  displayId?: number | null
  email?: string | null
  currencyCode?: string
  subtotal?: number
  shippingTotal?: number
  discountTotal?: number
  total?: number
  status?: string
  createdAt?: string | null
  items?: CompletedOrder["items"]
  access?: string
  exp?: number
}

function parseStoredOrder(payload: string): StoredOrder | null {
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as StoredOrder
  } catch {
    return null
  }
}

function completedOrderFrom(parsed: StoredOrder, id: string): CompletedOrder {
  return {
    id,
    displayId: parsed.displayId ?? null,
    email: parsed.email ?? null,
    currencyCode: parsed.currencyCode ?? "mxn",
    subtotal: parsed.subtotal ?? 0,
    shippingTotal: parsed.shippingTotal ?? 0,
    discountTotal: parsed.discountTotal ?? 0,
    total: parsed.total ?? 0,
    status: parsed.status ?? "pending",
    createdAt: parsed.createdAt ?? null,
    items: parsed.items ?? [],
  }
}

function readStoredOrder(payload: string): { order: CompletedOrder; accessToken: string | null } | null {
  const parsed = parseStoredOrder(payload)
  if (!parsed || !parsed.id || !parsed.exp || parsed.exp < Date.now()) return null
  return {
    order: completedOrderFrom(parsed, parsed.id),
    accessToken: parsed.access ?? null,
  }
}

export async function readCompletedOrderCookie(): Promise<
  { order: CompletedOrder; accessToken: string | null } | null
> {
  const token = (await cookies()).get(ORDER_COOKIE)?.value
  if (!token) return null
  const [payload, signature] = token.split(".")
  if (!payload || !signature || !safeEqual(sign(payload), signature)) return null
  return readStoredOrder(payload)
}
