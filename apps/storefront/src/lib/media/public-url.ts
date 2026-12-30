/**
 * Política central de resolución de URLs de medios públicos.
 *
 * Distinción de conceptos:
 * - URL interna (backend/contenedor): `/static/...`, `http://backend:9000/...`,
 *   `http://localhost:9000/...`. No debe llegar tal cual al navegador salvo en
 *   desarrollo nativo donde storefront y backend son orígenes distintos.
 * - URL pública de medios: origen y prefijo configurados en `PUBLIC_MEDUSA_URL`
 *   (demo: gateway Caddy en el mismo origen; staging: `/api/medusa`).
 * - Origen del storefront: el host con el que el navegador abre la página
 *   (localhost, IP LAN o dominio); no se fija aquí.
 * - Origen canonical (SEO): `SITE_URL` en `lib/site.ts`, configurado por
 *   ambiente; no se deriva del host de la petición ni de la IP del WSL.
 *
 * Cuando storefront y backend público comparten origen, los medios internos se
 * devuelven como rutas root-relative (`/static/...` o `/api/medusa/static/...`)
 * para que funcionen con cualquier hostname de acceso. Si los orígenes difieren
 * (desarrollo nativo: storefront :3000, backend :9000) se conserva la URL
 * absoluta de `PUBLIC_MEDUSA_URL`; si esa variable no está definida, se usa el
 * origen público configurado del backend (`MEDUSA_BACKEND_URL` o
 * `NEXT_PUBLIC_MEDUSA_BACKEND_URL`) siempre que sea alcanzable desde el
 * navegador. Los hostnames de un solo segmento (`backend`) nunca se emiten.
 * Las URLs externas (CDN) no se reescriben.
 */
function trimTrailingSlash(value: string): string {
  return value.trim().replace(/\/+$/, "")
}

function isBrowserReachableHost(hostname: string): boolean {
  const host = hostname.toLowerCase()
  if (!host) return false
  if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]") return true
  // Hostnames de un solo segmento (`backend`, `medusa`, `postgres`...) sólo
  // resuelven dentro de la red de Docker; no deben llegar al navegador.
  return host.includes(".") || host.includes(":")
}

function sanitizePublicBaseUrl(value: string | undefined): string {
  const candidate = trimTrailingSlash(value ?? "")
  if (!candidate) return ""
  try {
    const url = new URL(candidate)
    if (url.protocol !== "http:" && url.protocol !== "https:") return ""
    if (!isBrowserReachableHost(url.hostname)) return ""
    return candidate
  } catch {
    return ""
  }
}

function resolvePublicMedusaUrl(env: NodeJS.ProcessEnv): string {
  const explicit = sanitizePublicBaseUrl(env.PUBLIC_MEDUSA_URL)
  if (explicit) return explicit
  // En desarrollo nativo el storefront :3000 y Medusa :9000 tienen orígenes
  // distintos; el origen del backend configurado es la URL pública de medios.
  const runtimeBackend = trimTrailingSlash(env.MEDUSA_BACKEND_URL ?? "")
  if (runtimeBackend) return sanitizePublicBaseUrl(runtimeBackend)
  return sanitizePublicBaseUrl(env.NEXT_PUBLIC_MEDUSA_BACKEND_URL)
}

const RAW_PUBLIC_MEDUSA_URL = resolvePublicMedusaUrl(process.env)
const RAW_SITE_URL = trimTrailingSlash(process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "")

const BACKEND_ASSET_PREFIXES = ["/static/", "/uploads/"]

function parseOrigin(value: string): string {
  if (!value) return ""
  try {
    return new URL(value).origin
  } catch {
    return ""
  }
}

function parseBasePath(value: string): string {
  if (!value) return ""
  try {
    const pathname = new URL(value).pathname.replace(/\/+$/, "")
    return pathname === "/" ? "" : pathname
  } catch {
    return ""
  }
}

