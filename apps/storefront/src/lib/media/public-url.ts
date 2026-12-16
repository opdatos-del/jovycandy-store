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
 * absoluta de `PUBLIC_MEDUSA_URL`. Las URLs externas (CDN) no se reescriben.
 */
const RAW_PUBLIC_MEDUSA_URL = (process.env.PUBLIC_MEDUSA_URL ?? "").trim().replace(/\/+$/, "")
const RAW_SITE_URL = (
  process.env.SITE_URL ??
  process.env.NEXT_PUBLIC_SITE_URL ??
  ""
)
  .trim()
  .replace(/\/+$/, "")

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
  return BACKEND_ASSET_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

export function publicMediaUrl(value: string | null | undefined): string {
  if (!value) return ""
  const candidate = value.trim()
  if (!candidate) return ""

  // URLs protocol-relative (`//cdn...`) se tratan como externas.
  if (candidate.startsWith("//")) return candidate

  // Rutas root-relative ya almacenadas.
  if (candidate.startsWith("/")) {
    if (!isBackendAssetPath(candidate)) return candidate
    if (SAME_ORIGIN) {
      return MEDUSA_BASE_PATH ? `${MEDUSA_BASE_PATH}${candidate}` : candidate
    }
    return RAW_PUBLIC_MEDUSA_URL ? `${RAW_PUBLIC_MEDUSA_URL}${candidate}` : candidate
  }

  // Esquemas no HTTP (data:, blob:, etc.) se conservan.
  if (!/^https?:\/\//i.test(candidate)) return candidate

  if (!RAW_PUBLIC_MEDUSA_URL && !RAW_SITE_URL) return candidate
  try {
    const url = new URL(candidate)
    const host = url.hostname.toLowerCase()
    if (!INTERNAL_HOSTS.has(host)) return candidate

    // Mismo gateway que el storefront: ruta relativa, válida desde cualquier host.
    if (SAME_ORIGIN) {
      return `${url.pathname}${url.search}`
    }

    // Orígenes distintos (desarrollo nativo): apuntar al backend público.
    if (!RAW_PUBLIC_MEDUSA_URL) return candidate
    return `${RAW_PUBLIC_MEDUSA_URL}${url.pathname}${url.search}`
  } catch {
    return candidate
  }
}
