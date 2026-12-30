import { Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { useJovyPermissions } from "@admin/shared/hooks/use-jovy-permissions"
import { errorMessage } from "@admin/shared/lib/admin-api"
import { productRatingsApi } from "../api"
import type { ProductRatingsResponse } from "../model"
import {
  RatingsEmpty,
  RatingsError,
  RatingsLoading,
  RatingsRecent,
  RatingsSummary,
} from "./product-ratings-widget-parts"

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

      {loading && !data && <RatingsLoading />}

      {error && !data && (
        <RatingsError error={error} onRetry={() => setReloadKey((value) => value + 1)} />
      )}

      {!loading && !error && Boolean(data && (!summary || summary.count === 0)) && <RatingsEmpty />}

      <RatingsSummary summary={summary} />
      <RatingsRecent data={data} recent={recent} />
    </Container>
  )
}
