import Link from "next/link"

import { ArrowLeftIcon } from "@/components/icons-animated"
import { NewSticker } from "@/components/new-sticker"
import { ProductGallery } from "@/features/commerce/product-gallery"
import { ProductPurchase } from "@/features/commerce/product-purchase"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { CommerceProduct } from "@/lib/medusa/store"

import type { CatalogProduct } from "./product-card"

export function ProductBreadcrumb({
  locale,
  dictionary,
  product,
}: {
  locale: Locale
  dictionary: Dictionary
  product: CatalogProduct
}) {
  return (
    <nav aria-label="Breadcrumb" className="catalog-breadcrumb product-breadcrumb">
      <Link href={`/${locale}`}>{dictionary.nav.home}</Link>
      <span aria-hidden="true">/</span>
      <Link href={`/${locale}/catalogo`}>{dictionary.catalog.catalogBreadcrumb}</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{product.title}</span>
    </nav>
  )
}

export function ProductMediaSection({
  product,
  dictionary,
  galleryImages,
  watermark,
  weight,
  captionParts,
  categoryLabel,
  recipeNotes,
}: {
  product: CatalogProduct
  dictionary: Dictionary
  galleryImages: string[]
  watermark: string
  weight: string | null
  captionParts: string[]
  categoryLabel: string | null
  recipeNotes: string[]
}) {
  return (
    <div className="rec-product-media">
      <ProductGallery
        images={galleryImages}
        alt={product.title}
        watermark={watermark}
        detail={weight}
        captionLead={captionParts[0]}
        captionTail={captionParts[1] ?? ""}
        labels={{
          gallery: dictionary.commerce.gallery,
          viewImage: dictionary.commerce.viewImage,
          closeImage: dictionary.commerce.closeImage,
          noImage: dictionary.catalog.noImage,
          previousImage: dictionary.commerce.previousImage,
          nextImage: dictionary.commerce.nextImage,
          viewAllImages: dictionary.commerce.viewAllImages,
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
  )
}

export function ProductInfoSection({
  locale,
  dictionary,
  product,
  commerce,
  isSellable,
  lead,
  eyebrow,
  flavor,
  weight,
  hasChips,
}: {
  locale: Locale
  dictionary: Dictionary
  product: CatalogProduct
  commerce: CommerceProduct | null
  isSellable: boolean
  lead: string
  eyebrow: string
  flavor: string | null
  weight: string | null
  hasChips: boolean
}) {
  return (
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
  )
}

export function ProductStorySection({
  dictionary,
  product,
  categoryName,
  weight,
  isSellable,
  presentationList,
}: {
  dictionary: Dictionary
  product: CatalogProduct
  categoryName?: string | null
  weight: string | null
  isSellable: boolean
  presentationList: string
}) {
  return (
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
          {(product.commerce?.specs ?? []).map((spec) => (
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
  )
}
