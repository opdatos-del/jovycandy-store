/**
 * PolÃ­tica de URLs de CTA del CMS.
 *
 * Acepta rutas internas absolutas de un Ãºnico slash y URLs HTTPS explÃ­citas.
 * Rechaza URLs protocol-relative (`//host`), HTTP, esquemas ejecutables, barras
 * invertidas, credenciales embebidas y caracteres de control. La allowlist de
 * hosts externos queda como decisiÃ³n de negocio; hoy cualquier HTTPS vÃ¡lido es
 * aceptable, pero nunca se interpreta como ruta interna.
 */
export function isSafeCtaUrl(value: string) {
  const candidate = value.trim()
  if (!candidate || candidate.includes("\\")) return false
  if (/[\u0000-\u001f\u007f]/.test(candidate)) return false

  if (candidate.startsWith("https://")) {
    try {
      const url = new URL(candidate)
      return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password
    } catch {
      return false
    }
  }

  if (!candidate.startsWith("/") || candidate.startsWith("//")) return false
  try {
    const url = new URL(candidate, "https://jovy.invalid")
    return url.origin === "https://jovy.invalid" && url.pathname.startsWith("/")
  } catch {
    return false
  }
}
