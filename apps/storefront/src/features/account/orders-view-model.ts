import type { CustomerOrder } from "@/lib/medusa/customer"

export type OrdersPage = { orders: CustomerOrder[]; count: number; limit: number; offset: number }

export function ordersErrorMessage(reason: unknown, spanish: boolean): string {
  if (reason instanceof Error) return reason.message
  return spanish ? "No se pudieron cargar tus pedidos." : "We couldn't load your orders."
}

export function ordersPagination(page: OrdersPage | null) {
  return {
    pages: page ? Math.max(1, Math.ceil(page.count / page.limit)) : 1,
    current: page ? Math.floor(page.offset / page.limit) + 1 : 1,
  }
}
