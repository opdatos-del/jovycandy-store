/**
 * Política central de resolución de URLs de medios en el backend (AUD-10-R).
 *
 * Mismo criterio que `apps/storefront/src/lib/media/public-url.ts`, sin
 * acoplar backend y frontend: aquí se resuelve en los límites de salida de la
 * API (Admin y Store) para que las URLs persistidas con hosts internos o
 * antiguos de la demo (`http://10.x.x.x:8080/static/...`, `http://localhost:...`,
 * `http://backend:9000/...`) se serialicen como rutas root-relative válidas
 * desde cualquier hostname de acceso.
 *
 * - Rutas internas del provider local (`/static/...`, `/uploads/...`) pasan a
 *   `${basePath}/static/...`, donde `basePath` es el prefijo público del backend
 *   (vacío en la demo con gateway en raíz; `/api/medusa` en staging).
 * - Un origen distinto con host interno (backend, localhost, loopback, IP
 *   privada/LAN) y ruta de asset local también se normaliza. Así una URL LAN
 *   almacenada no depende de que esa IP sea alcanzable desde el navegador.
 * - URLs externas legítimas (CDN) no se reescriben.
 * - Esquemas no HTTP (`data:`, `blob:`) y URLs protocol-relative se conservan.
 */
export type MediaUrlEnv = {
  PUBLIC_MEDUSA_URL?: string
  PUBLIC_BASE_URL?: string
  PUBLIC_STOREFRONT_URL?: string
  SITE_URL?: string
  FILE_BACKEND_URL?: string
}

export type MediaUrlPolicy = {
  basePath: string
  internalHosts: Set<string>
}

const ASSET_PREFIXES = ["/static/", "/uploads/"]
const ASSET_SUFFIXES = ["/static", "/uploads"]
const INTERNAL_HOSTNAMES = ["backend", "localhost", "127.0.0.1", "::1", "[::1]"]

function firstNonEmpty(...values: Array<string | undefined>): string {
  for (const value of values) {
    const trimmed = (value ?? "").trim()
    if (trimmed) return trimmed.replace(/\/+$/, "")
  }
  return ""
}

function parseUrl(value: string): URL | null {
  if (!value) return null
  try {
    return new URL(value)
  } catch {
    return null
  }
}

function normalizeBasePath(value: string): string {
  if (!value) return ""
  try {
    let pathname = new URL(value).pathname.replace(/\/+$/, "")
    // `FILE_BACKEND_URL` incluye el segmento del provider (`/static` o
    // `/uploads`); el prefijo público del gateway termina antes de ese asset.
    for (const suffix of ASSET_SUFFIXES) {
      if (pathname === suffix) return ""
      if (pathname.endsWith(suffix)) {
        pathname = pathname.slice(0, -suffix.length).replace(/\/+$/, "")
        break
      }
    }
    return pathname === "/" ? "" : pathname
  } catch {
    return ""
  }
}

function parseIpv4Octets(host: string): number[] | null {
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!ipv4) return null
  const octets = ipv4.slice(1).map(Number)
  return octets.some((octet) => octet > 255) ? null : octets
}

function isPrivateIpv4(octets: number[]): boolean {
  const [a, b] = octets
  return (
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254)
  )
}

function isPrivateOrLoopbackHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, "")
  if (!host) return false
  if (host === "localhost" || host === "backend" || host === "::1") return true
  if (host.endsWith(".local") || host.endsWith(".localhost")) return true

  const octets = parseIpv4Octets(host)
  return octets !== null && isPrivateIpv4(octets)
}

