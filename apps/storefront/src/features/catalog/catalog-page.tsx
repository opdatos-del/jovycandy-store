"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"

import {
  catalogHref,
  catalogParams,
  defaultCatalogFilters,
  readCatalogFilters,
  type CatalogFilterState,
} from "@/lib/commerce/catalog-url"
import {
  catalogPresentationLabels,
  matchesPresentation,
} from "@/lib/commerce/product-presentations"
import { belongsToCategory } from "@/lib/commerce/category-membership"
import type { Dictionary, Locale } from "@/lib/i18n"

import { CatalogCard, type CatalogProduct } from "./product-card"

export type CatalogCategory = {
  key: string
  name: string
  description: string | null
  medusaCategoryId: string | null
}

type CatalogPageProps = {
  locale: Locale
  dictionary: Dictionary
  products: CatalogProduct[]
  allProducts: CatalogProduct[]
  categories: CatalogCategory[]
  totalProducts: number
  selectedCategoryKey?: string
  selectedCategoryName?: string | null
  selectedCategoryDescription?: string | null
}

const PAGE_SIZE = 12

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()

const unique = (values: Array<string | null | undefined>) =>
  [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
    a.localeCompare(b, "es"),
  )

function matchesFilters(
  product: CatalogProduct,
  filters: CatalogFilterState,
  skip?: "family" | "gramaje" | "certification" | "mode",
  categoryNamesByKey?: Map<string, string>,
) {
  if (filters.query) {
    const haystack = normalize(
      [
        product.title,
        product.family?.name,
        product.gramaje,
        ...(product.commerce?.categories.map((category) => category.name) ?? []),
        ...catalogPresentationLabels(product.commerce, product.gramaje),
        ...product.certifications,
        ...product.categoryKeys.map((key) => categoryNamesByKey?.get(key) ?? key),
      ]
        .filter(Boolean)
        .join(" "),
    )
    if (!haystack.includes(normalize(filters.query))) return false
  }
  if (skip !== "family" && filters.family && product.family?.name !== filters.family) return false
  if (
    skip !== "gramaje" &&
    filters.gramaje &&
    !matchesPresentation(product.commerce, filters.gramaje, product.gramaje)
  ) {
    return false
  }
  if (
    skip !== "certification" &&
    filters.certification &&
    !product.certifications.includes(filters.certification)
  ) {
    return false
  }
  if (skip !== "mode" && filters.mode !== "ALL" && product.commercialMode !== filters.mode) {
    return false
  }
  if (filters.onlyNew && !product.isNew) return false
  return true
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="m16.5 16.5 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function CatalogPage({
  locale,
  dictionary,
  products,
  allProducts,
  categories,
  totalProducts,
  selectedCategoryKey,
  selectedCategoryName,
  selectedCategoryDescription,
}: CatalogPageProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const filters = useMemo(() => readCatalogFilters(searchParams), [searchParams])
  const [searchDraft, setSearchDraft] = useState(filters.query)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [filtersVisible, setFiltersVisible] = useState(true)
  const filterDialogRef = useRef<HTMLDialogElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!searchTimer.current) setSearchDraft(filters.query)
  }, [filters.query])

  useEffect(() => {
    const restoreSearch = () => {
      if (searchTimer.current) clearTimeout(searchTimer.current)
      searchTimer.current = null
      setSearchDraft(readCatalogFilters(new URLSearchParams(window.location.search)).query)
    }
    window.addEventListener("popstate", restoreSearch)
    return () => {
      window.removeEventListener("popstate", restoreSearch)
      if (searchTimer.current) clearTimeout(searchTimer.current)
    }
  }, [])

  const heading = selectedCategoryName ?? dictionary.catalog.catalogHeadline
  const lead = selectedCategoryDescription ?? dictionary.catalog.catalogLead
  const categoryName = selectedCategoryName ?? null
  const categoryNamesByKey = useMemo(
    () => new Map(categories.map((category) => [category.key, category.name])),
    [categories],
  )

  // Los conteos se recalculan con los filtros activos (familia, gramaje,
  // certificación, búsqueda) para que el número no contradiga la lista.
  const categoryCounts = useMemo(
    () =>
      Object.fromEntries(
        categories.map((category) => [
          category.key,
          allProducts.filter(
            (product) =>
              belongsToCategory(product, category) &&
              matchesFilters(product, filters, undefined, categoryNamesByKey),
          ).length,
        ]),
      ) as Record<string, number>,
    [allProducts, categories, filters, categoryNamesByKey],
  )

  const filtered = useMemo(
    () =>
      products.filter((product) =>
        matchesFilters(product, filters, undefined, categoryNamesByKey),
      ),
    [products, filters, categoryNamesByKey],
  )

  const visibleProducts = useMemo(() => {
    const items = [...filtered]
    if (filters.sort === "name-asc") {
      items.sort((a, b) => a.title.localeCompare(b.title, locale))
    } else if (filters.sort === "name-desc") {
      items.sort((a, b) => b.title.localeCompare(a.title, locale))
    } else if (filters.sort === "newest") {
      items.sort(
        (a, b) =>
          Number(b.isNew) - Number(a.isNew) ||
          a.title.localeCompare(b.title, locale),
      )
    }
    return items
  }, [filtered, filters.sort, locale])

  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / PAGE_SIZE))
  const currentPage = Math.min(filters.page, pageCount)
  const pageStart = (currentPage - 1) * PAGE_SIZE
  const pagedProducts = visibleProducts.slice(pageStart, pageStart + PAGE_SIZE)

  const familyOptions = useMemo(
    () =>
      unique(products.map((product) => product.family?.name)).map((family) => ({
        value: family,
        label: family,
        count: products.filter(
          (product) =>
            matchesFilters(product, filters, "family", categoryNamesByKey) &&
            product.family?.name === family,
        ).length,
      })),
    [products, filters, categoryNamesByKey],
  )

  const gramajeOptions = useMemo(
    () =>
      unique(
        products.flatMap((product) =>
          catalogPresentationLabels(product.commerce, product.gramaje),
        ),
      ).map((gramaje) => ({
        value: gramaje,
        label: gramaje,
        count: products.filter(
          (product) =>
            matchesFilters(product, filters, "gramaje", categoryNamesByKey) &&
            matchesPresentation(product.commerce, gramaje, product.gramaje),
        ).length,
      })),
    [products, filters, categoryNamesByKey],
  )

  const certificationOptions = useMemo(
    () =>
      unique(products.flatMap((product) => product.certifications)).map((certification) => ({
        value: certification,
        label: certification,
        count: products.filter(
          (product) =>
            matchesFilters(product, filters, "certification", categoryNamesByKey) &&
            product.certifications.includes(certification),
        ).length,
      })),
    [products, filters, categoryNamesByKey],
  )

  const modeCounts = useMemo(
    () => ({
      SELLABLE: products.filter(
        (product) =>
          matchesFilters(product, filters, "mode", categoryNamesByKey) &&
          product.commercialMode === "SELLABLE",
      ).length,
      CATALOG_ONLY: products.filter(
        (product) =>
          matchesFilters(product, filters, "mode", categoryNamesByKey) &&
          product.commercialMode === "CATALOG_ONLY",
      ).length,
    }),
    [products, filters, categoryNamesByKey],
  )

  const activeFilters = [
    filters.query,
    filters.family,
    filters.gramaje,
    filters.certification,
    filters.mode === "ALL" ? "" : filters.mode,
    filters.onlyNew ? "new" : "",
  ].filter(Boolean)

  const hasActiveFilters = activeFilters.length > 0 || Boolean(selectedCategoryKey)

  const navigateFilters = (patch: Partial<CatalogFilterState>) => {
    const current = readCatalogFilters(new URLSearchParams(window.location.search))
    const href = catalogHref(locale, { ...current, ...patch })
    if (`${window.location.pathname}${window.location.search}` !== href) {
      window.history.pushState(null, "", href)
    }
  }

  const cancelSearch = () => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = null
  }

  const updateFilter = <Key extends keyof CatalogFilterState>(
    key: Key,
    value: CatalogFilterState[Key],
  ) => {
    cancelSearch()
    // Al retirar la búsqueda desde su chip, el borrador debe vaciarse también;
    // de lo contrario el siguiente cambio de faceta reinyecta el término
    // eliminado en la URL.
    if (key === "query") {
      setSearchDraft(String(value))
    }
    navigateFilters({
      query: key === "query" ? String(value) : searchDraft,
      [key]: value,
      page: 1,
    })
  }

  const updateSearch = (value: string) => {
    setSearchDraft(value)
    cancelSearch()
    searchTimer.current = setTimeout(() => {
      searchTimer.current = null
      navigateFilters({ query: value, page: 1 })
    }, 400)
  }

  const resetFilters = () => {
    cancelSearch()
    setSearchDraft("")
    const href = catalogHref(locale, defaultCatalogFilters)
    if (selectedCategoryKey) {
      router.push(href, { scroll: false })
    } else if (`${window.location.pathname}${window.location.search}` !== href) {
      window.history.pushState(null, "", href)
    }
  }

  const changePage = (nextPage: number) => {
    cancelSearch()
    navigateFilters({ query: searchDraft, page: nextPage })
    requestAnimationFrame(() => resultsRef.current?.focus())
  }

  const categoryHref = (category: string) =>
    catalogHref(locale, { ...filters, query: searchDraft, category, page: 1 })

  const productLabel =
    visibleProducts.length === 1
      ? locale === "es"
        ? "1 producto"
        : "1 product"
      : locale === "es"
        ? `${visibleProducts.length} productos`
        : `${visibleProducts.length} products`

  const showingLabel = dictionary.catalog.showingProducts
    .replace("{{from}}", String(visibleProducts.length ? pageStart + 1 : 0))
    .replace("{{to}}", String(Math.min(pageStart + PAGE_SIZE, visibleProducts.length)))
    .replace("{{total}}", String(visibleProducts.length))

  const renderField = (
    key: "family" | "gramaje" | "certification",
    label: string,
    options: Array<{ value: string; label: string; count: number }>,
  ) => (
    <label className="catalog-field">
      <span>{label}</span>
      <select
        value={filters[key]}
        onChange={(event) => updateFilter(key, event.target.value)}
      >
        <option value="">{dictionary.catalog.all}</option>
        {options
          .filter((option) => option.count > 0 || filters[key] === option.value)
          .map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.count === 0 && filters[key] !== option.value}
            >
              {option.label} ({option.count})
            </option>
          ))}
      </select>
    </label>
  )

  const renderFilters = () => (
    <div className="catalog-filter-fields catalog-filter-fields--compact">
      <p className="catalog-filter-fields__hint">{dictionary.catalog.filterHint}</p>
      <div className="catalog-category-filter">
        <p className="catalog-category-filter__label">{dictionary.catalog.category}</p>
        <ul className="catalog-category-list">
          <li>
            <Link
              href={categoryHref("")}
              aria-current={!selectedCategoryKey ? "page" : undefined}
              prefetch={false}
              onClick={cancelSearch}
            >
              <span>{dictionary.catalog.allCategories}</span>
              <span>{totalProducts}</span>
            </Link>
          </li>
          {categories
            .filter(
              (category) =>
                (categoryCounts[category.key] ?? 0) > 0 ||
                selectedCategoryKey === category.key,
            )
            .map((category) => (
              <li key={category.key}>
                <Link
                  href={categoryHref(category.key)}
                  aria-current={selectedCategoryKey === category.key ? "page" : undefined}
                  prefetch={false}
                  onClick={cancelSearch}
                >
                  <span>{category.name}</span>
                  <span>{categoryCounts[category.key] ?? 0}</span>
                </Link>
              </li>
            ))}
        </ul>
        <Link
          href={`/${locale}/colecciones`}
          className="mt-2 inline-flex text-[0.65rem] font-bold uppercase tracking-[0.08em] text-[#0d3b6e] underline underline-offset-4"
        >
          {dictionary.catalog.collections}
        </Link>
      </div>
      {renderField("family", dictionary.catalog.family, familyOptions)}
      {renderField("gramaje", dictionary.catalog.weight, gramajeOptions)}
      {renderField("certification", dictionary.catalog.certification, certificationOptions)}
      <label className="catalog-field">
        <span>{dictionary.catalog.commercialMode}</span>
        <select
          value={filters.mode}
          onChange={(event) => updateFilter("mode", event.target.value as CatalogFilterState["mode"])}
        >
          <option value="ALL">{dictionary.catalog.all}</option>
          {modeCounts.SELLABLE > 0 || filters.mode === "SELLABLE" ? (
            <option value="SELLABLE">{dictionary.catalog.modeSellable} ({modeCounts.SELLABLE})</option>
          ) : null}
          {modeCounts.CATALOG_ONLY > 0 || filters.mode === "CATALOG_ONLY" ? (
            <option value="CATALOG_ONLY">
              {dictionary.catalog.modeCatalogOnly} ({modeCounts.CATALOG_ONLY})
            </option>
          ) : null}
        </select>
      </label>
      <label className="catalog-check">
        <input
          type="checkbox"
          checked={filters.onlyNew}
          onChange={(event) => updateFilter("onlyNew", event.target.checked)}
        />
        <span>{dictionary.catalog.onlyNew}</span>
      </label>
    </div>
  )

  return (
    <main id="contenido" tabIndex={-1} className="catalog jovy-catalog pt-28 pb-16 sm:pt-32">
      <header className="catalog-heading">
        <nav aria-label="Breadcrumb" className="catalog-breadcrumb">
          <Link href={`/${locale}`}>{dictionary.nav.home}</Link>
          <span>/</span>
          <Link href={`/${locale}/catalogo`}>{dictionary.catalog.catalogBreadcrumb}</Link>
          {categoryName ? (
            <>
              <span>/</span>
              <span>{categoryName}</span>
            </>
          ) : null}
        </nav>
        <p className="catalog-eyebrow">{dictionary.catalog.catalogEyebrow}</p>
        <h1>{heading}</h1>
        <p>{lead}</p>
      </header>

      <section className="catalog-shop" aria-label={dictionary.catalog.catalogBreadcrumb}>
        <div className="catalog-toolbar">
          <button
            type="button"
            className="catalog-filter-toggle"
            aria-label={
              filtersVisible ? dictionary.catalog.hideFilters : dictionary.catalog.showFilters
            }
            aria-expanded={filtersVisible}
            aria-controls="catalog-filter-sidebar"
            onClick={() => setFiltersVisible((visible) => !visible)}
          >
            {filtersVisible ? dictionary.catalog.hideFilters : dictionary.catalog.showFilters}
          </button>
          <button
            type="button"
            className="catalog-filter-mobile"
            aria-label={`${dictionary.catalog.filtersButton}${activeFilters.length || selectedCategoryKey ? ` (${activeFilters.length + Number(Boolean(selectedCategoryKey))})` : ""}`}
            onClick={() => filterDialogRef.current?.showModal()}
          >
            {dictionary.catalog.filtersButton}
            {activeFilters.length || selectedCategoryKey ? ` (${activeFilters.length + Number(Boolean(selectedCategoryKey))})` : ""}
          </button>
          <p className="catalog-count" aria-live="polite">
            {productLabel}
          </p>
          <search className="catalog-search">
            <form
              className="catalog-search__form"
              action={`/${locale}/catalogo`}
              method="get"
              onSubmit={(event) => {
                event.preventDefault()
                cancelSearch()
                navigateFilters({ query: searchDraft, page: 1 })
              }}
            >
              {[...catalogParams({ ...filters, query: "", page: 1 })].map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <label className="sr-only" htmlFor="catalog-search-input">
                {dictionary.catalog.searchPlaceholder}
              </label>
              <SearchIcon />
              <input
                id="catalog-search-input"
                name="q"
                type="search"
                maxLength={120}
                enterKeyHint="search"
                autoCorrect="off"
                spellCheck={false}
                value={searchDraft}
                onChange={(event) => updateSearch(event.target.value)}
                placeholder={dictionary.catalog.searchPlaceholder}
              />
            </form>
          </search>
          <label className="catalog-sort">
            <span>{dictionary.catalog.sortBy}</span>
            <select
              value={filters.sort}
              onChange={(event) => updateFilter("sort", event.target.value as CatalogFilterState["sort"])}
            >
              <option value="featured">{dictionary.catalog.sortFeatured}</option>
              <option value="name-asc">{dictionary.catalog.sortNameAsc}</option>
              <option value="name-desc">{dictionary.catalog.sortNameDesc}</option>
              <option value="newest">{dictionary.catalog.sortNewest}</option>
            </select>
          </label>
        </div>

        {hasActiveFilters ? (
          <div className="catalog-active-filters">
            <span className="catalog-active-filters__label">{dictionary.catalog.activeFilters}</span>
            <ul>
              {selectedCategoryKey ? (
                <li>
                  <Link href={categoryHref("")} onClick={cancelSearch}>
                    {selectedCategoryName}<span aria-hidden="true">×</span>
                  </Link>
                </li>
              ) : null}
              {filters.query ? (
                <li>
                  <button
                    type="button"
                    aria-label={`${dictionary.catalog.clearFilters}: ${filters.query}`}
                    onClick={() => updateFilter("query", "")}
                  >
                    “{filters.query}”<span aria-hidden="true">×</span>
                  </button>
                </li>
              ) : null}
              {filters.family ? (
                <li>
                  <button type="button" onClick={() => updateFilter("family", "")}>
                    {filters.family}
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ) : null}
              {filters.gramaje ? (
                <li>
                  <button type="button" onClick={() => updateFilter("gramaje", "")}>
                    {filters.gramaje}
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ) : null}
              {filters.certification ? (
                <li>
                  <button type="button" onClick={() => updateFilter("certification", "")}>
                    {filters.certification}
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ) : null}
              {filters.mode !== "ALL" ? (
                <li>
                  <button type="button" onClick={() => updateFilter("mode", "ALL")}>
                    {filters.mode === "SELLABLE"
                      ? dictionary.catalog.modeSellable
                      : dictionary.catalog.modeCatalogOnly}
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ) : null}
              {filters.onlyNew ? (
                <li>
                  <button type="button" onClick={() => updateFilter("onlyNew", false)}>
                    {dictionary.catalog.onlyNew}
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ) : null}
            </ul>
            <button type="button" className="catalog-active-filters__reset" onClick={resetFilters}>
              {dictionary.catalog.clearFilters}
            </button>
          </div>
        ) : null}

        <div className={`catalog-layout ${filtersVisible ? "" : "catalog-layout--wide"}`}>
          <aside
            id="catalog-filter-sidebar"
            className="catalog-sidebar"
            aria-labelledby="catalog-filter-title"
            hidden={!filtersVisible}
          >
            <div className="catalog-sidebar__heading">
              <h2 id="catalog-filter-title">{dictionary.catalog.filters}</h2>
              {hasActiveFilters ? (
                <button type="button" onClick={resetFilters}>
                  {dictionary.catalog.clearFilters}
                </button>
              ) : null}
            </div>
            {renderFilters()}
          </aside>

          <div
            ref={resultsRef}
            className="catalog-results"
            tabIndex={-1}
            role="region"
            aria-label={dictionary.catalog.title}
          >
            <p className="sr-only" aria-live="polite">
              {showingLabel}
            </p>
            {pagedProducts.length ? (
              <>
                <div className="catalog-grid">
                  {pagedProducts.map((product, index) => (
                    <CatalogCard
                      key={product.id}
                      product={product}
                      locale={locale}
                      dictionary={dictionary}
                      fallbackFamily={categoryName}
                      priority={index < 5}
                    />
                  ))}
                </div>
                {pageCount > 1 ? (
                  <nav className="catalog-pagination" aria-label={dictionary.catalog.title}>
                    <button
                      type="button"
                      onClick={() => changePage(currentPage - 1)}
                      disabled={currentPage === 1}
                      aria-label={dictionary.catalog.previousPage}
                    >
                      ←
                    </button>
                    {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                      (pageNumber) => (
                        <button
                          key={pageNumber}
                          type="button"
                          onClick={() => changePage(pageNumber)}
                          aria-current={pageNumber === currentPage ? "page" : undefined}
                          aria-label={dictionary.catalog.pageNumber.replace(
                            "{{number}}",
                            String(pageNumber),
                          )}
                        >
                          {pageNumber}
                        </button>
                      ),
                    )}
                    <button
                      type="button"
                      onClick={() => changePage(currentPage + 1)}
                      disabled={currentPage === pageCount}
                      aria-label={dictionary.catalog.nextPage}
                    >
                      →
                    </button>
                  </nav>
                ) : null}
              </>
            ) : (
              <div className="catalog-empty">
                <h2>{dictionary.catalog.noResultsTitle}</h2>
                <p>{dictionary.catalog.noResults}</p>
                <Link
                  className="catalog-primary-button"
                  href={catalogHref(locale, defaultCatalogFilters)}
                  onClick={cancelSearch}
                >
                  {dictionary.catalog.clearAll}
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <dialog
        ref={filterDialogRef}
        className="catalog-filter-dialog"
        aria-labelledby="catalog-filter-dialog-title"
        closedby="any"
      >
        <form method="dialog" className="catalog-filter-dialog__heading">
          <h2 id="catalog-filter-dialog-title">{dictionary.catalog.filters}</h2>
          <button type="submit" aria-label={dictionary.catalog.closeFilters}>
            ×
          </button>
        </form>
        {renderFilters()}
        <div className="catalog-filter-dialog__actions">
          <button type="button" className="catalog-text-button" onClick={resetFilters}>
            {dictionary.catalog.clearFilters}
          </button>
          <form method="dialog">
            <button type="submit" className="catalog-primary-button">
              {dictionary.catalog.showResults} {visibleProducts.length}{" "}
              {locale === "es"
                ? visibleProducts.length === 1
                  ? "producto"
                  : "productos"
                : visibleProducts.length === 1
                  ? "product"
                  : "products"}
            </button>
          </form>
        </div>
      </dialog>
    </main>
  )
}
