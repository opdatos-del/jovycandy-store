"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"

import {
  catalogHref,
  defaultCatalogFilters,
  readCatalogFilters,
  type CatalogFilterState,
} from "@/lib/commerce/catalog-url"
import {
  catalogPresentationLabels,
  matchesPresentation,
} from "@/lib/commerce/product-presentations"
import { parseWeightGrams } from "@/lib/commerce/weight"
import type { Dictionary, Locale } from "@/lib/i18n"

import type { CatalogProduct } from "./product-card"
import {
  categoryCountsFor,
  catalogScrollKey,
  filtersButtonLabel as formatFiltersButtonLabel,
  heroImageFor,
  matchesFilters,
  PAGE_SIZE,
  productCountLabel,
  readCatalogScroll,
  showingProductsLabel,
  unique,
  writeCatalogScroll,
  type CatalogCategory,
} from "./catalog-page-model"
import {
  CatalogActiveFilters,
  CatalogFilterDialog,
  CatalogFilterFields,
  CatalogHero,
  CatalogRecipeNotes,
  CatalogResults,
  type CatalogFilterFieldsProps,
  type QuickFilterOption,
} from "./catalog-page-sections"

export type { CatalogCategory }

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
  const filterDialogRef = useRef<HTMLDialogElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const scrollKeyRef = useRef("")
  const leavingCatalogRef = useRef(false)
  const filterSearch = searchParams.toString()

  useEffect(() => {
    const initialKey = catalogScrollKey(filterSearch)
    scrollKeyRef.current = initialKey
    const previousRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = "manual"

    const savedTop = readCatalogScroll(initialKey)
    if (savedTop !== null) {
      const root = document.documentElement
      const previousBehavior = root.style.scrollBehavior
      root.style.scrollBehavior = "auto"
      window.scrollTo(0, savedTop)
      root.style.scrollBehavior = previousBehavior
    }

    let frame = 0
    const onScroll = () => {
      if (frame || leavingCatalogRef.current) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        if (scrollKeyRef.current && !leavingCatalogRef.current) {
          writeCatalogScroll(scrollKeyRef.current, Math.round(window.scrollY))
        }
      })
    }
    window.addEventListener("scroll", onScroll, { passive: true })

    return () => {
      window.removeEventListener("scroll", onScroll)
      if (frame) window.cancelAnimationFrame(frame)
      window.history.scrollRestoration = previousRestoration
    }
    // Solo al montar: en cambios de filtro se conserva la posición actual.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const nextKey = catalogScrollKey(filterSearch)
    if (scrollKeyRef.current && scrollKeyRef.current !== nextKey) {
      scrollKeyRef.current = nextKey
      writeCatalogScroll(nextKey, Math.round(window.scrollY))
    } else {
      scrollKeyRef.current = nextKey
    }
  }, [filterSearch])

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

  const lead = selectedCategoryDescription ?? dictionary.catalog.catalogLead
  const categoryName = selectedCategoryName ?? null
  const categoryNamesByKey = useMemo(
    () => new Map(categories.map((category) => [category.key, category.name])),
    [categories],
  )

  // Los conteos se recalculan con los filtros activos (familia, gramaje,
  // certificación, búsqueda) para que el número no contradiga la lista.
  const categoryCounts = useMemo(
    () => categoryCountsFor(categories, allProducts, filters, categoryNamesByKey),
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

  const quickOptions = useMemo<QuickFilterOption[]>(() => {
    const pool = familyOptions.filter((option) => option.count > 0)
    const list: QuickFilterOption[] = []
    const gummies =
      pool.find((option) => /gomit/i.test(option.value)) ?? pool[0]
    if (gummies) {
      list.push({
        key: "gomitas",
        label: dictionary.catalog.quickGummies,
        patch: { family: gummies.value, query: "" },
      })
    }
    const chamoy = pool.find(
      (option) =>
        /chamoy|chile|almid/i.test(option.value) &&
        option.value !== gummies?.value,
    )
    if (chamoy) {
      list.push({
        key: "chamoy",
        label: dictionary.catalog.quickChamoy,
        patch: { family: chamoy.value, query: "" },
      })
    }
    if (products.some((product) => product.isNew)) {
      list.push({
        key: "new",
        label: dictionary.catalog.quickNew,
        patch: { onlyNew: true, query: "" },
      })
    }
    const heaviest = [...gramajeOptions]
      .filter(
        (option) => option.count > 0 && parseWeightGrams(option.value) !== null,
      )
      .sort(
        (left, right) =>
          (parseWeightGrams(right.value) ?? 0) -
          (parseWeightGrams(left.value) ?? 0),
      )[0]
    if (heaviest) {
      list.push({
        key: "share",
        label: dictionary.catalog.quickShare,
        patch: { gramaje: heaviest.value, query: "" },
      })
    }
    return list
  }, [dictionary.catalog, familyOptions, gramajeOptions, products])

  const heroProduct = useMemo(
    () =>
      products.find((product) =>
        Boolean(product.commerce?.thumbnail ?? product.thumbnail),
      ) ?? null,
    [products],
  )
  const heroImage = heroImageFor(heroProduct)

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

  const rememberScrollBeforeLeaving = () => {
    if (scrollKeyRef.current) {
      writeCatalogScroll(scrollKeyRef.current, Math.round(window.scrollY))
    }
    leavingCatalogRef.current = true
  }

  const categoryHref = (category: string) =>
    catalogHref(locale, { ...filters, query: searchDraft, category, page: 1 })

  const closeFilterDialog = () => filterDialogRef.current?.close()

  const applyQuick = (patch: Partial<CatalogFilterState>) => {
    cancelSearch()
    setSearchDraft("")
    const next: CatalogFilterState = {
      ...defaultCatalogFilters,
      ...patch,
      page: 1,
    }
    const href = catalogHref(locale, next)
    if (selectedCategoryKey) {
      router.push(href, { scroll: false })
    } else if (`${window.location.pathname}${window.location.search}` !== href) {
      window.history.pushState(null, "", href)
    }
  }

  const captureProductClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    const target = event.target as Element | null
    if (target?.closest('a[href*="/productos/"]')) {
      rememberScrollBeforeLeaving()
    }
  }

  const activeCount = activeFilters.length + Number(Boolean(selectedCategoryKey))
  const filtersButton = formatFiltersButtonLabel(dictionary.catalog.filtersButton, activeCount)
  const productLabel = productCountLabel(locale, visibleProducts.length)
  const showingLabel = showingProductsLabel(
    dictionary.catalog.showingProducts,
    pageStart,
    visibleProducts.length,
  )

  const filterFieldsProps: CatalogFilterFieldsProps = {
    dictionary,
    locale,
    filters,
    categories,
    categoryCounts,
    selectedCategoryKey,
    totalProducts,
    familyOptions,
    gramajeOptions,
    certificationOptions,
    modeCounts,
    categoryHref,
    onUpdateFilter: updateFilter,
    onCancelSearch: cancelSearch,
    onCloseFilterDialog: closeFilterDialog,
  }

  return (
    <main id="contenido" tabIndex={-1} className="catalog jovy-catalog recetario pt-28 pb-16 sm:pt-32">
      <div className="rec-shell">
        <CatalogHero
          locale={locale}
          dictionary={dictionary}
          lead={lead}
          selectedCategoryName={selectedCategoryName}
          searchDraft={searchDraft}
          filters={filters}
          quickOptions={quickOptions}
          heroProduct={heroProduct}
          heroImage={heroImage}
          onUpdateSearch={updateSearch}
          onCancelSearch={cancelSearch}
          onNavigateFilters={navigateFilters}
          onApplyQuick={applyQuick}
        />

        <section className="rec-cat" aria-labelledby="rec-cat-title">
          <div className="rec-cat__head">
            <div>
              <span>{dictionary.catalog.recipeIndexEyebrow}</span>
              <h2 id="rec-cat-title">
                {selectedCategoryName ?? dictionary.catalog.recipeIndexTitle}
              </h2>
            </div>
          </div>

          <div className="rec-layout">
            <div className="rec-toolbar">
              <button
                type="button"
                className="catalog-filter-mobile rec-filters-toggle"
                aria-label={filtersButton}
                onClick={() => filterDialogRef.current?.showModal()}
              >
                {filtersButton}
              </button>
              <p className="sr-only catalog-count" aria-live="polite">
                {productLabel}
              </p>
              <p className="sr-only" aria-live="polite">
                {showingLabel}
              </p>
              {hasActiveFilters ? (
                <CatalogActiveFilters
                  dictionary={dictionary}
                  filters={filters}
                  selectedCategoryKey={selectedCategoryKey}
                  selectedCategoryName={selectedCategoryName}
                  categoryHref={categoryHref}
                  onUpdateFilter={updateFilter}
                  onResetFilters={resetFilters}
                  onCancelSearch={cancelSearch}
                />
              ) : null}
            </div>

            <aside
              id="catalog-filter-sidebar"
              className="catalog-sidebar rec-side"
              aria-label={dictionary.catalog.filters}
            >
              <div className="catalog-sidebar__heading rec-side__head">
                <h2 id="catalog-filter-title">{dictionary.catalog.filtersButton}</h2>
              </div>
              <CatalogFilterFields {...filterFieldsProps} />
              <label className="catalog-sort rec-sort">
                <span>{dictionary.catalog.sortBy}</span>
                <select
                  value={filters.sort}
                  onChange={(event) =>
                    updateFilter("sort", event.target.value as CatalogFilterState["sort"])
                  }
                >
                  <option value="featured">{dictionary.catalog.sortFeatured}</option>
                  <option value="name-asc">{dictionary.catalog.sortNameAsc}</option>
                  <option value="name-desc">{dictionary.catalog.sortNameDesc}</option>
                  <option value="newest">{dictionary.catalog.sortNewest}</option>
                </select>
              </label>
              <button
                type="button"
                className="catalog-text-button rec-clear"
                onClick={resetFilters}
              >
                {dictionary.catalog.clearFilters}
              </button>
            </aside>

            <CatalogResults
              dictionary={dictionary}
              locale={locale}
              categoryName={categoryName}
              pagedProducts={pagedProducts}
              pageCount={pageCount}
              currentPage={currentPage}
              resultsRef={resultsRef}
              onCardClickCapture={captureProductClick}
              onChangePage={changePage}
              onCancelSearch={cancelSearch}
            />
          </div>
        </section>

        <CatalogRecipeNotes dictionary={dictionary} />
      </div>

      <CatalogFilterDialog
        dialogRef={filterDialogRef}
        dictionary={dictionary}
        locale={locale}
        filters={filters}
        visibleCount={visibleProducts.length}
        filtersPanel={<CatalogFilterFields {...filterFieldsProps} />}
        onSortChange={(value) => updateFilter("sort", value)}
        onResetFilters={resetFilters}
      />
    </main>
  )
}