function parseHost(value: string): string {
  if (!value) return ""
  try {
    return new URL(value).hostname.toLowerCase()
  } catch {
    return ""
  }
}

const MEDUSA_ORIGIN = parseOrigin(RAW_PUBLIC_MEDUSA_URL)
const SITE_ORIGIN = parseOrigin(RAW_SITE_URL)
const MEDUSA_BASE_PATH = parseBasePath(RAW_PUBLIC_MEDUSA_URL)
const SAME_ORIGIN = Boolean(MEDUSA_ORIGIN && SITE_ORIGIN && MEDUSA_ORIGIN === SITE_ORIGIN)

const INTERNAL_HOSTS = new Set(
  ["backend", "localhost", "127.0.0.1", "::1", "[::1]", parseHost(RAW_PUBLIC_MEDUSA_URL), parseHost(RAW_SITE_URL)]
    .filter(Boolean)
    .map((host) => host.toLowerCase()),
)

function isBackendAssetPath(pathname: string): boolean {
  const local = stripBasePath(pathname)
  return BACKEND_ASSET_PREFIXES.some((prefix) => local.startsWith(prefix))
}

function stripBasePath(pathname: string): string {
  if (MEDUSA_BASE_PATH && pathname.startsWith(`${MEDUSA_BASE_PATH}/`)) {
    return pathname.slice(MEDUSA_BASE_PATH.length)
  }
  return pathname
}

function resolveRootRelative(candidate: string): string {
  if (!isBackendAssetPath(candidate)) return candidate
  const localPath = stripBasePath(candidate)
  if (SAME_ORIGIN) return `${MEDUSA_BASE_PATH}${localPath}`
  return RAW_PUBLIC_MEDUSA_URL ? `${RAW_PUBLIC_MEDUSA_URL}${localPath}` : candidate
}

function resolveBackendAsset(url: URL, localPath: string): string {
  // Mismo gateway que el storefront: ruta relativa, válida desde cualquier host.
  if (SAME_ORIGIN) return `${MEDUSA_BASE_PATH}${localPath}${url.search}`
  // Orígenes distintos (desarrollo nativo): apuntar al backend público.
  if (RAW_PUBLIC_MEDUSA_URL) return `${RAW_PUBLIC_MEDUSA_URL}${localPath}${url.search}`
  // Sin origen público configurado nunca se filtra un host interno.
  return `${MEDUSA_BASE_PATH}${localPath}${url.search}`
}

function resolveInternalNonAsset(url: URL, localPath: string): string {
  // URLs internas que no son medios: conservar el comportamiento previo.
  if (SAME_ORIGIN) return `${url.pathname}${url.search}`
  if (!RAW_PUBLIC_MEDUSA_URL) return `${MEDUSA_BASE_PATH}${localPath}${url.search}`
  return `${RAW_PUBLIC_MEDUSA_URL}${localPath}${url.search}`
}

function resolveAbsoluteMedia(candidate: string): string {
  if (!RAW_PUBLIC_MEDUSA_URL && !RAW_SITE_URL) return candidate
  try {
    const url = new URL(candidate)
    const host = url.hostname.toLowerCase()
    if (!INTERNAL_HOSTS.has(host)) return candidate
    const localPath = stripBasePath(url.pathname)
    if (isBackendAssetPath(url.pathname)) return resolveBackendAsset(url, localPath)
    return resolveInternalNonAsset(url, localPath)
  } catch {
    return candidate
  }
}

export function publicMediaUrl(value: string | null | undefined): string {
  if (!value) return ""
  const candidate = value.trim()
  if (!candidate) return ""

  // URLs protocol-relative (`//cdn...`) se tratan como externas.
  if (candidate.startsWith("//")) return candidate

  // Rutas root-relative ya almacenadas.
  if (candidate.startsWith("/")) return resolveRootRelative(candidate)

  // Esquemas no HTTP (data:, blob:, etc.) se conservan.
  if (!/^https?:\/\//i.test(candidate)) return candidate

  return resolveAbsoluteMedia(candidate)
}
