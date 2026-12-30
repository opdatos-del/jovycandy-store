const CONTROL_CHARS = /[\u0000-\u001f\u007f]/
const BASE_ORIGIN = "https://jovy.invalid"

function decodePathname(pathname: string) {
  try {
    return decodeURIComponent(pathname)
  } catch {
    return null
  }
}

function parseInternalUrl(value: string): URL | null {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null
  if (CONTROL_CHARS.test(value)) return null
  try {
    const url = new URL(value, BASE_ORIGIN)
    if (url.origin !== BASE_ORIGIN) return null
    if (url.pathname.startsWith("//")) return null
    return url
  } catch {
    return null
  }
}

function matchesLocale(pathname: string, localePrefix: string): boolean {
  return pathname === localePrefix || pathname.startsWith(`${localePrefix}/`)
}

/**
 * Valida una ruta interna de retorno (`next`) para el login.
 * Solo admite rutas del mismo origen dentro del locale actual, sin esquema,
 * host, barras invertidas ni caracteres de control. Elimina cualquier `next`
 * anidado para evitar cadenas de redirección.
 */
export function safeNextPath(raw: string | null | undefined, locale: string): string | null {
  if (typeof raw !== "string") return null
  const value = raw.trim()
  if (!value || value.length > 512) return null

  const url = parseInternalUrl(value)
  if (!url) return null

  const decoded = decodePathname(url.pathname)
  if (!decoded || CONTROL_CHARS.test(decoded) || decoded.includes("\\")) return null

  const localePrefix = `/${locale}`
  if (!matchesLocale(url.pathname, localePrefix)) return null
  if (url.pathname.startsWith(`${localePrefix}/api/`)) return null

  url.searchParams.delete("next")
  const search = url.searchParams.toString()
  return `${url.pathname}${search ? `?${search}` : ""}${url.hash}`
}
