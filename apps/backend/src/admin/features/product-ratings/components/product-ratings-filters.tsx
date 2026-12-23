import { Button, Input } from "@medusajs/ui"
import { RATING_FILTER_OPTIONS } from "../model"

type ProductRatingsFiltersProps = {
  qDraft: string
  onQChange: (value: string) => void
  productIdDraft: string
  onProductIdChange: (value: string) => void
  ratingDraft: string
  onRatingChange: (value: string) => void
  dateFromDraft: string
  onDateFromChange: (value: string) => void
  dateToDraft: string
  onDateToChange: (value: string) => void
  filterError: string | null
  onSubmit: () => void
  onReset: () => void
}

/**
 * Filtros acotados del listado. Los borradores viven aquí hasta pulsar Buscar,
 * de modo que escribir no dispare una petición por tecla.
 */
export function ProductRatingsFilters({
  qDraft,
  onQChange,
  productIdDraft,
  onProductIdChange,
  ratingDraft,
  onRatingChange,
  dateFromDraft,
  onDateFromChange,
  dateToDraft,
  onDateToChange,
  filterError,
  onSubmit,
  onReset,
}: ProductRatingsFiltersProps) {
  return (
    <section aria-label="Filtros de calificaciones" className="flex flex-col gap-3">
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-[240px] flex-1 flex-col gap-1 md:max-w-xl">
            <label htmlFor="product-rating-search" className="text-ui-fg-subtle text-xs font-medium">
              Buscar
            </label>
            <Input
              id="product-rating-search"
              type="search"
              value={qDraft}
              placeholder="Producto, handle, cliente o correo"
              onChange={(event) => onQChange(event.target.value)}
            />
          </div>
          <div className="flex min-w-[200px] flex-col gap-1 md:w-64">
            <label htmlFor="product-rating-product-id" className="text-ui-fg-subtle text-xs font-medium">
              Producto (ID)
            </label>
            <Input
              id="product-rating-product-id"
              type="text"
              value={productIdDraft}
              placeholder="prod_…"
              onChange={(event) => onProductIdChange(event.target.value)}
            />
          </div>
          <div className="flex min-w-[150px] flex-col gap-1">
            <label htmlFor="product-rating-stars" className="text-ui-fg-subtle text-xs font-medium">
              Calificación
            </label>
            <select
              id="product-rating-stars"
              value={ratingDraft}
              onChange={(event) => onRatingChange(event.target.value)}
              className="border-ui-border-base bg-ui-bg-base text-ui-fg-base focus-visible:ring-ui-border-interactive h-8 rounded-md border px-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
            >
              {RATING_FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="product-rating-date-from" className="text-ui-fg-subtle text-xs font-medium">
              Desde
            </label>
            <Input
              id="product-rating-date-from"
              type="date"
              value={dateFromDraft}
              max={dateToDraft || undefined}
              onChange={(event) => onDateFromChange(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="product-rating-date-to" className="text-ui-fg-subtle text-xs font-medium">
              Hasta
            </label>
            <Input
              id="product-rating-date-to"
              type="date"
              value={dateToDraft}
              min={dateFromDraft || undefined}
              onChange={(event) => onDateToChange(event.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="small">
              Buscar
            </Button>
            <Button type="button" size="small" variant="secondary" onClick={onReset}>
              Limpiar
            </Button>
          </div>
        </div>
        <p className="text-ui-fg-subtle text-xs">
          La búsqueda coincide con el título o handle del producto y con el correo o nombre del cliente.
          El rango de fechas filtra por fecha de creación de la calificación.
        </p>
        {filterError && (
          <p role="alert" className="text-ui-fg-error text-sm">
            {filterError}
          </p>
        )}
      </form>
    </section>
  )
}
