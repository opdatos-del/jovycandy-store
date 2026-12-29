"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"

import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from "@/components/icons-animated"
import { widthParamSrcSet, withImageWidth } from "@/lib/images"

type ProductGalleryLabels = {
  gallery: string
  viewImage: string
  closeImage: string
  noImage: string
  previousImage: string
  nextImage: string
  viewAllImages: string
}

type ProductGalleryProps = {
  images: string[]
  alt: string
  labels: ProductGalleryLabels
  badges?: ReactNode
  captionLead?: string
  captionTail?: string
  watermark?: string | null
  detail?: string | null
}

const MAX_VISIBLE_THUMBS = 4
const MORE_START_INDEX = MAX_VISIBLE_THUMBS - 1

export function ProductGallery({
  images,
  alt,
  labels,
  badges,
  captionLead,
  captionTail,
  watermark,
  detail,
}: ProductGalleryProps) {
  const [active, setActive] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [liveDetail, setLiveDetail] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const current = images[active] ?? images[0]
  const single = images.length <= 1
  const shownDetail = liveDetail ?? detail
  const mainSrcSet = current ? widthParamSrcSet(current, [480, 640, 800, 1080]) : undefined
  const moreCount = images.length > MAX_VISIBLE_THUMBS ? images.length - MORE_START_INDEX : 0
  const visibleThumbs = moreCount ? images.slice(0, MORE_START_INDEX) : images

  const goTo = (index: number) => {
    if (!images.length) return
    setActive((index + images.length) % images.length)
  }

  const step = (direction: -1 | 1) => {
    setActive((index) =>
      images.length ? (index + direction + images.length) % images.length : index,
    )
  }

  const openAllImages = () => {
    if (active < MORE_START_INDEX) setActive(MORE_START_INDEX)
    setZoomed(true)
  }

  const onGalleryKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (single) return
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
    event.preventDefault()
    step(event.key === "ArrowLeft" ? -1 : 1)
  }

  useEffect(() => {
    const onWeight = (event: Event) => {
      const next = (event as CustomEvent<string>).detail
      if (typeof next === "string" && next) setLiveDetail(next)
    }
    window.addEventListener("jovy:variant-weight", onWeight)
    return () => window.removeEventListener("jovy:variant-weight", onWeight)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (zoomed && !dialog.open) dialog.showModal()
    else if (!zoomed && dialog.open) dialog.close()
  }, [zoomed])

  useEffect(() => {
    if (!zoomed) return
    const root = document.documentElement
    const body = document.body
    const previous = {
      rootOverflow: root.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyPaddingRight: body.style.paddingRight,
    }
    const scrollbarWidth = window.innerWidth - root.clientWidth
    root.style.overflow = "hidden"
    body.style.overflow = "hidden"
    if (scrollbarWidth > 0) {
      const currentPadding = parseFloat(window.getComputedStyle(body).paddingRight) || 0
      body.style.paddingRight = `${currentPadding + scrollbarWidth}px`
    }
    return () => {
      root.style.overflow = previous.rootOverflow
      body.style.overflow = previous.bodyOverflow
      body.style.paddingRight = previous.bodyPaddingRight
    }
  }, [zoomed])

  if (!current) {
    return (
      <div className="product-gallery product-gallery--single">
        <div className="product-gallery__frame">
          <span className="catalog-card__placeholder">{labels.noImage}</span>
        </div>
      </div>
    )
  }

  return (
    <figure
      className={`product-gallery${single ? " product-gallery--single" : ""}`}
      onKeyDown={onGalleryKeyDown}
    >
      <div className="product-gallery__frame">
        {watermark ? (
          <span className="product-gallery__watermark" aria-hidden="true">
            {watermark}
          </span>
        ) : null}
        {badges}
        <button
          type="button"
          onClick={() => setZoomed(true)}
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

      {!single ? (
        <div className="product-gallery__thumbs-shell">
          <div className="product-gallery__thumbs" role="group" aria-label={labels.gallery}>
            {visibleThumbs.map((image, index) => (
              <button
                key={image}
                type="button"
                onClick={() => goTo(index)}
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
                onClick={openAllImages}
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
      ) : null}

      <dialog
        ref={dialogRef}
        aria-label={labels.viewImage}
        onClose={() => setZoomed(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setZoomed(false)
        }}
        className="product-lightbox"
      >
        <div className="product-lightbox__inner">
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label={labels.closeImage}
            className="product-lightbox__close"
          >
            <CloseIcon className="product-lightbox__close-icon" />
          </button>
          {!single ? (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label={labels.previousImage}
                className="product-lightbox__nav product-lightbox__nav--prev"
              >
                <ArrowLeftIcon className="product-lightbox__nav-icon" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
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
    </figure>
  )
}
