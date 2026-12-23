import { Button, Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { useJovyPermissions } from "@admin/shared/hooks/use-jovy-permissions"
import { errorMessage } from "@admin/shared/lib/admin-api"
import { productRatingsApi } from "../api"
import {
  customerPrimaryLabel,
  customerSecondaryLabel,
  formatRatingAverage,
  formatRatingDateTime,
  type ProductRatingsResponse,
} from "../model"
import { ProductRatingDistributionBars } from "./product-ratings-distribution"
import { ProductRatingStars } from "./product-ratings-stars"

const WIDGET_QUERY_LIMIT = 10
const LATEST_VISIBLE = 5

/**
 * Widget de solo lectura dentro del detalle del producto. Reutiliza el listado
 * Admin filtrado por producto, que devuelve `product_summary` con el promedio,
 * el total y la distribución completa aunque la tabla muestre solo una página.
 */
export function ProductRatingsWidget({ productId }: { productId: string }) {
  const permissions = useJovyPermissions()
  if (permissions.loading) return null
  if (!permissions.can("jovy_ratings", "read")) return null
  return <ProductRatingsWidgetContent productId={productId} />
}

function ProductRatingsWidgetContent({ productId }: { productId: string }) {
  const [data, setData] = useState<ProductRatingsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    productRatingsApi
      .list({ productId, limit: WIDGET_QUERY_LIMIT, offset: 0 })
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch((reason) => {
        if (!cancelled) setError(errorMessage(reason, "No se pudieron cargar las calificaciones."))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [productId, reloadKey])

  const summary = data?.product_summary
  const recent = (data?.ratings ?? []).slice(0, LATEST_VISIBLE)
  const href = `/app/jovy/product-ratings?product_id=${encodeURIComponent(productId)}`

  return (
    <Container
      id="jovy-product-ratings"
      className="scroll-mt-24 p-4 sm:p-6"
      data-testid="product-ratings-widget"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Heading level="h2">Calificaciones del producto</Heading>
          <Text size="xsmall" className="text-ui-fg-subtle mt-0.5">
            Estrellas 1–5 de clientes. Solo lectura; la moderación se hace en Calificaciones.
          </Text>
        </div>
        <a
          href={href}
          className="text-ui-fg-interactive focus-visible:ring-ui-border-interactive rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none"
          data-testid="product-ratings-widget-link"
        >
          Ver todas
        </a>
      </div>

      {loading && !data && (
        <Text role="status" className="text-ui-fg-subtle mt-4 text-sm">
          Cargando calificaciones…
        </Text>
      )}

      {error && !data && (
        <div className="border-ui-border-base bg-ui-bg-subtle mt-4 flex flex-wrap items-center gap-2 rounded-md border p-3">
          <Text role="alert" size="small" className="text-ui-fg-error">
            {error}
          </Text>
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Reintentar
          </Button>
        </div>
      )}

      {!loading && !error && data && (!summary || summary.count === 0) && (
        <Text size="small" className="text-ui-fg-subtle mt-4">
          Este producto aún no tiene calificaciones.
        </Text>
      )}

      {summary && summary.count > 0 && (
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
      )}

      {recent.length > 0 && (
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
            {recent.map((rating) => {
              const name = customerPrimaryLabel(rating.customer)
              const secondary = customerSecondaryLabel(rating.customer)
              return (
                <li
                  key={rating.id}
                  className="flex flex-wrap items-start justify-between gap-2 py-2"
                >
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
            })}
          </ul>
        </div>
      )}
    </Container>
  )
}
