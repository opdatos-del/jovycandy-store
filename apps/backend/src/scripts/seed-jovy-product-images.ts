/**
 * Siembra la galería de imágenes de los productos Jovy actuales.
 *
 *   pnpm --dir apps/backend seed:product-images
 *
 * Toma el manifiesto versionado en `src/data/jovy-product-gallery/manifest.json`
 * (snapshot de las imágenes públicas de los 25 productos) y actualiza en Medusa
 * `thumbnail` e `images` de cada handle. Es idempotente:
 *
 * - Si la galería ya tiene el marcador y la misma huella, no escribe.
 * - Si un producto ya tiene varias imágenes o una portada distinta sin el
 *   marcador, se asume edición manual y se omite.
 * - `JOVY_GALLERY_FORCE=1` sobrescribe también esas galerías manuales.
 */
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

import {
  decideProductGallerySync,
  loadJovyProductGalleryManifest,
} from "@jovy/lib/jovy/product-gallery"

type QueryGraph = {
  graph: (input: {
    entity: string
    fields: string[]
    pagination?: { take: number; skip: number }
  }) => Promise<{ data: unknown[] }>
}

type ProductRow = {
  id: string
  handle?: string | null
  metadata?: Record<string, unknown> | null
  images?: Array<{ id?: string; url?: string | null }> | null
}

const BATCH_SIZE = 10

export default async function seedJovyProductImages({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
  const manifest = loadJovyProductGalleryManifest()
  const force = process.env.JOVY_GALLERY_FORCE === "1"

  const { data } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "metadata", "images.id", "images.url"],
    pagination: { take: 1000, skip: 0 },
  })
  const productByHandle = new Map(
    (data as ProductRow[])
      .filter((product): product is ProductRow & { handle: string } => Boolean(product.handle))
      .map((product) => [product.handle, product]),
  )

  const pending: Array<Record<string, unknown>> = []
  let unchanged = 0
  let skippedManual = 0
  let missing = 0

  for (const entry of manifest.products) {
    const product = productByHandle.get(entry.handle)
    if (!product) {
      missing += 1
      logger.warn(`[jovy-gallery] no existe el producto ${entry.handle}; se omite`)
      continue
    }

    const decision = decideProductGallerySync(entry, product, { force })
    if (decision.action === "unchanged") {
      unchanged += 1
      continue
    }
    if (decision.action === "skip") {
      skippedManual += 1
      logger.info(
        `[jovy-gallery] ${entry.handle}: se omite (${decision.reason}); usa JOVY_GALLERY_FORCE=1 para sobrescribir`,
      )
      continue
    }

    pending.push({
      id: product.id,
      thumbnail: decision.images[0],
      images: decision.images.map((url) => ({ url })),
      metadata: decision.metadata,
    })
  }

  let updated = 0
  for (let start = 0; start < pending.length; start += BATCH_SIZE) {
    const batch = pending.slice(start, start + BATCH_SIZE)
    await updateProductsWorkflow(container).run({
      input: { products: batch as never },
    })
    updated += batch.length
    logger.info(
      `[jovy-gallery] actualizados ${Math.min(start + batch.length, pending.length)}/${pending.length}`,
    )
  }

  logger.info(
    `[jovy-gallery] listo: ${updated} actualizado(s), ${unchanged} sin cambios, ${skippedManual} omitido(s) por edición manual, ${missing} no encontrado(s).`,
  )
}
