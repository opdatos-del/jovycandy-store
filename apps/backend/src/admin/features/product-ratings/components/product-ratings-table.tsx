import { Trash } from "@medusajs/icons"
import { Badge, Button } from "@medusajs/ui"
import {
  customerPrimaryLabel,
  customerSecondaryLabel,
  formatRatingDateTime,
  productSecondaryLabel,
  productTitle,
  type ProductRatingRow,
} from "../model"
import { ProductRatingStars } from "./product-ratings-stars"

type ProductRatingsTableProps = {
  ratings: ProductRatingRow[]
  loading: boolean
  error: string | null
  emptyTitle: string
  emptyDescription: string
  canDelete: boolean
  deletingId: string | null
  onRetry: () => void
  onDelete: (rating: ProductRatingRow) => void
}

/**
 * Tabla de calificaciones activas. En pantallas estrechas se desplaza en
 * horizontal para conservar todas las columnas y el foco por teclado.
 */
export function ProductRatingsTable({
  ratings,
  loading,
  error,
  emptyTitle,
  emptyDescription,
  canDelete,
  deletingId,
  onRetry,
  onDelete,
}: ProductRatingsTableProps) {
  return (
    <div
      className="jovy-scroll overflow-x-auto"
      data-testid="product-ratings-table-scroll"
      role="region"
      tabIndex={0}
      aria-label="Tabla de calificaciones, desplazable horizontalmente"
    >
      <table
        className="w-full min-w-[900px] table-fixed text-left text-sm"
        aria-label="Calificaciones de productos"
        aria-busy={loading}
      >
        <colgroup>
          <col style={{ width: 280 }} />
          <col style={{ width: 220 }} />
          <col style={{ width: 150 }} />
          <col style={{ width: 190 }} />
          <col style={{ width: 90 }} />
        </colgroup>
        <thead className="text-ui-fg-subtle">
          <tr className="border-ui-border-base border-b">
            <th scope="col" className="py-2 pr-3 font-medium">
              Producto
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Cliente
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Calificación
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Fecha
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody className="divide-ui-border-base divide-y">
          {ratings.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-3 py-10 text-center">
                {loading ? (
                  <p role="status" className="text-ui-fg-subtle">
                    Cargando calificaciones…
                  </p>
                ) : error ? (
                  <div className="flex flex-col items-center gap-2">
                    <p role="alert" className="text-ui-fg-error">
                      {error}
                    </p>
                    <Button type="button" size="small" variant="secondary" onClick={onRetry}>
                      Reintentar
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <p className="text-ui-fg-base font-medium">{emptyTitle}</p>
                    <p className="text-ui-fg-subtle text-sm">{emptyDescription}</p>
                  </div>
                )}
              </td>
            </tr>
          ) : (
            ratings.map((rating) => {
              const customer = customerPrimaryLabel(rating.customer)
              const customerSecondary = customerSecondaryLabel(rating.customer)
              const title = productTitle(rating)
              const productSecondary = productSecondaryLabel(rating)
              const deleting = deletingId === rating.id
              return (
                <tr key={rating.id} data-testid={`product-rating-row-${rating.id}`} className="align-top">
                  <td className="py-3 pr-3">
                    <div className="flex items-start gap-2.5">
                      {rating.product?.thumbnail ? (
                        <img
                          src={rating.product.thumbnail}
                          alt=""
                          loading="lazy"
                          className="border-ui-border-base h-10 w-10 shrink-0 rounded-md border object-cover"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="border-ui-border-base bg-ui-bg-subtle text-ui-fg-muted grid h-10 w-10 shrink-0 place-items-center rounded-md border text-xs"
                        >
                          —
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-ui-fg-base font-medium break-words">{title}</p>
                        <p className="text-ui-fg-subtle text-xs break-words">{productSecondary}</p>
                        {rating.product_missing && (
                          <Badge color="red" size="xsmall" className="mt-1">
                            Producto ausente
                          </Badge>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="text-ui-fg-base font-medium break-words">{customer}</p>
                    {customerSecondary && (
                      <p className="text-ui-fg-subtle text-xs break-words">{customerSecondary}</p>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex flex-col gap-1">
                      <ProductRatingStars value={rating.rating} />
                      <span className="text-ui-fg-subtle text-xs tabular-nums">
                        {rating.rating} / 5
                      </span>
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="text-ui-fg-base whitespace-nowrap">
                      {formatRatingDateTime(rating.created_at)}
                    </p>
                    {rating.updated_at && rating.updated_at !== rating.created_at && (
                      <p className="text-ui-fg-subtle text-xs">
                        Actualizada {formatRatingDateTime(rating.updated_at)}
                      </p>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    {canDelete ? (
                      <Button
                        type="button"
                        size="small"
                        variant="transparent"
                        aria-label={`Eliminar calificación de ${customer} para ${title}`}
                        title="Eliminar calificación"
                        isLoading={deleting}
                        disabled={deleting}
                        onClick={() => onDelete(rating)}
                        className="jovy-icon-button text-ui-fg-subtle hover:text-ui-fg-error focus-visible:ring-ui-border-interactive h-8 w-8 p-0 focus-visible:ring-2 focus-visible:outline-none"
                      >
                        <Trash />
                      </Button>
                    ) : (
                      <span className="text-ui-fg-muted" aria-hidden="true">
                        —
                      </span>
                    )}
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
