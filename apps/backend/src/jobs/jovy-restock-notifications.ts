import type { MedusaContainer } from "@medusajs/framework/types"
import { reconcileRestockSubscriptions } from "@jovy/lib/jovy/restock-notifications"

export default async function restockNotifications(container: MedusaContainer) {
  await reconcileRestockSubscriptions(container, 200)
}

export const config = {
  name: "jovy-restock-notifications",
  schedule: "*/5 * * * *",
}
