import type { Dictionary, Locale } from "@/lib/i18n"

import type { CatalogProduct } from "./product-card"
import { buildProductDetailModel, productWatermark } from "./product-detail-model"
import {
  ProductBreadcrumb,
  ProductInfoSection,
  ProductMediaSection,
  ProductStorySection,
} from "./product-detail-parts"
import { ProductRating } from "./product-rating"
import { RelatedProducts } from "./related-products"

type ProductDetailProps = {
  locale: Locale
  dictionary: Dictionary
  product: CatalogProduct
  related: CatalogProduct[]
  categoryName?: string | null
  ratingSignedIn?: boolean
  ratingValue?: number | null
}

export function ProductDetail({
  locale,
  dictionary,
  product,
  related,
  categoryName,
  ratingSignedIn = false,
  ratingValue = null,
}: ProductDetailProps) {
  const commerce = product.commerce
  const detail = buildProductDetailModel(product, dictionary, categoryName)

  return (
    <main
      id="contenido"
      tabIndex={-1}
      className="catalog jovy-catalog jovy-product receta-producto pt-28 sm:pt-32"
    >
      <div className="product-shell rec-product-shell">
        <ProductBreadcrumb locale={locale} dictionary={dictionary} product={product} />

        <section className="product-hero rec-product-hero" aria-labelledby="product-title">
          <ProductMediaSection
            product={product}
            dictionary={dictionary}
            galleryImages={detail.galleryImages}
            watermark={productWatermark(product.title)}
            weight={detail.weight}
            captionParts={detail.captionParts}
            categoryLabel={detail.categoryLabel}
            recipeNotes={detail.recipeNotes}
          />

          <ProductInfoSection
            locale={locale}
            dictionary={dictionary}
            product={product}
            commerce={commerce}
            isSellable={detail.isSellable}
            lead={detail.lead}
            eyebrow={detail.eyebrow}
            flavor={detail.flavor}
            weight={detail.weight}
            hasChips={detail.hasChips}
          />

          <ProductRating
            key={commerce?.id ?? product.id}
            dictionary={dictionary}
            locale={locale}
            productId={commerce?.id ?? null}
            summary={product.rating ?? null}
            signedIn={ratingSignedIn}
            initialRating={ratingValue}
            nextPath={`/${locale}/productos/${product.handle}`}
          />
        </section>

        {related.length ? (
          <RelatedProducts
            related={related}
            locale={locale}
            dictionary={dictionary}
            fallbackFamily={categoryName}
          />
        ) : null}

        <ProductStorySection
          dictionary={dictionary}
          product={product}
          categoryName={categoryName}
          weight={detail.weight}
          isSellable={detail.isSellable}
          presentationList={detail.presentationList}
        />
      </div>
    </main>
  )
}
