import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"

import { CatalogError } from "@/features/catalog/catalog-error"
import { ProductDetail } from "@/features/catalog/product-detail"
import {
  catalogProductWith,
  ownRatingPromise,
  productCategoryName,
  relatedProductsFor,
  viewableProductsOf,
} from "@/features/catalog/product-page-model"
import type { CatalogProduct } from "@/features/catalog/product-card"
import { getHomeContentFresh } from "@/lib/cms/client"
import { getCustomerToken } from "@/lib/medusa/customer-session"
import { getProductRatingSummaries } from "@/lib/medusa/ratings"
import {
  getCommerceProduct,
  getMexicoRegion,
} from "@/lib/medusa/store"
import { getDictionary, isLocale, type Locale } from "@/lib/i18n"

import "@/styles/catalog/catalog.css"
import "@/styles/catalog/recetario.css"

type ProductPageProps = {
  params: Promise<{ locale: string; handle: string }>
}

/**
 * La visibilidad se consulta sin caché tanto para la ficha como para metadata:
 * una revocación no debe quedar expuesta hasta el vencimiento del TTL.
 * `cache()` de React solo deduplica la lectura dentro de la misma solicitud
 * (metadata y página comparten resultado), sin persistirla entre peticiones.
 */
const contentForHandle = cache(async (locale: Locale) => {
  return getHomeContentFresh(locale, false)
})

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { locale, handle } = await params
  if (!isLocale(locale)) return { title: "Jovy Candy" }
  const content = await contentForHandle(locale)
  if (!content.productsAvailable) return { title: "Jovy Candy" }
  const product = content.products.find((item) => item.handle === handle)
  if (!product) notFound()
  const details = [product.family?.name, product.gramaje].filter(Boolean).join(" · ")
  return {
    title: `${product.title} | Jovy Candy`,
    description: details ? `${product.title} · ${details}` : product.title,
    alternates: { canonical: `/${locale}/productos/${handle}` },
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { locale, handle } = await params
  if (!isLocale(locale)) notFound()
  const dictionary = getDictionary(locale)
  const [content, region] = await Promise.all([
    contentForHandle(locale),
    getMexicoRegion().catch(() => null),
  ])
  if (!content.productsAvailable) return <CatalogError />
  const viewableProducts = viewableProductsOf(content.products)
  const product = viewableProducts.find((item) => item.handle === handle)
  if (!product) notFound()

  const relatedProducts = relatedProductsFor(viewableProducts, product)

  // Solo se consultan el producto pedido y los relacionados visibles, en vez
  // del listado comercial completo del catálogo en cada render de la ficha.
  const requestedHandles = [product.handle, ...relatedProducts.map((item) => item.handle)]
  const commerceResults = region
    ? await Promise.all(
        requestedHandles.map((itemHandle) =>
          getCommerceProduct(itemHandle, region.id).catch(() => null),
        ),
      )
    : requestedHandles.map(() => null)
  const commerceByHandle = new Map(
    commerceResults.map((item, index) => [requestedHandles[index], item]),
  )
  const commerce = commerceByHandle.get(product.handle) ?? null
  const token = await getCustomerToken()
  const ratingProductIds = commerceResults.flatMap((item) => (item ? [item.id] : []))
  const [ratingSummaries, ratingViewer] = await Promise.all([
    getProductRatingSummaries(ratingProductIds),
    ownRatingPromise(token, commerce),
  ])

  const categoryName = productCategoryName(content, product, commerce)

  const related: CatalogProduct[] = relatedProducts.map((item) =>
    catalogProductWith(item, commerceByHandle.get(item.handle) ?? null, ratingSummaries))
  const catalogProduct = catalogProductWith(product, commerce, ratingSummaries)

  return (
    <ProductDetail
      locale={locale}
      dictionary={dictionary}
      product={catalogProduct}
      related={related}
      categoryName={categoryName}
      ratingSignedIn={ratingViewer.signedIn}
      ratingValue={ratingViewer.rating}
    />
  )
}

export const instant = false
