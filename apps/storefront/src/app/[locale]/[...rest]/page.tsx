import { notFound } from "next/navigation"

/**
 * Cualquier ruta no reconocida dentro del locale cae en el 404 con marca de
 * `[locale]/not-found.tsx`. Las rutas reales tienen prioridad sobre este
 * catch-all.
 */
export default function CatchAllRoute() {
  notFound()
}

export const instant = false
