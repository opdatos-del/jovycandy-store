export type CatalogFilterState = {
  category: string
  query: string
  family: string
  gramaje: string
  certification: string
  mode: "ALL" | "SELLABLE" | "CATALOG_ONLY"
  onlyNew: boolean
  sort: "featured" | "name-asc" | "name-desc" | "newest"
  page: number
}

export const defaultCatalogFilters: CatalogFilterState = {
  category: "",
  query: "",
  family: "",
  gramaje: "",
  certification: "",
  mode: "ALL",
  onlyNew: false,
  sort: "featured",
  page: 1,
}

function text(params: URLSearchParams, key: string, maxLength = 100): string {
  if (params.getAll(key).length !== 1) return ""
  const value = (params.get(key) ?? "").trim()
  return value.length <= maxLength && !/[\u0000-\u001f\u007f]/.test(value) ? value : ""
}

export function readCatalogFilters(params: URLSearchParams): CatalogFilterState {
  const mode = text(params, "modo")
  const sort = text(params, "orden")
  const page = text(params, "pagina", 5)
  return {
    category: text(params, "categoria"),
    query: text(params, "q", 120),
    family: text(params, "familia"),
    gramaje: text(params, "gramaje"),
    certification: text(params, "certificacion"),
    mode: mode === "SELLABLE" || mode === "CATALOG_ONLY" ? mode : "ALL",
    onlyNew: text(params, "nuevos") === "1",
    sort: sort === "name-asc" || sort === "name-desc" || sort === "newest" ? sort : "featured",
    page: /^[1-9]\d{0,4}$/.test(page) && Number(page) <= 9999 ? Number(page) : 1,
  }
}

export function catalogParams(filters: CatalogFilterState): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.category) params.set("categoria", filters.category)
  if (filters.query) params.set("q", filters.query)
  if (filters.family) params.set("familia", filters.family)
  if (filters.gramaje) params.set("gramaje", filters.gramaje)
  if (filters.certification) params.set("certificacion", filters.certification)
  if (filters.mode !== "ALL") params.set("modo", filters.mode)
  if (filters.onlyNew) params.set("nuevos", "1")
  if (filters.sort !== "featured") params.set("orden", filters.sort)
  if (filters.page !== 1) params.set("pagina", String(filters.page))
  return params
}

export function catalogHref(locale: string, filters: CatalogFilterState): string {
  const query = catalogParams(filters).toString()
  return `/${locale}/catalogo${query ? `?${query}` : ""}`
}
