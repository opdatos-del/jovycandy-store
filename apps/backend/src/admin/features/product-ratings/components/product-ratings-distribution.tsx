import { StarSolid } from "@medusajs/icons"
import { distributionRows, type ProductRatingDistribution } from "../model"

/**
 * Distribución 1–5 con barras proporcionales al total de calificaciones activas.
 * Cada fila expone su equivalente textual para lectores de pantalla.
 */
export function ProductRatingDistributionBars({
  distribution,
}: {
  distribution: ProductRatingDistribution
}) {
  const rows = distributionRows(distribution)
  return (
    <div className="flex flex-col gap-2" data-testid="product-ratings-distribution">
      {rows.map((row) => (
        <div
          key={row.key}
          role="img"
          aria-label={`${row.rating} ${row.rating === 1 ? "estrella" : "estrellas"}: ${row.count} ${row.count === 1 ? "calificación" : "calificaciones"}`}
          className="grid grid-cols-[2.75rem_minmax(0,1fr)_2rem] items-center gap-2"
        >
          <span
            aria-hidden="true"
            className="text-ui-fg-subtle inline-flex items-center gap-1 text-xs tabular-nums"
          >
            {row.rating}
            <StarSolid className="text-ui-tag-orange-icon h-3 w-3" />
          </span>
          <span
            aria-hidden="true"
            className="bg-ui-bg-subtle block h-2 overflow-hidden rounded-full"
          >
            <span
              className="bg-ui-tag-orange-icon block h-full rounded-full"
              style={{ width: `${row.percent}%` }}
            />
          </span>
          <span
            aria-hidden="true"
            className="text-ui-fg-subtle text-right text-xs tabular-nums"
          >
            {row.count}
          </span>
        </div>
      ))}
    </div>
  )
}