export function createMediaUrlPolicy(env: MediaUrlEnv = process.env): MediaUrlPolicy {
  const medusaUrl = firstNonEmpty(
    env.PUBLIC_MEDUSA_URL,
    env.PUBLIC_BASE_URL,
    env.PUBLIC_STOREFRONT_URL,
    env.SITE_URL,
    env.FILE_BACKEND_URL,
  )
  let basePath = normalizeBasePath(medusaUrl)
  if (!basePath) {
    basePath = normalizeBasePath(firstNonEmpty(env.FILE_BACKEND_URL))
  }

  const internalHosts = new Set<string>(INTERNAL_HOSTNAMES)
  for (const candidate of [
    medusaUrl,
    env.PUBLIC_MEDUSA_URL,
    env.PUBLIC_BASE_URL,
    env.PUBLIC_STOREFRONT_URL,
    env.SITE_URL,
    env.FILE_BACKEND_URL,
  ]) {
    const parsed = parseUrl(firstNonEmpty(candidate))
    if (parsed?.hostname) internalHosts.add(parsed.hostname.toLowerCase())
  }

  return { basePath, internalHosts }
}

const DEFAULT_POLICY = createMediaUrlPolicy()

function stripBasePath(pathname: string, basePath: string): string {
  if (basePath && pathname.startsWith(`${basePath}/`)) {
    return pathname.slice(basePath.length)
  }
  return pathname
}

function isAssetPath(pathname: string, basePath: string): boolean {
  const local = stripBasePath(pathname, basePath)
  return ASSET_PREFIXES.some((prefix) => local.startsWith(prefix))
}

function isInternalHost(hostname: string, policy: MediaUrlPolicy): boolean {
  const host = hostname.toLowerCase()
  return policy.internalHosts.has(host) || isPrivateOrLoopbackHost(host)
}

/**
 * Devuelve la URL pública de un medio interno o el valor original si no es un
 * medio interno reconocible.
 */
export function resolvePublicMediaUrl(
  value: string | null | undefined,
  policy: MediaUrlPolicy = DEFAULT_POLICY,
): string {
  if (!value) return ""
  const candidate = value.trim()
  if (!candidate) return ""

  // Protocol-relative (`//cdn...`) se considera externa.
  if (candidate.startsWith("//")) return candidate

  if (candidate.startsWith("/")) {
    if (!isAssetPath(candidate, policy.basePath)) return candidate
    if (
      policy.basePath &&
      (candidate === policy.basePath || candidate.startsWith(`${policy.basePath}/`))
    ) {
      return candidate
    }
    return `${policy.basePath}${candidate}`
  }

  if (!/^https?:\/\//i.test(candidate)) return candidate

  const url = parseUrl(candidate)
  if (!url) return candidate
  if (!isInternalHost(url.hostname, policy)) return candidate
  if (!isAssetPath(url.pathname, policy.basePath)) return candidate

  const localPath = stripBasePath(url.pathname, policy.basePath)
  return `${policy.basePath}${localPath}${url.search}`
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function normalizeValue(value: unknown, policy: MediaUrlPolicy): unknown {
  if (typeof value === "string") {
    if (!value) return value
    // Evita recorrer texto arbitrario: solo cadenas con forma de URL.
    if (!/^(\/|https?:\/\/)/i.test(value)) return value
    const next = resolvePublicMediaUrl(value, policy)
    return next === value.trim() ? value : next
  }
  if (Array.isArray(value)) {
    let changed = false
    const next = value.map((item) => {
      const normalized = normalizeValue(item, policy)
      if (normalized !== item) changed = true
      return normalized
    })
    return changed ? next : value
  }
  if (isPlainObject(value)) {
    let changed = false
    const next: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) {
      const normalized = normalizeValue(item, policy)
      if (normalized !== item) changed = true
      next[key] = normalized
    }
    return changed ? next : value
  }
  return value
}

/**
 * Recorre un payload JSON y normaliza únicamente las URLs de medios internos.
 * Devuelve la misma referencia cuando no hay cambios.
 */
export function normalizeMediaUrlsInPayload<T>(
  payload: T,
  policy: MediaUrlPolicy = DEFAULT_POLICY,
): T {
  return normalizeValue(payload, policy) as T
}
