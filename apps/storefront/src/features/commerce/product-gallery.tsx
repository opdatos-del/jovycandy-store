"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"

import { widthParamSrcSet } from "@/lib/images"

import { galleryView, MORE_START_INDEX, type ProductGalleryLabels } from "./product-gallery-model"
import {
  GalleryEmpty,
  GalleryLightbox,
  GalleryMain,
  GalleryThumbs,
} from "./product-gallery-parts"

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
  const { current, single, moreCount, visibleThumbs } = galleryView(images, active)
  const shownDetail = liveDetail ?? detail
  const mainSrcSet = current ? widthParamSrcSet(current, [480, 640, 800, 1080]) : undefined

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
    return <GalleryEmpty labels={labels} />
  }

  return (
    <figure
      className={`product-gallery${single ? " product-gallery--single" : ""}`}
      onKeyDown={onGalleryKeyDown}
    >
      <GalleryMain
        current={current}
        mainSrcSet={mainSrcSet}
        alt={alt}
        labels={labels}
        watermark={watermark}
        badges={badges}
        shownDetail={shownDetail}
        captionLead={captionLead}
        captionTail={captionTail}
        onZoom={() => setZoomed(true)}
      />

      <GalleryThumbs
        single={single}
        images={images}
        visibleThumbs={visibleThumbs}
        moreCount={moreCount}
        active={active}
        labels={labels}
        onSelect={goTo}
        onOpenAll={openAllImages}
      />

      <GalleryLightbox
        dialogRef={dialogRef}
        single={single}
        active={active}
        images={images}
        current={current}
        alt={alt}
        labels={labels}
        onClose={() => setZoomed(false)}
        onStep={step}
      />
    </figure>
  )
}
