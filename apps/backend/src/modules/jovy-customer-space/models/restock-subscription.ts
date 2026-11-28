import { model } from "@medusajs/framework/utils"

/**
 * Suscripción voluntaria a la reposición de una presentación.
 * No representa stock ni una reserva: solo autoriza un aviso interno.
 */
export const RestockSubscription = model.define("jovy_restock_subscription", {
  id: model.id({ prefix: "jrs" }).primaryKey(),
  customer_id: model.text(),
  variant_id: model.text(),
  sales_channel_id: model.text().nullable(),
  status: model.enum(["pending", "notified", "canceled"]).default("pending"),
  notified_at: model.dateTime().nullable(),
  episode_key: model.text().nullable(),
}).indexes([
  { on: ["customer_id", "created_at"] },
  { on: ["status", "variant_id"] },
])
