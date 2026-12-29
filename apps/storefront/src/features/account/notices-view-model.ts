import type { CustomerNotice } from "@/lib/medusa/customer"

export type Feed = { notices: CustomerNotice[]; marketingEmail: boolean }
export type NoticeFilter = "all" | "unread"
type ReadTone = "neutral" | "info"

const NOTICE_TITLES = {
  restock: { es: "Volvió a estar disponible", en: "Back in stock" },
  placed: { es: "Pedido confirmado", en: "Order confirmed" },
  canceled: { es: "Pedido cancelado", en: "Order canceled" },
} as const

const NOTICE_ICONS = { restock: "↺", placed: "✓", canceled: "×" } as const

const NOTICE_ICON_CLASS = {
  restock: "bg-jovy-teal-soft text-jovy-teal-deep",
  placed: "bg-jovy-teal-soft text-jovy-teal-deep",
  canceled: "bg-jovy-danger-soft text-jovy-danger",
} as const

export function noticePresentation(notice: CustomerNotice, spanish: boolean) {
  const kind = notice.kind === "restock_available"
    ? "restock"
    : notice.kind === "order_placed"
      ? "placed"
      : "canceled"
  return {
    kind,
    isRestock: kind === "restock",
    icon: NOTICE_ICONS[kind],
    iconClass: NOTICE_ICON_CLASS[kind],
    title: spanish ? NOTICE_TITLES[kind].es : NOTICE_TITLES[kind].en,
    readLabel: notice.read_at ? (spanish ? "Leída" : "Read") : (spanish ? "Sin leer" : "Unread"),
    readTone: (notice.read_at ? "neutral" : "info") as ReadTone,
  }
}

export function deriveNoticesView(
  feed: Feed | null,
  filter: NoticeFilter,
  marketingDraft: boolean | null,
) {
  return {
    unread: feed?.notices.filter((notice) => !notice.read_at).length ?? 0,
    marketingValue: marketingDraft ?? feed?.marketingEmail ?? false,
    marketingDirty: Boolean(feed && marketingDraft !== null && marketingDraft !== feed.marketingEmail),
    visible: feed?.notices.filter((notice) => filter === "all" || !notice.read_at) ?? [],
  }
}
