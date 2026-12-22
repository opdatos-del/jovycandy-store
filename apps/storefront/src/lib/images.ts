/** Construye un srcset para variantes `-<width>.webp` generadas en public/. */
export function responsiveSrcSet(path: string, widths: number[]) {
  const dot = path.lastIndexOf(".")
  if (dot === -1) return undefined
  const base = path.slice(0, dot)
  return widths.map((width) => `${base}-${width}.webp ${width}w`).join(", ")
}

export function isLocalAsset(path: string | null | undefined, prefix: string) {
  return Boolean(path && path.startsWith(prefix))
}

/**
 * Variantes de ancho para medios que redimensionan por URL (`?width=`),
 * como el CDN de imágenes de Medusa. Los recursos locales sin ese parámetro
 * se devuelven sin `srcset` para no inventar URLs inexistentes.
 */
export function widthParamSrcSet(path: string, widths: number[]) {
  if (!/[?&]width=\d+/.test(path)) return undefined
  return widths.map((width) => `${withImageWidth(path, width)} ${width}w`).join(", ")
}

export function withImageWidth(path: string, width: number) {
  if (!/[?&]width=\d+/.test(path)) return path
  return path.replace(/([?&]width=)\d+/, (match) => match.replace(/\d+$/, String(width)))
}
