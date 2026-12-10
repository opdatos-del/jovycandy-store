const PUBLIC_MEDUSA_URL = (process.env.PUBLIC_MEDUSA_URL ?? "").replace(/\/$/, "")

/**
 * Reescribe medios absolutos que apuntan al backend local hacia la URL pública
 * del gateway. En Docker el navegador no puede resolver `localhost:9000` ni
 * `backend:9000`; en desarrollo nativo se conserva la URL original.
 */
export function publicMediaUrl(value: string | null | undefined): string {
  if (!value) return ""
  if (!/^https?:\/\//.test(value)) {
    if (PUBLIC_MEDUSA_URL && value.startsWith("/static/")) {
      return `${PUBLIC_MEDUSA_URL}${value}`
    }
    return value
  }
  if (!PUBLIC_MEDUSA_URL) return value
  try {
    const url = new URL(value)
    if (
      url.hostname === "backend" ||
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "[::1]"
    ) {
      return `${PUBLIC_MEDUSA_URL}${url.pathname}${url.search}`
    }
  } catch {
    return value
  }
  return value
}
