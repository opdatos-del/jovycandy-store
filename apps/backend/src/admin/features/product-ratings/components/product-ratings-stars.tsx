import { Star, StarSolid } from "@medusajs/icons"

type ProductRatingStarsProps = {
  value: number
  size?: "small" | "medium"
}

/**
 * Estrellas de solo lectura para una calificación entera 1–5. El texto
 * accesible resume el valor para no depender solo del color o del icono.
 */
export function ProductRatingStars({ value, size = "small" }: ProductRatingStarsProps) {
  const normalized = Math.min(5, Math.max(0, Math.round(value)))
  const iconClass = size === "medium" ? "h-4 w-4" : "h-3.5 w-3.5"
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${normalized} de 5 estrellas`}
    >
      {Array.from({ length: 5 }, (_, index) =>
        index < normalized ? (
          <StarSolid
            key={index}
            aria-hidden="true"
            className={`${iconClass} text-ui-tag-orange-icon`}
          />
        ) : (
          <Star key={index} aria-hidden="true" className={`${iconClass} text-ui-fg-muted`} />
        ),
      )}
    </span>
  )
}
