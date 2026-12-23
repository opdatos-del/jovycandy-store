import { ArrowPath } from "@medusajs/icons"
import { Button, Container, Text, toast, usePrompt } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { PageHeader } from "@admin/shared/components/page-header"
import { useJovyPermissions } from "@admin/shared/hooks/use-jovy-permissions"
import { errorMessage } from "@admin/shared/lib/admin-api"
import { productRatingsApi } from "../api"
import { useProductRatingsQuery } from "../hooks/use-product-ratings"
import {
  PRODUCT_ID_PATTERN,
  PRODUCT_RATING_PAGE_SIZES,
  customerPrimaryLabel,
  formatRatingAverage,
  hasActiveProductRatingFilters,
  normalizeProductRatingPageSize,
  paginationItems,
  productIdFromSearch,
  productTitle,
  type ProductRatingPageSize,
  type ProductRatingRow,
} from "../model"
import { ProductRatingsFilters } from "./product-ratings-filters"
import { ProductRatingsTable } from "./product-ratings-table"

function initialProductId() {
  return typeof window === "undefined" ? "" : productIdFromSearch(window.location.search)
}

function syncProductIdParam(productId: string) {
  if (typeof window === "undefined") return
  const url = new URL(window.location.href)
  if (productId) url.searchParams.set("product_id", productId)
  else url.searchParams.delete("product_id")
  const next = `${url.pathname}${url.search}`
  if (`${window.location.pathname}${window.location.search}` !== next) {
    window.history.replaceState(null, "", next)
  }
}

function Kpi({
  label,
  value,
  suffix,
  testId,
}: {
  label: string
  value: string
  suffix?: string
  testId: string
}) {
  return (
    <div
      className="border-ui-border-base bg-ui-bg-subtle rounded-lg border p-4"
      data-testid={testId}
    >
      <Text size="xsmall" className="text-ui-fg-subtle">
        {label}
      </Text>
      <p className="text-ui-fg-base mt-1 text-2xl font-semibold tabular-nums">
        {value}
        {suffix && <span className="text-ui-fg-subtle ml-1 text-sm font-normal">{suffix}</span>}
      </p>
    </div>
  )
}

/**
 * Página de moderación de calificaciones: KPIs globales, filtros acotados,
 * tabla paginada y eliminación con confirmación. El borrado es lógico y la
 * autorización se valida otra vez en el backend.
 */
