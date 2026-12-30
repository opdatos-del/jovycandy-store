"use client"

import { type ReactNode, type RefObject } from "react"

import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from "@/components/icons-animated"
import { widthParamSrcSet, withImageWidth } from "@/lib/images"

import {
  MORE_START_INDEX,
  type ProductGalleryLabels,
} from "./product-gallery-model"

export function GalleryEmpty({ labels }: { labels: ProductGalleryLabels }) {
  return (
    <div className="product-gallery product-gallery--single">
      <div className="product-gallery__frame">
        <span className="catalog-card__placeholder">{labels.noImage}</span>
      </div>
    </div>
  )
}

export function GalleryMain({
  current,
  mainSrcSet,
  alt,
  labels,
  watermark,
  badges,
  shownDetail,
  captionLead,
  captionTail,
  onZoom,
}: {
  current: string
  mainSrcSet: string | undefined
  alt: string
  labels: ProductGalleryLabels
  watermark?: string | null
  badges?: ReactNode
  shownDetail: string | null | undefined
  captionLead?: string
  captionTail?: string
  onZoom: () => void
}) {
  return (
    <>
      <div className="product-gallery__frame">
        {watermark ? (
          <span className="product-gallery__watermark" aria-hidden="true">
            {watermark}
          </span>
        ) : null}
        {badges}
        <button
          type="button"
          onClick={onZoom}
          className="product-gallery__zoom"
          aria-label={labels.viewImage}
        >
          <img
            key={current}
            src={current}
            srcSet={mainSrcSet}
            sizes={mainSrcSet ? "(max-width: 700px) 92vw, (max-width: 1080px) 620px, 50vw" : undefined}
            alt={alt}
            width={640}
            height={640}
            fetchPriority="high"
            decoding="async"
            className="product-gallery__image"
          />
          <span className="product-gallery__hint" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m16.5 16.5 4 4M11 8v6M8 11h6" />
            </svg>
          </span>
        </button>
        {shownDetail ? <span className="product-gallery__detail">{shownDetail}</span> : null}
      </div>

      {captionLead ? (
        <figcaption className="product-gallery__caption">
          {captionLead}
          {shownDetail ? <b>{shownDetail}</b> : null}
          {captionTail ?? ""}
        </figcaption>
      ) : null}
    </>
  )
}

export function GalleryThumbs({
  single,
  images,
  visibleThumbs,
  moreCount,
  active,
  labels,
  onSelect,
  onOpenAll,
}: {
  single: boolean
  images: string[]
  visibleThumbs: string[]
  moreCount: number
  active: number
  labels: ProductGalleryLabels
  onSelect: (index: number) => void
  onOpenAll: () => void
}) {
  if (single) return null
  return (
    <div className="product-gallery__thumbs-shell">
      <div className="product-gallery__thumbs" role="group" aria-label={labels.gallery}>
        {visibleThumbs.map((image, index) => (
          <button
            key={image}
            type="button"
            onClick={() => onSelect(index)}
            className={index === active ? "is-active" : undefined}
            aria-label={`${labels.gallery} ${index + 1}`}
            aria-pressed={index === active}
          >
            <img
              src={withImageWidth(image, 160)}
              srcSet={widthParamSrcSet(image, [160, 320])}
              sizes="96px"
              alt=""
              width={96}
              height={96}
              loading="lazy"
              decoding="async"
            />
          </button>
        ))}
        {moreCount ? (
          <button
            type="button"
            onClick={onOpenAll}
            className={`product-gallery__thumb-more${
              active >= MORE_START_INDEX ? " is-active" : ""
            }`}
            aria-label={`${labels.viewAllImages} (+${moreCount})`}
            aria-haspopup="dialog"
          >
            <img
              src={withImageWidth(images[MORE_START_INDEX], 160)}
              srcSet={widthParamSrcSet(images[MORE_START_INDEX], [160, 320])}
              sizes="96px"
              alt=""
              width={96}
              height={96}
              loading="lazy"
              decoding="async"
            />
            <span className="product-gallery__thumb-more-count" aria-hidden="true">
              +{moreCount}
            </span>
          </button>
        ) : null}
      </div>
    </div>
  )
}

export function GalleryLightbox({
  dialogRef,
  single,
  active,
  images,
  current,
  alt,
  labels,
  onClose,
  onStep,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>
  single: boolean
  active: number
  images: string[]
  current: string
  alt: string
  labels: ProductGalleryLabels
  onClose: () => void
  onStep: (direction: -1 | 1) => void
}) {
  return (
    <dialog
      ref={dialogRef}
      aria-label={labels.viewImage}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="product-lightbox"
    >
      <div className="product-lightbox__inner">
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.closeImage}
          className="product-lightbox__close"
        >
          <CloseIcon className="product-lightbox__close-icon" />
        </button>
        {!single ? (
          <>
            <button
              type="button"
              onClick={() => onStep(-1)}
              aria-label={labels.previousImage}
              className="product-lightbox__nav product-lightbox__nav--prev"
            >
              <ArrowLeftIcon className="product-lightbox__nav-icon" />
            </button>
            <button
              type="button"
              onClick={() => onStep(1)}
              aria-label={labels.nextImage}
              className="product-lightbox__nav product-lightbox__nav--next"
            >
              <ArrowRightIcon className="product-lightbox__nav-icon" />
            </button>
            <span className="product-lightbox__counter" aria-live="polite" aria-atomic="true">
              {active + 1} / {images.length}
            </span>
          </>
        ) : null}
        <img
          src={withImageWidth(current, 1080)}
          alt={alt}
          width={900}
          height={900}
          decoding="async"
        />
      </div>
    </dialog>
  )
}
