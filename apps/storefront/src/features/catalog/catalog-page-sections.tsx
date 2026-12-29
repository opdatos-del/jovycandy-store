"use client"

import Link from "next/link"
import type { ReactNode } from "react"

import { catalogHref, catalogParams, defaultCatalogFilters, type CatalogFilterState } from "@/lib/commerce/catalog-url"
import type { Dictionary, Locale } from "@/lib/i18n"

import type { CatalogCategory } from "./catalog-page-model"
import { CatalogCard, type CatalogProduct } from "./product-card"

type FilterUpdater = <Key extends keyof CatalogFilterState>(
  key: Key,
  value: CatalogFilterState[Key],
) => void

export type QuickFilterOption = {
  key: string
  label: string
  patch: Partial<CatalogFilterState>
}

type FacetOption = { value: string; label: string; count: number }

export type CatalogFilterFieldsProps = {
  dictionary: Dictionary
  locale: Locale
  filters: CatalogFilterState
  categories: CatalogCategory[]
  categoryCounts: Record<string, number>
  selectedCategoryKey?: string
  totalProducts: number
  familyOptions: FacetOption[]
  gramajeOptions: FacetOption[]
  certificationOptions: FacetOption[]
  modeCounts: { SELLABLE: number; CATALOG_ONLY: number }
  categoryHref: (category: string) => string
  onUpdateFilter: FilterUpdater
  onCancelSearch: () => void
  onCloseFilterDialog: () => void
}

function CatalogHeading({ text, emphasis }: { text: string; emphasis?: string | null }) {
  if (!emphasis || !text.includes(emphasis)) return text
  const [before, ...rest] = text.split(emphasis)
  return (
    <>
      {before}
      <em>{emphasis}</em>
      {rest.join(emphasis)}
    </>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="m16.5 16.5 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function CatalogHeroPhoto({
  dictionary,
  heroProduct,
  heroImage,
}: {
  dictionary: Dictionary
  heroProduct: CatalogProduct | null
  heroImage: string | null
}) {
  if (!heroProduct || !heroImage) return null
  return (
    <figure className="rec-photo">
      <div className="rec-photo__frame">
        <img
          src={heroImage}
          alt={heroProduct.title}
          width={640}
          height={640}
          fetchPriority="high"
        />
      </div>
      <figcaption>
        {dictionary.catalog.heroCaption.replace("{{title}}", heroProduct.title)}
      </figcaption>
    </figure>
  )
}

