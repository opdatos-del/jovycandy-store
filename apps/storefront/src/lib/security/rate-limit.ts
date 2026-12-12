/**
 * Limitador de intentos en memoria para los formularios de acceso.
 *
 * No sustituye un WAF ni un limitador distribuido: en producción detrás de
 * varias instancias hay que usar Redis o el limitador del proxy. Aquí frena
 * fuerza bruta y enumeración desde una misma IP mientras la app corre en local
 * o en una sola instancia.
 */
type Bucket = { count: number; resetAt: number }

const STORE_KEY = Symbol.for("jovy.rate-limit")
const store: Map<string, Bucket> =
  (globalThis as unknown as Record<symbol, Map<string, Bucket>>)[STORE_KEY] ??
  new Map<string, Bucket>()

if (!(globalThis as unknown as Record<symbol, Map<string, Bucket>>)[STORE_KEY]) {
  ;(globalThis as unknown as Record<symbol, Map<string, Bucket>>)[STORE_KEY] = store
}

function prune(now: number) {
  if (store.size < 5_000) return
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key)
  }
}

export function consume(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  prune(now)
  const current = store.get(key)
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfter: 0 }
  }
  current.count += 1
  if (current.count > limit) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1_000)) }
  }
  return { allowed: true, retryAfter: 0 }
}

export function resetLimit(key: string) {
  store.delete(key)
}

/**
 * IP del cliente. Caddy sobrescribe `X-Real-IP` y `X-Forwarded-For` con la
 * conexión real; no se confía en valores añadidos por el cliente. Si no hay
 * proxy (solo loopback), se usa `local`.
 */
export function clientAddress(request: Request) {
  const realIp = request.headers.get("x-real-ip")?.trim()
  if (realIp) return realIp
  const forwarded = request.headers.get("x-forwarded-for")
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean)
  return forwarded?.at(-1) ?? "local"
}
