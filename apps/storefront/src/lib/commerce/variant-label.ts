/**
 * Etiquetas internas que Medusa genera para productos de una sola variante.
 * No aportan información al comprador y no deben mostrarse en carrito/checkout.
 */
export function visibleVariantTitle(title: string | null | undefined): string {
  const value = title?.trim()
  if (!value) return ""
  if (/^default(\s+(variant|option value))?$/i.test(value)) return ""
  return value
}
