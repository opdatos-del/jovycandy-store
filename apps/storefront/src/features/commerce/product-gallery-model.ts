export type ProductGalleryLabels = {
  gallery: string
  viewImage: string
  closeImage: string
  noImage: string
  previousImage: string
  nextImage: string
  viewAllImages: string
}

export const MAX_VISIBLE_THUMBS = 4
export const MORE_START_INDEX = MAX_VISIBLE_THUMBS - 1

export function galleryView(images: string[], active: number) {
  const current = images[active] ?? images[0]
  const single = images.length <= 1
  const moreCount = images.length > MAX_VISIBLE_THUMBS ? images.length - MORE_START_INDEX : 0
  const visibleThumbs = moreCount ? images.slice(0, MORE_START_INDEX) : images
  return { current, single, moreCount, visibleThumbs }
}