export function ProductRatingsPage() {
  const prompt = usePrompt()
  const permissions = useJovyPermissions()
  const canDelete = permissions.can("jovy_ratings", "delete")

  const [productIdDraft, setProductIdDraft] = useState(initialProductId)
  const [ratingDraft, setRatingDraft] = useState("")
  const [qDraft, setQDraft] = useState("")
  const [dateFromDraft, setDateFromDraft] = useState("")
  const [dateToDraft, setDateToDraft] = useState("")

  const [productId, setProductId] = useState(initialProductId)
  const [rating, setRating] = useState("")
  const [q, setQ] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<ProductRatingPageSize>(20)

  const [filterError, setFilterError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const { ratings, total, summary, loading, refreshing, error, reload } = useProductRatingsQuery({
    productId,
    rating,
    q,
    dateFrom,
    dateTo,
    limit,
    page,
  })

  const totalPages = Math.max(1, Math.ceil(total / limit))

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const applyFilters = () => {
    const nextProductId = productIdDraft.trim()
    if (nextProductId && !PRODUCT_ID_PATTERN.test(nextProductId)) {
      setFilterError("El ID de producto debe tener el formato prod_…")
      return
    }
    if (dateFromDraft && dateToDraft && dateFromDraft > dateToDraft) {
      setFilterError("La fecha Desde debe ser anterior o igual a Hasta.")
      return
    }
    setFilterError(null)
    setNotice(null)
    setActionError(null)
    setProductId(nextProductId)
    setRating(ratingDraft)
    setQ(qDraft.trim())
    setDateFrom(dateFromDraft)
    setDateTo(dateToDraft)
    setPage(1)
    syncProductIdParam(nextProductId)
  }

  const resetFilters = () => {
    setFilterError(null)
    setNotice(null)
    setActionError(null)
    setProductIdDraft("")
    setRatingDraft("")
    setQDraft("")
    setDateFromDraft("")
    setDateToDraft("")
    setProductId("")
    setRating("")
    setQ("")
    setDateFrom("")
    setDateTo("")
    setPage(1)
    syncProductIdParam("")
  }

  const deleteRating = async (ratingRow: ProductRatingRow) => {
    const confirmed = await prompt({
      title: "Eliminar calificación",
      description: `Se eliminará la calificación de ${customerPrimaryLabel(ratingRow.customer)} para ${productTitle(ratingRow)}. Es un borrado lógico y dejará de contar en el promedio.`,
      confirmText: "Eliminar",
      cancelText: "Cancelar",
    })
    if (!confirmed) return

    setDeletingId(ratingRow.id)
    setActionError(null)
    setNotice(null)
    try {
      await productRatingsApi.remove(ratingRow.id)
      const message = "Calificación eliminada."
      setNotice(message)
      toast.success(message)
      if (ratings.length === 1 && page > 1) setPage(page - 1)
      else await reload({ silent: true })
    } catch (reason) {
      const message = errorMessage(reason, "No se pudo eliminar la calificación.")
      setActionError(message)
      toast.error(message)
    } finally {
      setDeletingId(null)
    }
  }

  const filtersActive = hasActiveProductRatingFilters({
    productId,
    rating,
    q,
    dateFrom,
    dateTo,
  })

  return (
    <div className="flex flex-col gap-y-4" data-jovy-quality data-testid="jovy-product-ratings-page">
      <PageHeader
        title="Calificaciones"
        description="Valoraciones de clientes con estrellas 1–5 en productos publicados. No hay comentarios ni texto libre."
        actions={
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={() => void reload({ silent: true })}
            isLoading={refreshing}
            disabled={loading}
          >
            <ArrowPath /> Actualizar
          </Button>
        }
      >
        {actionError && (
          <p role="alert" className="text-ui-fg-error mt-3 text-sm">
            {actionError}
          </p>
        )}
        {notice && (
          <p role="status" className="text-ui-fg-subtle mt-3 text-sm">
            {notice}
          </p>
        )}
      </PageHeader>

      <Container className="p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" data-testid="product-ratings-kpis">
          <Kpi
            label="Total de calificaciones"
            value={summary ? String(summary.count) : "—"}
            testId="product-ratings-kpi-total"
          />
          <Kpi
            label="Promedio"
            value={summary ? formatRatingAverage(summary.average) : "—"}
            suffix={summary && summary.average !== null ? "/ 5" : undefined}
            testId="product-ratings-kpi-average"
          />
          <Kpi
            label="Productos calificados"
            value={summary ? String(summary.products_count) : "—"}
            testId="product-ratings-kpi-products"
          />
        </div>
      </Container>

      <Container className="p-4 sm:p-6">
        <ProductRatingsFilters
          qDraft={qDraft}
          onQChange={setQDraft}
          productIdDraft={productIdDraft}
          onProductIdChange={setProductIdDraft}
          ratingDraft={ratingDraft}
          onRatingChange={setRatingDraft}
          dateFromDraft={dateFromDraft}
          onDateFromChange={setDateFromDraft}
          dateToDraft={dateToDraft}
          onDateToChange={setDateToDraft}
          filterError={filterError}
          onSubmit={applyFilters}
          onReset={resetFilters}
        />
      </Container>

      <Container className="p-4 sm:p-6">
        {error && ratings.length > 0 && (
          <p role="alert" className="text-ui-fg-error mb-3 text-sm">
            {error}
          </p>
        )}
        <p className="text-ui-fg-subtle mb-2 text-xs sm:hidden">
          Desliza horizontalmente para ver todas las columnas.
        </p>

        <ProductRatingsTable
          ratings={ratings}
          loading={loading}
          error={error}
          emptyTitle={filtersActive ? "Sin resultados" : "Aún no hay calificaciones"}
          emptyDescription={
            filtersActive
              ? "No hay calificaciones para los filtros seleccionados."
              : "Cuando los clientes califiquen productos desde la tienda, aparecerán aquí."
          }
          canDelete={canDelete}
          deletingId={deletingId}
          onRetry={() => void reload()}
          onDelete={(ratingRow) => void deleteRating(ratingRow)}
        />

        {total > 0 && (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <Text size="small" className="text-ui-fg-subtle">
                {total} {total === 1 ? "calificación" : "calificaciones"} · Página {page} de{" "}
                {totalPages}
              </Text>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="product-ratings-page-size"
                  className="text-ui-fg-subtle text-xs font-medium"
                >
                  Por página
                </label>
                <select
                  id="product-ratings-page-size"
                  value={limit}
                  onChange={(event) => {
                    setLimit(normalizeProductRatingPageSize(Number(event.target.value)))
                    setPage(1)
                  }}
                  className="border-ui-border-base bg-ui-bg-base text-ui-fg-base focus-visible:ring-ui-border-interactive rounded-md border px-2 py-1.5 text-sm focus-visible:ring-2 focus-visible:outline-none"
                >
                  {PRODUCT_RATING_PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <nav
              aria-label="Paginación de calificaciones"
              className="flex flex-wrap items-center gap-1"
            >
              <Button
                type="button"
                size="small"
                variant="secondary"
                aria-label="Página anterior"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Anterior
              </Button>
              {paginationItems(page, totalPages).map((item, index) =>
                item === "ellipsis" ? (
                  <span key={`ellipsis-${index}`} aria-hidden className="text-ui-fg-subtle px-1">
                    …
                  </span>
                ) : (
                  <Button
                    key={item}
                    type="button"
                    size="small"
                    variant={item === page ? "primary" : "secondary"}
                    aria-label={`Página ${item}`}
                    aria-current={item === page ? "page" : undefined}
                    onClick={() => setPage(item)}
                  >
                    {item}
                  </Button>
                ),
              )}
              <Button
                type="button"
                size="small"
                variant="secondary"
                aria-label="Página siguiente"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Siguiente
              </Button>
            </nav>
          </div>
        )}
      </Container>
    </div>
  )
}