function CatalogQuickLinks({
  dictionary,
  quickOptions,
  filters,
  onApplyQuick,
}: {
  dictionary: Dictionary
  quickOptions: QuickFilterOption[]
  filters: CatalogFilterState
  onApplyQuick: (patch: Partial<CatalogFilterState>) => void
}) {
  if (!quickOptions.length) return null
  return (
    <div
      className="rec-quick"
      role="group"
      aria-label={dictionary.catalog.quickGroupLabel}
    >
      <span>{dictionary.catalog.quickTitle}</span>
      {quickOptions.map((item) => {
        const active = Object.entries(item.patch).every(
          ([key, value]) => filters[key as keyof CatalogFilterState] === value,
        )
        return (
          <button
            key={item.key}
            type="button"
            className={`rec-quick__button${active ? " is-active" : ""}`}
            aria-pressed={active}
            onClick={() => onApplyQuick(item.patch)}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}

export function CatalogHero({
  locale,
  dictionary,
  lead,
  selectedCategoryName,
  searchDraft,
  filters,
  quickOptions,
  heroProduct,
  heroImage,
  onUpdateSearch,
  onCancelSearch,
  onNavigateFilters,
  onApplyQuick,
}: {
  locale: Locale
  dictionary: Dictionary
  lead: string
  selectedCategoryName?: string | null
  searchDraft: string
  filters: CatalogFilterState
  quickOptions: QuickFilterOption[]
  heroProduct: CatalogProduct | null
  heroImage: string | null
  onUpdateSearch: (value: string) => void
  onCancelSearch: () => void
  onNavigateFilters: (patch: Partial<CatalogFilterState>) => void
  onApplyQuick: (patch: Partial<CatalogFilterState>) => void
}) {
  return (
    <section className="rec-hero" aria-labelledby="rec-hero-title">
      <div className="rec-hero__copy">
        <span className="rec-kicker">{dictionary.catalog.heroKicker}</span>
        <h1 id="rec-hero-title">
          {selectedCategoryName
            ? selectedCategoryName
            : (
              <CatalogHeading
                text={dictionary.catalog.catalogHeadline}
                emphasis={dictionary.catalog.catalogHeadlineEmphasis}
              />
            )}
        </h1>
        <p>{lead}</p>
        <search className="catalog-search rec-search">
          <form
            className="catalog-search__form rec-search__form"
            action={`/${locale}/catalogo`}
            method="get"
            onSubmit={(event) => {
              event.preventDefault()
              onCancelSearch()
              onNavigateFilters({ query: searchDraft, page: 1 })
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
              onChange={(event) => onUpdateSearch(event.target.value)}
              placeholder={dictionary.catalog.searchPlaceholder}
            />
            <button type="submit" className="rec-search__submit">
              {dictionary.catalog.searchButton}
            </button>
          </form>
        </search>
        <CatalogQuickLinks
          dictionary={dictionary}
          quickOptions={quickOptions}
          filters={filters}
          onApplyQuick={onApplyQuick}
        />
      </div>
      <CatalogHeroPhoto dictionary={dictionary} heroProduct={heroProduct} heroImage={heroImage} />
    </section>
  )
}

function CatalogSelectField({
  label,
  options,
  value,
  allLabel,
  onValueChange,
}: {
  label: string
  options: FacetOption[]
  value: string
  allLabel: string
  onValueChange: (value: string) => void
}) {
  return (
    <label className="catalog-field">
      <span>{label}</span>
      <select
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
      >
        <option value="">{allLabel}</option>
        {options
          .filter((option) => option.count > 0 || value === option.value)
          .map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.count === 0 && value !== option.value}
            >
              {option.label} ({option.count})
            </option>
          ))}
      </select>
    </label>
  )
}

export function CatalogFilterFields({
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
  onUpdateFilter,
  onCancelSearch,
  onCloseFilterDialog,
}: CatalogFilterFieldsProps) {
  const closeAndCancel = () => {
    onCancelSearch()
    onCloseFilterDialog()
  }
  return (
    <div className="catalog-filter-fields catalog-filter-fields--compact rec-filters">
      <div className="catalog-category-filter rec-filter-group">
        <p className="catalog-category-filter__label">{dictionary.catalog.category}</p>
        <ul className="catalog-category-list">
          <li>
            <Link
              href={categoryHref("")}
              aria-current={!selectedCategoryKey ? "page" : undefined}
              prefetch={false}
              scroll={false}
              onClick={closeAndCancel}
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
                  scroll={false}
                  onClick={closeAndCancel}
                >
                  <span>{category.name}</span>
                  <span>{categoryCounts[category.key] ?? 0}</span>
                </Link>
              </li>
            ))}
        </ul>
        <Link href={`/${locale}/colecciones`} className="catalog-more-link rec-more-link">
          {dictionary.catalog.collections}
        </Link>
      </div>
      <CatalogSelectField
        label={dictionary.catalog.family}
        options={familyOptions}
        value={filters.family}
        allLabel={dictionary.catalog.all}
        onValueChange={(value) => onUpdateFilter("family", value)}
      />
      <CatalogSelectField
        label={dictionary.catalog.weight}
        options={gramajeOptions}
        value={filters.gramaje}
        allLabel={dictionary.catalog.all}
        onValueChange={(value) => onUpdateFilter("gramaje", value)}
      />
      <CatalogSelectField
        label={dictionary.catalog.certification}
        options={certificationOptions}
        value={filters.certification}
        allLabel={dictionary.catalog.all}
        onValueChange={(value) => onUpdateFilter("certification", value)}
      />
      <label className="catalog-field">
        <span>{dictionary.catalog.commercialMode}</span>
        <select
          value={filters.mode}
          onChange={(event) => onUpdateFilter("mode", event.target.value as CatalogFilterState["mode"])}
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
          onChange={(event) => onUpdateFilter("onlyNew", event.target.checked)}
        />
        <span>{dictionary.catalog.onlyNew}</span>
      </label>
    </div>
  )
}

export function CatalogActiveFilters({
  dictionary,
  filters,
  selectedCategoryKey,
  selectedCategoryName,
  categoryHref,
  onUpdateFilter,
  onResetFilters,
  onCancelSearch,
}: {
  dictionary: Dictionary
  filters: CatalogFilterState
  selectedCategoryKey?: string
  selectedCategoryName?: string | null
  categoryHref: (category: string) => string
  onUpdateFilter: FilterUpdater
  onResetFilters: () => void
  onCancelSearch: () => void
}) {
  return (
    <div className="catalog-active-filters rec-chips">
      <span className="catalog-active-filters__label">
        {dictionary.catalog.activeFilters}
      </span>
      <ul>
        {selectedCategoryKey ? (
          <li>
            <Link href={categoryHref("")} onClick={onCancelSearch} scroll={false}>
              {selectedCategoryName}
              <span aria-hidden="true">×</span>
            </Link>
          </li>
        ) : null}
        {filters.query ? (
          <li>
            <button
              type="button"
              aria-label={`${dictionary.catalog.clearFilters}: ${filters.query}`}
              onClick={() => onUpdateFilter("query", "")}
            >
              “{filters.query}”
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ) : null}
        {filters.family ? (
          <li>
            <button type="button" onClick={() => onUpdateFilter("family", "")}>
              {filters.family}
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ) : null}
        {filters.gramaje ? (
          <li>
            <button type="button" onClick={() => onUpdateFilter("gramaje", "")}>
              {filters.gramaje}
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ) : null}
        {filters.certification ? (
          <li>
            <button type="button" onClick={() => onUpdateFilter("certification", "")}>
              {filters.certification}
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ) : null}
        {filters.mode !== "ALL" ? (
          <li>
            <button type="button" onClick={() => onUpdateFilter("mode", "ALL")}>
              {filters.mode === "SELLABLE"
                ? dictionary.catalog.modeSellable
                : dictionary.catalog.modeCatalogOnly}
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ) : null}
        {filters.onlyNew ? (
          <li>
            <button type="button" onClick={() => onUpdateFilter("onlyNew", false)}>
              {dictionary.catalog.onlyNew}
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ) : null}
      </ul>
      <button
        type="button"
        className="catalog-active-filters__reset"
        onClick={onResetFilters}
      >
        {dictionary.catalog.clearFilters}
      </button>
    </div>
  )
}

function CatalogPagination({
  dictionary,
  currentPage,
  pageCount,
  onChangePage,
}: {
  dictionary: Dictionary
  currentPage: number
  pageCount: number
  onChangePage: (page: number) => void
}) {
  return (
    <nav className="catalog-pagination rec-pagination" aria-label={dictionary.catalog.title}>
      <button
        type="button"
        onClick={() => onChangePage(currentPage - 1)}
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
            onClick={() => onChangePage(pageNumber)}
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
        onClick={() => onChangePage(currentPage + 1)}
        disabled={currentPage === pageCount}
        aria-label={dictionary.catalog.nextPage}
      >
        →
      </button>
    </nav>
  )
}

export function CatalogResults({
  dictionary,
  locale,
  categoryName,
  pagedProducts,
  pageCount,
  currentPage,
  resultsRef,
  onCardClickCapture,
  onChangePage,
  onCancelSearch,
}: {
  dictionary: Dictionary
  locale: Locale
  categoryName: string | null
  pagedProducts: CatalogProduct[]
  pageCount: number
  currentPage: number
  resultsRef: React.RefObject<HTMLDivElement | null>
  onCardClickCapture: (event: React.MouseEvent<HTMLDivElement>) => void
  onChangePage: (page: number) => void
  onCancelSearch: () => void
}) {
  return (
    <div
      ref={resultsRef}
      className="catalog-results rec-results"
      tabIndex={-1}
      role="region"
      aria-label={dictionary.catalog.title}
    >
      {pagedProducts.length ? (
        <>
          <div className="catalog-grid rec-grid" onClickCapture={onCardClickCapture}>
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
            <CatalogPagination
              dictionary={dictionary}
              currentPage={currentPage}
              pageCount={pageCount}
              onChangePage={onChangePage}
            />
          ) : null}
        </>
      ) : (
        <div className="catalog-empty rec-empty">
          <h2>{dictionary.catalog.noResultsTitle}</h2>
          <p>{dictionary.catalog.noResults}</p>
          <Link
            className="catalog-primary-button"
            href={catalogHref(locale, defaultCatalogFilters)}
            onClick={onCancelSearch}
            scroll={false}
          >
            {dictionary.catalog.clearAll}
          </Link>
        </div>
      )}
    </div>
  )
}

