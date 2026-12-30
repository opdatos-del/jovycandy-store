import { Button, Text } from "@medusajs/ui"
import {
  customerPrimaryLabel,
  customerSecondaryLabel,
  formatRatingAverage,
  formatRatingDateTime,
  type ProductRatingProductSummary,
  type ProductRatingRow,
  type ProductRatingsResponse,
} from "../model"
import { ProductRatingDistributionBars } from "./product-ratings-distribution"
import { ProductRatingStars } from "./product-ratings-stars"

export function RatingsLoading() {
  return (
    <Text role="status" className="text-ui-fg-subtle mt-4 text-sm">
      Cargando calificaciones…
    </Text>
  )
}

export function RatingsError({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="border-ui-border-base bg-ui-bg-subtle mt-4 flex flex-wrap items-center gap-2 rounded-md border p-3">
      <Text role="alert" size="small" className="text-ui-fg-error">
        {error}
      </Text>
      <Button
        type="button"
        size="small"
        variant="secondary"
        onClick={onRetry}
      >
        Reintentar
      </Button>
    </div>
  )
}

export function RatingsEmpty() {
  return (
    <Text size="small" className="text-ui-fg-subtle mt-4">
      Este producto aún no tiene calificaciones.
    </Text>
  )
}

export function RatingsSummary({ summary }: { summary?: ProductRatingProductSummary }) {
  if (!summary || summary.count === 0) return null
  return (
    <div className="mt-4 grid gap-5 md:grid-cols-[190px_minmax(0,1fr)]">
      <div className="border-ui-border-base bg-ui-bg-subtle rounded-lg border p-3">
        <Text size="xsmall" className="text-ui-fg-subtle">
          Promedio
        </Text>
        <div className="mt-1 flex items-baseline gap-1">
          <span
            className="text-ui-fg-base text-3xl font-semibold tabular-nums"
            data-testid="product-ratings-average"
          >
            {formatRatingAverage(summary.average)}
          </span>
          <span className="text-ui-fg-subtle text-sm">/ 5</span>
        </div>
        <Text
          size="xsmall"
          className="text-ui-fg-subtle mt-1"
          data-testid="product-ratings-count"
        >
          {summary.count} {summary.count === 1 ? "calificación" : "calificaciones"}
        </Text>
      </div>
      <div className="min-w-0">
        <Text size="small" weight="plus" className="mb-2">
          Distribución
        </Text>
        <ProductRatingDistributionBars distribution={summary.distribution} />
      </div>
    </div>
  )
}

function RatingRow({ rating }: { rating: ProductRatingRow }) {
  const name = customerPrimaryLabel(rating.customer)
  const secondary = customerSecondaryLabel(rating.customer)
  return (
    <li className="flex flex-wrap items-start justify-between gap-2 py-2">
      <div className="min-w-0">
        <p className="text-ui-fg-base text-sm font-medium break-words">{name}</p>
        {secondary && (
          <p className="text-ui-fg-subtle text-xs break-words">{secondary}</p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <div className="flex items-center gap-1.5">
          <ProductRatingStars value={rating.rating} />
          <span className="text-ui-fg-subtle text-xs tabular-nums">
            {rating.rating} / 5
          </span>
        </div>
        <span className="text-ui-fg-subtle text-xs">
          {formatRatingDateTime(rating.created_at)}
        </span>
      </div>
    </li>
  )
}

export function RatingsRecent({
  data,
  recent,
}: {
  data: ProductRatingsResponse | null
  recent: ProductRatingRow[]
}) {
  if (!recent.length) return null
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text size="small" weight="plus">
          Últimas calificaciones
        </Text>
        {data && data.count > recent.length && (
          <Text size="xsmall" className="text-ui-fg-subtle">
            Mostrando {recent.length} de {data.count}
          </Text>
        )}
      </div>
      <ul className="divide-ui-border-base mt-2 divide-y" data-testid="product-ratings-latest">
        {recent.map((rating) => (
          <RatingRow key={rating.id} rating={rating} />
        ))}
      </ul>
    </div>
  )
}
