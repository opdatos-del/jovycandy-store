import { ratingFill } from "@/lib/commerce/product-rating"

type StarRatingSize = "sm" | "md" | "lg"

type StarRatingProps = {
  average: number | null | undefined
  /** Etiqueta textual equivalente (promedio y conteo) para lectores de pantalla. */
  label: string
  size?: StarRatingSize
  className?: string
}

export function StarGlyph({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 2.8 14.82 8.52 21.13 9.44 16.56 13.89 17.64 20.18 12 17.2 6.36 20.18 7.44 13.89 2.87 9.44 9.18 8.52 12 2.8Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={filled ? 0 : 1.7}
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Estrellas de solo lectura en escala 1–5 con relleno por mitades. El SVG es
 * decorativo y la información queda en `role="img"` + `aria-label`.
 */
export function StarRating({
  average,
  label,
  size = "sm",
  className,
}: StarRatingProps) {
  const { full, half } = ratingFill(average)
  return (
    <span
      className={`star-rating star-rating--${size}${className ? ` ${className}` : ""}`}
      role="img"
      aria-label={label}
    >
      {[0, 1, 2, 3, 4].map((index) => {
        const fillPercent = index < full ? 100 : index === full && half ? 50 : 0
        return (
          <span key={index} className="star-rating__star" aria-hidden="true">
            <span className="star-rating__layer star-rating__layer--empty">
              <StarGlyph filled={false} />
            </span>
            {fillPercent > 0 ? (
              <span
                className="star-rating__layer star-rating__layer--fill"
                style={{ width: `${fillPercent}%` }}
              >
                <StarGlyph filled />
              </span>
            ) : null}
          </span>
        )
      })}
    </span>
  )
}
