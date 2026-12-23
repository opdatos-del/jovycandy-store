import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { ProductRatingsWidget } from "@admin/features/product-ratings/components/product-ratings-widget"

export const config = defineWidgetConfig({
  zone: "product.details.after",
  id: "jovy:product-ratings",
})

const ProductRatingsWidgetEntry = ({ data }: { data: { id: string } }) => (
  <ProductRatingsWidget productId={data.id} />
)

export default ProductRatingsWidgetEntry
