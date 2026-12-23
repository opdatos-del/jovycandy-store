import { useCallback, useEffect, useRef, useState } from "react"
import { errorMessage } from "@admin/shared/lib/admin-api"
import { productRatingsApi } from "../api"
import type { ProductRatingPageSize, ProductRatingsResponse } from "../model"

type QueryOptions = {
  productId: string
  rating: string
  q: string
  dateFrom: string
  dateTo: string
  limit: ProductRatingPageSize
  page: number
}

type ReloadOptions = { silent?: boolean }

/**
 * Estado del listado administrativo. Cada cambio de filtro o página cancela la
 * respuesta anterior para evitar que una petición lenta pise la consulta actual.
 */
export function useProductRatingsQuery({
  productId,
  rating,
  q,
  dateFrom,
  dateTo,
  limit,
  page,
}: QueryOptions) {
  const [data, setData] = useState<ProductRatingsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)
  const inFlightRef = useRef(false)
  const filterKey = [productId, rating, q, dateFrom, dateTo, limit].join("|")

  useEffect(() => {
    setData(null)
    setError(null)
  }, [filterKey])

  const reload = useCallback(
    async (options?: ReloadOptions) => {
      if (options?.silent && inFlightRef.current) return
      const requestId = ++requestIdRef.current
      inFlightRef.current = true
      if (options?.silent) setRefreshing(true)
      else setLoading(true)

      try {
        const result = await productRatingsApi.list({
          productId,
          rating,
          q,
          dateFrom,
          dateTo,
          limit,
          offset: (page - 1) * limit,
        })
        if (requestId !== requestIdRef.current) return
        setData(result)
        setError(null)
      } catch (reason) {
        if (requestId === requestIdRef.current) {
          setError(errorMessage(reason, "No se pudieron cargar las calificaciones."))
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false)
          setRefreshing(false)
          inFlightRef.current = false
        }
      }
    },
    [productId, rating, q, dateFrom, dateTo, limit, page],
  )

  useEffect(() => {
    void reload()
  }, [reload])

  return {
    data,
    ratings: data?.ratings ?? [],
    total: data?.count ?? 0,
    summary: data?.summary ?? null,
    loading,
    refreshing,
    error,
    reload,
  }
}
