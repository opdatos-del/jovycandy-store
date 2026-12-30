import { windowState, type Banner, type Slot, type SlotFilter, type StatusFilter } from "../types"

export type BannerStats = {
  total: number
  published: number
  active: number
  scheduled: number
}

export function filterBanners(
  items: Banner[],
  slotFilter: SlotFilter,
  statusFilter: StatusFilter,
  term: string,
): Banner[] {
  return items.filter((banner) => {
    if (slotFilter !== "all" && banner.slot !== slotFilter) return false
    if (statusFilter !== "all" && banner.status !== statusFilter) return false
    if (!term) return true
    const haystack = [
      banner.translations.es.title,
      banner.translations.en.title,
      banner.translations.es.alt,
      banner.translations.en.alt,
      banner.cta_url ?? "",
      banner.id,
    ]
      .join(" ")
      .toLowerCase()
    return haystack.includes(term)
  })
}

export function bannerStats(items: Banner[], now = Date.now()): BannerStats {
  return {
    total: items.length,
    published: items.filter((banner) => banner.status === "published").length,
    active: items.filter((banner) => windowState(banner, now) === "active").length,
    scheduled: items.filter((banner) => windowState(banner, now) === "scheduled").length,
  }
}

// Un slot fijado por el anfitrión (selector oculto) no cuenta como filtro
// activo: si no, «Limpiar filtros» aparecería desde el primer render.
export function pinnedSlotFilter(
  showSlotFilter: boolean,
  defaultSlotFilter?: SlotFilter,
): SlotFilter {
  return showSlotFilter ? "all" : (defaultSlotFilter ?? "all")
}

export function bannerFiltersActive(
  showSlotFilter: boolean,
  slotFilter: SlotFilter,
  statusFilter: StatusFilter,
  term: string,
) {
  return (showSlotFilter && slotFilter !== "all") || statusFilter !== "all" || term.length > 0
}

export function bannerFormSlot(slotFilter: SlotFilter, initialSlot: Slot): Slot {
  return slotFilter !== "all" ? slotFilter : initialSlot
}
