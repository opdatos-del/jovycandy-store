import { createHash } from "node:crypto"

import { z } from "@medusajs/framework/zod"

import manifest from "@jovy/data/jovy-product-gallery/manifest.json"

export const JOVY_PRODUCT_GALLERY_MARKER = "jovy-product-gallery-v1"

const galleryProductSchema = z.object({
  handle: z.string().min(1),
  title: z.string().min(1),
  source_handle: z.string().min(1),
  source_title: z.string().min(1),
  primary_file: z.string().min(1),
  images: z.array(z.url()).min(1),
})

export const jovyProductGalleryManifestSchema = z.object({
  schema_version: z.literal(1),
  source: z.object({
    site_url: z.url(),
    products_api_url: z.url(),
    captured_at: z.string().datetime(),
    note: z.string().min(1),
  }),
  products: z.array(galleryProductSchema).min(1),
})

export type JovyProductGalleryProduct = z.infer<typeof galleryProductSchema>
export type JovyProductGalleryManifest = z.infer<typeof jovyProductGalleryManifestSchema>

export type ProductGalleryState = {
  metadata?: Record<string, unknown> | null
  images?: Array<{ id?: string; url?: string | null }> | null
}

export type ProductGalleryDecision =
  | {
      action: "update"
      images: string[]
      fingerprint: string
      metadata: Record<string, unknown>
    }
  | { action: "unchanged"; fingerprint: string }
  | { action: "skip"; reason: "manual-gallery" | "manual-cover" }

function imagePath(url: string): string {
  try {
    return new URL(url, "http://jovy-local.invalid").pathname
  } catch {
    return url.split("?")[0] ?? url
  }
}

export function parseJovyProductGalleryManifest(
  raw: unknown,
): JovyProductGalleryManifest {
  const parsed = jovyProductGalleryManifestSchema.parse(raw)
  const handles = new Set<string>()
  for (const product of parsed.products) {
    if (handles.has(product.handle)) {
      throw new Error(`Handle duplicado en la galería Jovy: ${product.handle}`)
    }
    if (new Set(product.images).size !== product.images.length) {
      throw new Error(`Imágenes duplicadas en la galería Jovy: ${product.handle}`)
    }
    handles.add(product.handle)
  }
  return parsed
}

export function jovyProductGalleryFingerprint(images: string[]): string {
  return createHash("sha256").update(JSON.stringify(images)).digest("hex").slice(0, 16)
}

/**
 * Decide si la galería de un producto puede actualizarse desde el manifiesto.
 * Una galería con varias imágenes sin el marcador del seeder se considera
 * editada manualmente y se conserva, igual que una portada distinta a la del
 * manifiesto. `force` omite esas protecciones.
 */
export function decideProductGallerySync(
  entry: JovyProductGalleryProduct,
  state: ProductGalleryState,
  options: { force?: boolean; syncedAt?: string } = {},
): ProductGalleryDecision {
  const metadata = state.metadata ?? {}
  const managed = metadata.jovy_gallery_managed_by === JOVY_PRODUCT_GALLERY_MARKER
  const fingerprint = jovyProductGalleryFingerprint(entry.images)

  if (managed && metadata.jovy_gallery_fingerprint === fingerprint) {
    return { action: "unchanged", fingerprint }
  }

  const currentImages = (state.images ?? [])
    .map((image) => image.url)
    .filter((url): url is string => Boolean(url))

  if (!managed && !options.force) {
    if (currentImages.length > 1) {
      return { action: "skip", reason: "manual-gallery" }
    }
    if (
      currentImages.length === 1 &&
      imagePath(currentImages[0]) !== imagePath(entry.images[0])
    ) {
      return { action: "skip", reason: "manual-cover" }
    }
  }

  return {
    action: "update",
    images: entry.images,
    fingerprint,
    metadata: {
      ...metadata,
      jovy_gallery_managed_by: JOVY_PRODUCT_GALLERY_MARKER,
      jovy_gallery_fingerprint: fingerprint,
      jovy_gallery_source: "jovycandyusa-shopify",
      jovy_gallery_synced_at: options.syncedAt ?? new Date().toISOString(),
    },
  }
}

export function loadJovyProductGalleryManifest(): JovyProductGalleryManifest {
  return parseJovyProductGalleryManifest(manifest)
}
