import Link from "next/link"

import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons-animated"
import { NewSticker } from "@/components/new-sticker"
import { ProductGallery } from "@/features/commerce/product-gallery"
import { ProductPurchase } from "@/features/commerce/product-purchase"
import {
  getProductPresentations,
  summarizePresentations,
} from "@/lib/commerce/product-presentations"
import type { Dictionary, Locale } from "@/lib/i18n"
import { CatalogCard, type CatalogProduct } from "./product-card"
import { ProductRating } from "./product-rating"

type ProductDetailProps = {
  locale: Locale
  dictionary: Dictionary
  product: CatalogProduct
  related: CatalogProduct[]
  categoryName?: string | null
  ratingSignedIn?: boolean
  ratingValue?: number | null
}

function productWatermark(title: string) {
  return title.match(/\d+/)?.[0] ?? "J"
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
  const galleryImages = commerce?.images?.length ? commerce.images : product.thumbnail ? [product.thumbnail] : []
  const isSellable = product.commercialMode === "SELLABLE"
  const lead = isSellable ? dictionary.catalog.sellableLead : dictionary.catalog.catalogOnlyLead
  const weight = summarizePresentations(commerce, product.gramaje)
  const categoryLabel = product.family?.name ?? categoryName ?? null
  const eyebrow = dictionary.catalog.productKicker
  const flavor =
    weight ??
    (product.certifications.length ? product.certifications.join(" · ") : categoryLabel)
  const presentationList = getProductPresentations(commerce)
    .map((presentation) => presentation.label)
    .join(" · ")
  const hasChips = Boolean(commerce?.collection || product.certifications.length)
  const recipeNotes = [
    dictionary.catalog.recipeNoteMadeBy,
    presentationList
      ? dictionary.catalog.recipeNotePresentations.replace("{{list}}", presentationList)
      : null,
    product.certifications.length
      ? dictionary.catalog.recipeNoteCertifications.replace(
          "{{list}}",
          product.certifications.join(" · "),
        )
      : null,
  ].filter((note): note is string => Boolean(note))
  const captionParts = dictionary.catalog.recipePhotoCaption.split("{{weight}}")

  return (
    <main
      id="contenido"
      tabIndex={-1}
      className="catalog jovy-catalog jovy-product receta-producto pt-28 sm:pt-32"
    >
      <div className="product-shell rec-product-shell">
        <nav aria-label="Breadcrumb" className="catalog-breadcrumb product-breadcrumb">
          <Link href={`/${locale}`}>{dictionary.nav.home}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${locale}/catalogo`}>{dictionary.catalog.catalogBreadcrumb}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{product.title}</span>
        </nav>

        <section className="product-hero rec-product-hero" aria-labelledby="product-title">
          <div className="rec-product-media">
            <ProductGallery
              images={galleryImages}
              alt={product.title}
              watermark={productWatermark(product.title)}
              detail={weight}
              captionLead={captionParts[0]}
              captionTail={captionParts[1] ?? ""}
              labels={{
                gallery: dictionary.commerce.gallery,
                viewImage: dictionary.commerce.viewImage,
                closeImage: dictionary.commerce.closeImage,
                noImage: dictionary.catalog.noImage,
              }}
              badges={
                <div
                  className="catalog-badges product-gallery__badges"
                  role="group"
                  aria-label={dictionary.catalog.productBadges}
                >
                  {product.isNew ? (
                    <NewSticker
                      label={dictionary.catalog.newBadge}
                      className="catalog-badge catalog-badge--new"
                    />
                  ) : null}
                  <span className="product-gallery__tag">{categoryLabel ?? dictionary.catalog.catalogEyebrow}</span>
                </div>
              }
            />

            {recipeNotes.length ? (
              <section
                className="rec-recipe-notes"
                aria-label={dictionary.catalog.recipeInThisTitle}
              >
                <h2>{dictionary.catalog.recipeInThisTitle}</h2>
                <ul>
                  {recipeNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <div className="product-info rec-product-info">
            <div className="product-info__head">
              <p className="product-eyebrow">{eyebrow}</p>
              <h1 id="product-title">{product.title}</h1>
              {flavor ? (
                <p className="product-flavor">
                  <span>{flavor}</span>
                </p>
              ) : null}
            </div>

            <p className="product-lead">{commerce?.description ?? lead}</p>

            {hasChips ? (
              <div className="product-badges">
                {commerce?.collection ? (
                  <Link
                    className="product-chip product-chip--soft"
                    href={`/${locale}/colecciones/${commerce.collection.handle}`}
                  >
                    {dictionary.catalog.collection}: {commerce.collection.title}
                  </Link>
                ) : null}
                {product.certifications.map((certification) => (
                  <span key={certification} className="product-chip product-chip--soft">
                    {certification}
                  </span>
                ))}
              </div>
            ) : null}

            <ProductPurchase
              locale={locale}
              dictionary={dictionary}
              commerce={commerce}
              catalogOnly={!isSellable}
              productTitle={product.title}
              fallbackWeight={weight}
            />

            <Link className="product-back" href={`/${locale}/catalogo`}>
              <ArrowLeftIcon className="product-back__icon" aria-hidden="true" />
              {dictionary.catalog.backToCatalog}
            </Link>
          </div>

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
          <section className="product-related rec-related" aria-labelledby="related-title">
            <div className="product-related__heading">
              <div>
                <p className="product-eyebrow-plain">{dictionary.catalog.relatedEyebrow}</p>
                <h2 id="related-title">
                  {dictionary.catalog.relatedTitleLead}{" "}
                  <em>{dictionary.catalog.relatedTitleEmphasis}</em>
                </h2>
              </div>
              <Link className="product-related__link" href={`/${locale}/catalogo`}>
                {dictionary.catalog.viewAllCatalog}
                <ArrowRightIcon aria-hidden="true" />
              </Link>
            </div>
            <div className="product-related__grid">
              {related.map((item) => (
                <CatalogCard
                  key={item.id}
                  product={item}
                  locale={locale}
                  dictionary={dictionary}
                  fallbackFamily={categoryName}
                />
              ))}
            </div>
          </section>
        ) : null}

        <section className="product-story rec-story" aria-labelledby="product-story-title">
          <div className="product-story__intro">
            <p className="product-eyebrow-plain">{dictionary.catalog.storyEyebrow}</p>
            <h2 id="product-story-title">
              {dictionary.catalog.storyTitleLead}{" "}
              <em>{dictionary.catalog.storyTitleEmphasis}</em>{" "}
              {dictionary.catalog.storyTitleTail}
            </h2>
            <p>{dictionary.catalog.storyLead}</p>
            <p className="product-story__pull">{dictionary.catalog.storyPull}</p>
          </div>

          <div className="product-story__panel">
            <dl className="product-specs" aria-label={dictionary.catalog.productInfoTitle}>
              <div>
                <dt>{dictionary.catalog.family}</dt>
                <dd>{product.family?.name ?? categoryName ?? "—"}</dd>
              </div>
              <div>
                <dt>{dictionary.catalog.weight}</dt>
                <dd>{weight ?? "—"}</dd>
              </div>
              <div>
                <dt>{dictionary.catalog.certification}</dt>
                <dd>{product.certifications.length ? product.certifications.join(" · ") : "—"}</dd>
              </div>
              <div>
                <dt>{dictionary.catalog.commercialMode}</dt>
                <dd>{isSellable ? dictionary.catalog.modeSellable : dictionary.catalog.modeCatalogOnly}</dd>
              </div>
              {(commerce?.specs ?? []).map((spec) => (
                <div key={`${spec.label}:${spec.value}`}>
                  <dt>{spec.label}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
            </dl>

            <div className="product-accordion">
              {presentationList ? (
                <details open>
                  <summary>{dictionary.catalog.accordionPresentationTitle}</summary>
                  <p>
                    {dictionary.catalog.accordionPresentationBody.replace(
                      "{{list}}",
                      presentationList,
                    )}
                  </p>
                </details>
              ) : null}
              <details>
                <summary>{dictionary.catalog.accordionShippingTitle}</summary>
                <p>
                  {dictionary.catalog.shippingWithinMexico} {dictionary.commerce.secureCheckoutNote}{" "}
                  {dictionary.commerce.demoNote}
                </p>
              </details>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
