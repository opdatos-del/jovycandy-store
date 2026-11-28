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
 * IP del cliente. `x-forwarded-for` solo es confiable si el proxy de despliegue
 * lo escribe y limpia; en local no llega y se usa `local`.
 */
export function clientAddress(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || request.headers.get("x-real-ip")?.trim() || "local"
}
