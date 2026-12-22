"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

import { widthParamSrcSet, withImageWidth } from "@/lib/images"

type ProductGalleryProps = {
  images: string[]
  alt: string
  labels: { gallery: string; viewImage: string; closeImage: string; noImage: string }
  badges?: ReactNode
  captionLead?: string
  captionTail?: string
  watermark?: string | null
  detail?: string | null
}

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
    <figure className={`product-gallery${single ? " product-gallery--single" : ""}`}>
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
        <div className="product-gallery__thumbs" role="group" aria-label={labels.gallery}>
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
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
            ×
          </button>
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
