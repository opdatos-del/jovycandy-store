import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CatalogPage } from "@/features/catalog/catalog-page"
import type { CatalogProduct, ViewableProduct } from "@/features/catalog/product-card"
import { getHomeContentFresh } from "@/lib/cms/client"
import { getDictionary, isLocale } from "@/lib/i18n"
import { getProductRatingSummaries } from "@/lib/medusa/ratings"
import {
  getMexicoRegion,
  listCommerceCollections,
  listCommerceProducts,
} from "@/lib/medusa/store"

import "@/styles/catalog/catalog.css"

type CollectionPageProps = {
  params: Promise<{ locale: string; handle: string }>
}

export async function generateMetadata({
  params,
}: CollectionPageProps): Promise<Metadata> {
  const { locale, handle } = await params
  if (!isLocale(locale)) return { title: "Jovy Candy" }
  const collections = await listCommerceCollections().catch(() => [])
  const collection = collections.find((item) => item.handle === handle)
  if (!collection) return { title: "Jovy Candy" }
  return {
    title: `${collection.title} | Jovy Candy`,
    alternates: { canonical: `/${locale}/colecciones/${handle}` },
  }
}

export default async function CollectionPage({ params }: CollectionPageProps) {
  const { locale, handle } = await params
  if (!isLocale(locale)) notFound()
  const dictionary = getDictionary(locale)
  const content = await getHomeContentFresh(locale, false)

  const region = await getMexicoRegion().catch(() => null)
  const [commerceProducts, collections] = await Promise.all([
    region ? listCommerceProducts(region.id).catch(() => []) : Promise.resolve([]),
    listCommerceCollections().catch(() => []),
  ])
  const collection = collections.find((item) => item.handle === handle)
  if (!collection) notFound()

  const commerceByHandle = new Map(
    commerceProducts
      .filter((product) => product.collection?.handle === handle)
      .map((product) => [product.handle, product]),
  )
  const viewable: ViewableProduct[] = content.products.filter(
    (product): product is ViewableProduct =>
      typeof product.handle === "string" && commerceByHandle.has(product.handle),
  )
  const ratingSummaries = await getProductRatingSummaries(
    [...commerceByHandle.values()].map((product) => product.id),
  )
  const products: CatalogProduct[] = viewable.map((product) => {
    const commerce = commerceByHandle.get(product.handle) ?? null
    return {
      ...product,
      commerce,
      rating: commerce ? ratingSummaries.get(commerce.id) ?? null : null,
    }
  })

  return (
    <CatalogPage
      locale={locale}
      dictionary={dictionary}
      products={products}
      allProducts={products}
      categories={[]}
      totalProducts={products.length}
      selectedCategoryName={collection.title}
      selectedCategoryDescription={dictionary.catalog.collectionsLead}
    />
  )
}

export const instant = false
