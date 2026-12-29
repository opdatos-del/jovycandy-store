import type { CustomerList, CustomerNotice, CustomerOrder } from "@/lib/medusa/customer"

export type OrdersPage = { orders: CustomerOrder[]; count: number }

const ACCOUNT_HASH_ALIAS: Record<string, string> = {
  pedidos: "/pedidos",
  listas: "/listas",
  direcciones: "/direcciones",
  perfil: "/perfil",
  notificaciones: "/notificaciones",
}

export function accountAliasTarget(locale: string, hash: string) {
  const alias = ACCOUNT_HASH_ALIAS[hash.replace("#", "")]
  return alias ? `/${locale}/cuenta${alias}` : null
}

export function dashboardDerived(
  orders: OrdersPage | null,
  lists: CustomerList[] | null,
  notices: CustomerNotice[] | null,
) {
  const unread = notices?.filter((notice) => !notice.read_at).length ?? 0
  return {
    loading: !orders || !lists,
    ordersCount: orders?.count ?? 0,
    unread,
    customLists: lists?.filter((list) => list.name).length ?? 0,
    favorites: lists?.find((list) => list.id === "favorites") ?? null,
    lastOrder: orders?.orders[0] ?? null,
  }
}