function countWord(locale: Locale, count: number) {
  if (locale === "es") return count === 1 ? "producto" : "productos"
  return count === 1 ? "product" : "products"
}

export function CatalogFilterDialog({
  dialogRef,
  dictionary,
  locale,
  filters,
  visibleCount,
  filtersPanel,
  onSortChange,
  onResetFilters,
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>
  dictionary: Dictionary
  locale: Locale
  filters: CatalogFilterState
  visibleCount: number
  filtersPanel: ReactNode
  onSortChange: (value: CatalogFilterState["sort"]) => void
  onResetFilters: () => void
}) {
  return (
    <dialog
      ref={dialogRef}
      className="catalog-filter-dialog rec-filter-dialog"
      aria-label={dictionary.catalog.filters}
      closedby="any"
    >
      <form method="dialog" className="catalog-filter-dialog__heading rec-dialog__head">
        <h2 id="catalog-filter-dialog-title">{dictionary.catalog.filtersButton}</h2>
        <button type="submit" aria-label={dictionary.catalog.closeFilters}>
          ×
        </button>
      </form>
      {filtersPanel}
      <div className="catalog-sort rec-sort rec-dialog-sort">
        <span aria-hidden="true">{dictionary.catalog.sortBy}</span>
        <select
          aria-label={dictionary.catalog.sortByResults}
          value={filters.sort}
          onChange={(event) => onSortChange(event.target.value as CatalogFilterState["sort"])}
        >
          <option value="featured">{dictionary.catalog.sortFeatured}</option>
          <option value="name-asc">{dictionary.catalog.sortNameAsc}</option>
          <option value="name-desc">{dictionary.catalog.sortNameDesc}</option>
          <option value="newest">{dictionary.catalog.sortNewest}</option>
        </select>
      </div>
      <div className="catalog-filter-dialog__actions rec-dialog__actions">
        <button type="button" className="catalog-text-button" onClick={onResetFilters}>
          {dictionary.catalog.clearFilters}
        </button>
        <form method="dialog">
          <button type="submit" className="catalog-primary-button">
            {dictionary.catalog.showResults} {visibleCount}{" "}
            {countWord(locale, visibleCount)}
          </button>
        </form>
      </div>
    </dialog>
  )
}

export function CatalogRecipeNotes({ dictionary }: { dictionary: Dictionary }) {
  return (
    <section className="rec-notes" aria-label={dictionary.catalog.recipeNotesEyebrow}>
      <div>
        <h3>{dictionary.catalog.recipeNoteMadeInTitle}</h3>
        <p>{dictionary.catalog.recipeNoteMadeInBody}</p>
      </div>
      <div>
        <h3>{dictionary.catalog.recipeNoteSizesTitle}</h3>
        <p>{dictionary.catalog.recipeNoteSizesBody}</p>
      </div>
      <div>
        <h3>{dictionary.catalog.recipeNoteCravingTitle}</h3>
        <p>{dictionary.catalog.recipeNoteCravingBody}</p>
      </div>
    </section>
  )
}
