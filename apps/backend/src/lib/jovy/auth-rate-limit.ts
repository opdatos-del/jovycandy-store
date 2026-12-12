import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

type Bucket = { count: number; resetAt: number }
type Scope = "admin" | "customer"

const STORE_KEY = Symbol.for("jovy.auth-rate-limit")
const store: Map<string, Bucket> =
  (globalThis as unknown as Record<symbol, Map<string, Bucket>>)[STORE_KEY] ??
  new Map<string, Bucket>()

if (!(globalThis as unknown as Record<symbol, Map<string, Bucket>>)[STORE_KEY]) {
  ;(globalThis as unknown as Record<symbol, Map<string, Bucket>>)[STORE_KEY] = store
}

const WINDOW_MS = 15 * 60_000
const LIMITS: Record<Scope, { ip: number; identity: number }> = {
  admin: { ip: 30, identity: 10 },
  customer: { ip: 40, identity: 10 },
}

function normalize(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase().slice(0, 254) : ""
}

/**
 * IP del cliente detrás del gateway. Caddy sobrescribe `X-Real-IP`; el valor
 * del socket sería la IP del contenedor Caddy y agruparía a todos los clientes
 * en un mismo bucket. Sin gateway, se usa `req.ip`.
 */
function clientAddress(req: MedusaRequest) {
  const header = req.headers?.["x-real-ip"]
  const realIp = Array.isArray(header) ? header[0] : header
  return (typeof realIp === "string" && realIp.trim()) || req.ip || "unknown"
}

function consume(key: string, max: number, now: number) {
  const current = store.get(key)
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return { allowed: true, retryAfter: 0 }
  }
  current.count += 1
  if (current.count > max) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1_000)),
    }
  }
  return { allowed: true, retryAfter: 0 }
}

function reset(key: string) {
  store.delete(key)
}

/** Rate limit en proceso para los endpoints de autenticación directos de Medusa. */
export function createAuthRateLimit(scope: Scope) {
  const limits = LIMITS[scope]
  return (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
    const now = Date.now()
    const ip = clientAddress(req)
    const email = normalize((req.body as { email?: unknown } | undefined)?.email)
    const identity = email || "anonymous"
    const ipKey = `auth:${scope}:ip:${ip}`
    const identityKey = `auth:${scope}:identity:${ip}:${identity}`
    const ipLimit = consume(ipKey, limits.ip, now)
    const identityLimit = consume(identityKey, limits.identity, now)
    if (!ipLimit.allowed || !identityLimit.allowed) {
      res.setHeader("Retry-After", String(Math.max(ipLimit.retryAfter, identityLimit.retryAfter)))
      res.status(429).json({
        type: "not_allowed",
        message: "Demasiados intentos. Espera antes de volver a intentarlo.",
      })
      return
    }

    res.once("finish", () => {
      if (res.statusCode < 400) {
        reset(identityKey)
      }
    })
    next()
  }
}
