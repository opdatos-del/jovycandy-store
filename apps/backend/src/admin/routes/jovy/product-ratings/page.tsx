import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Star } from "@medusajs/icons"
import { ProductRatingsPage } from "@admin/features/product-ratings/components/product-ratings-page"

export const config = defineRouteConfig({
  label: "Calificaciones",
  icon: Star,
  rank: 3,
  permissions: "jovy_ratings:read",
})

export default ProductRatingsPage
