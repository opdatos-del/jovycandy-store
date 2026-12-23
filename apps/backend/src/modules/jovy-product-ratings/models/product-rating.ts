import { model } from "@medusajs/framework/utils"

/**
 * Calificación de un cliente a un producto de Medusa. No hay FK cruzada entre
 * módulos: la existencia y visibilidad de producto y cliente se validan al
 * escribir. La única calificación activa por `(product_id, customer_id)` se
 * garantiza con un índice único parcial; una fila borrada no bloquea volver a
 * calificar.
 */
export const ProductRating = model
  .define("jovy_product_rating", {
    id: model.id({ prefix: "jpr" }).primaryKey(),
    product_id: model.text(),
    customer_id: model.text(),
    rating: model.number(),
  })
  .indexes([
    {
      name: "IDX_jovy_product_rating_product_customer_unique",
      on: ["product_id", "customer_id"],
      unique: true,
      where: "deleted_at is null",
    },
    {
      name: "IDX_jovy_product_rating_product",
      on: ["product_id"],
      where: "deleted_at is null",
    },
    {
      name: "IDX_jovy_product_rating_customer",
      on: ["customer_id"],
      where: null,
    },
  ])
  .checks([
    {
      name: "jovy_product_rating_rating_check",
      expression: `"rating" between 1 and 5`,
    },
  ])

export default ProductRating
