import { adminRequest } from "@admin/shared/lib/admin-api"
import {
  productRatingListParams,
  type ProductRatingsResponse,
} from "./model"

export type ProductRatingsQuery = {
  productId?: string
  rating?: string
  q?: string
  dateFrom?: string
  dateTo?: string
  limit?: number
  offset?: number
}

export const productRatingsApi = {
  list(query: ProductRatingsQuery = {}) {
    return adminRequest<ProductRatingsResponse>(
      `/admin/jovy/product-ratings?${productRatingListParams(query)}`,
    )
  },

  remove(id: string) {
    return adminRequest<{ id: string; deleted: boolean }>(
      `/admin/jovy/product-ratings/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    )
  },
}
