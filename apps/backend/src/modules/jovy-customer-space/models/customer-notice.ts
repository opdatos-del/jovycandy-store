import { model } from "@medusajs/framework/utils"

export const CustomerNotice = model.define("jovy_customer_notice", {
  id: model.id({ prefix: "jcn" }).primaryKey(),
  customer_id: model.text(),
  order_id: model.text().nullable(),
  variant_id: model.text().nullable(),
  product_title: model.text().nullable(),
  variant_title: model.text().nullable(),
  product_handle: model.text().nullable(),
  event_key: model.text(),
  kind: model.enum(["order_placed", "order_canceled", "restock_available"]),
  read_at: model.dateTime().nullable(),
}).indexes([
  { on: ["customer_id", "created_at"] },
  { on: ["event_key"], unique: true },
])
