import { JOVY_SEED_PRODUCTS } from "@jovy/lib/jovy/catalog-seed"
import {
  decideProductGallerySync,
  JOVY_PRODUCT_GALLERY_MARKER,
  loadJovyProductGalleryManifest,
  parseJovyProductGalleryManifest,
} from "@jovy/lib/jovy/product-gallery"

describe("galería de imágenes de productos Jovy", () => {
  it("valida el manifiesto y cubre todos los productos actuales", () => {
    const manifest = loadJovyProductGalleryManifest()
    const seedHandles = JOVY_SEED_PRODUCTS.map((product) => product.handle)
    const manifestHandles = manifest.products.map((product) => product.handle)

    expect(manifest.products).toHaveLength(JOVY_SEED_PRODUCTS.length)
    expect(new Set(manifestHandles)).toEqual(new Set(seedHandles))
    expect(manifest.products.some((product) => product.images.length > 1)).toBe(true)

    for (const product of manifest.products) {
      expect(product.images.length).toBeGreaterThanOrEqual(1)
      expect(product.images.every((url) => url.startsWith("https://"))).toBe(true)
    }
  })

  it("conserva el archivo principal del seed actual", () => {
    const manifest = loadJovyProductGalleryManifest()
    for (const seed of JOVY_SEED_PRODUCTS) {
      const entry = manifest.products.find((product) => product.handle === seed.handle)
      expect(entry?.primary_file).toBe(seed.imageFile.split("/").pop())
    }
  })

  it("rechaza handles duplicados", () => {
    const manifest = loadJovyProductGalleryManifest()
    const duplicated = {
      ...manifest,
      products: [manifest.products[0], manifest.products[0]],
    }
    expect(() => parseJovyProductGalleryManifest(duplicated)).toThrow("Handle duplicado")
  })

  it("actualiza un producto sin galería previa y marca la metadata", () => {
    const entry = loadJovyProductGalleryManifest().products.find(
      (product) => product.images.length > 1,
    )!
    const decision = decideProductGallerySync(
      entry,
      { metadata: { otro: "valor" }, images: [] },
      { syncedAt: "2026-12-29T00:00:00.000Z" },
    )

    expect(decision.action).toBe("update")
    if (decision.action !== "update") return
    expect(decision.images).toEqual(entry.images)
    expect(decision.metadata).toMatchObject({
      otro: "valor",
      jovy_gallery_managed_by: JOVY_PRODUCT_GALLERY_MARKER,
      jovy_gallery_fingerprint: decision.fingerprint,
      jovy_gallery_synced_at: "2026-12-29T00:00:00.000Z",
    })
  })

  it("es idempotente con la misma huella gestionada", () => {
    const entry = loadJovyProductGalleryManifest().products[0]
    const first = decideProductGallerySync(entry, { metadata: {}, images: [] })
    expect(first.action).toBe("update")
    if (first.action !== "update") return

    const second = decideProductGallerySync(entry, {
      metadata: first.metadata,
      images: entry.images.map((url) => ({ url })),
    })
    expect(second).toEqual({ action: "unchanged", fingerprint: first.fingerprint })
  })

  it("protege galerías y portadas editadas manualmente", () => {
    const entry = loadJovyProductGalleryManifest().products.find(
      (product) => product.images.length > 1,
    )!
    const manualGallery = decideProductGallerySync(entry, {
      metadata: {},
      images: [{ url: entry.images[0] }, { url: "https://cdn.example.com/otra.webp" }],
    })
    expect(manualGallery).toEqual({ action: "skip", reason: "manual-gallery" })

    const manualCover = decideProductGallerySync(entry, {
      metadata: {},
      images: [{ url: "https://cdn.example.com/portada.webp" }],
    })
    expect(manualCover).toEqual({ action: "skip", reason: "manual-cover" })

    const forced = decideProductGallerySync(
      entry,
      {
        metadata: {},
        images: [{ url: entry.images[0] }, { url: "https://cdn.example.com/otra.webp" }],
      },
      { force: true },
    )
    expect(forced.action).toBe("update")
  })
})
