import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CatalogPage, type CatalogCategory } from "@/features/catalog/catalog-page"
import { CatalogError } from "@/features/catalog/catalog-error"
import type { CatalogProduct, ViewableProduct } from "@/features/catalog/product-card"
import { getHomeContentFresh } from "@/lib/cms/client"
import { belongsToCategory } from "@/lib/commerce/category-membership"
import { catalogHref, defaultCatalogFilters } from "@/lib/commerce/catalog-url"
import { getDictionary, isLocale } from "@/lib/i18n"
import { getProductRatingSummaries } from "@/lib/medusa/ratings"
import {
  getMexicoRegion,
  listCommerceCategories,
  listCommerceProducts,
} from "@/lib/medusa/store"

import "@/styles/catalog/catalog.css"
import "@/styles/catalog/recetario.css"

type CataloguePageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params, searchParams }: CataloguePageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const query = await searchParams
  const category = typeof query.categoria === "string" ? query.categoria : ""
  const canonical = { ...defaultCatalogFilters, category }
  const filtered = Object.entries(query).some(
    ([key, value]) => value !== undefined && (key !== "categoria" || !category),
  )
  return {
    title: locale === "es" ? "Catálogo | Jovy Candy" : "Catalog | Jovy Candy",
    alternates: {
      canonical: catalogHref(locale, canonical),
      languages: {
        es: catalogHref("es", canonical),
        en: catalogHref("en", canonical),
      },
    },
    robots: filtered ? { index: false, follow: true } : undefined,
  }
}

export default async function CataloguePage({ params, searchParams }: CataloguePageProps) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const { categoria } = await searchParams
  const dictionary = getDictionary(locale)
  const [content, region] = await Promise.all([
    getHomeContentFresh(locale, false),
    getMexicoRegion().catch(() => null),
  ])
  if (!content.productsAvailable) return <CatalogError />

  const commerceProductsPromise = region
    ? listCommerceProducts(region.id).catch(() => [])
    : Promise.resolve([])
  const [commerceProducts, nativeCategories, ratingSummaries] = await Promise.all([
    commerceProductsPromise,
    listCommerceCategories().catch(() => []),
    commerceProductsPromise.then((products) =>
      getProductRatingSummaries(products.map((product) => product.id)),
    ),
  ])
  const commerceByHandle = new Map(commerceProducts.map((product) => [product.handle, product]))

  const collection: ViewableProduct[] = [
    ...content.products.filter(
      (product): product is ViewableProduct => Boolean(product.handle),
    ),
  ]
  const catalogProducts: CatalogProduct[] = collection.map((product) => {
    const commerce = commerceByHandle.get(product.handle) ?? null
    return {
      ...product,
      commerce,
      rating: commerce ? ratingSummaries.get(commerce.id) ?? null : null,
    }
  })

  const presentedCategories = content.categories
    .filter((category) => category.active)
    .map<CatalogCategory>((category) => ({
      key: category.key,
      name: category.name,
      description: category.description,
      medusaCategoryId: category.medusaCategoryId ?? null,
    }))

  const mappedCategoryIds = new Set(
    presentedCategories
      .map((category) => category.medusaCategoryId)
      .filter((id): id is string => Boolean(id)),
  )
  const additionalCategories: CatalogCategory[] = nativeCategories
    .filter((category) => !mappedCategoryIds.has(category.id))
    .map((category) => ({
      key: `medusa:${category.handle}`,
      name: category.name,
      description: null,
      medusaCategoryId: category.id,
    }))

  const categories = [...presentedCategories, ...additionalCategories]
  const selected = categories.find((category) => category.key === categoria)
  if (categoria && !selected) notFound()

  const products = selected
    ? catalogProducts.filter((product) => belongsToCategory(product, selected))
    : catalogProducts

  return (
    <CatalogPage
      locale={locale}
      dictionary={dictionary}
      products={products}
      allProducts={catalogProducts}
      categories={categories}
      totalProducts={collection.length}
      selectedCategoryKey={selected?.key}
      selectedCategoryName={selected?.name}
      selectedCategoryDescription={selected?.description}
    />
  )
}

export const instant = false
