import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { getAdminActorId } from "@jovy/lib/jovy/audit"
import { galleryInputSchema, updateGalleryInputSchema } from "@jovy/lib/jovy/brand"
import { JOVY_BRAND_MODULE } from "@jovy/modules/jovy-brand"
import { deleteBrandWorkflow, saveGalleryWorkflow } from "@jovy/workflows/jovy-brand/brand"

async function current(req: MedusaRequest, res: MedusaResponse) {
  const service = req.scope.resolve(JOVY_BRAND_MODULE)
  const [item] = await service.listJovyGalleryItems({ id: req.params.id })
  if (!item) {
    res.status(404).json({ message: "Elemento no encontrado" })
    return null
  }
  return item
}

async function responseItem(req: MedusaRequest, item: Record<string, unknown>) {
  try {
    const files = req.scope.resolve(Modules.FILE)
    return { ...item, media_url: (await files.retrieveFile(item.media_file_id as string)).url }
  } catch {
    return { ...item, media_url: null }
  }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const item = await current(req, res)
  if (item) res.json({ item: await responseItem(req, item) })
}

type GalleryPatch = {
  title?: unknown
  description?: unknown
  media_file_id?: unknown
  status?: unknown
  enabled?: unknown
  sort_order?: unknown
  starts_at?: unknown
  ends_at?: unknown
}

function mergedGalleryInput(patch: GalleryPatch, item: Record<string, unknown>) {
  return {
    title: patch.title !== undefined ? patch.title : item.title,
    description: patch.description !== undefined ? patch.description : item.description,
    media_file_id: patch.media_file_id ?? item.media_file_id,
    status: patch.status ?? item.status,
    enabled: patch.enabled ?? item.enabled,
    sort_order: patch.sort_order ?? item.sort_order,
    starts_at: patch.starts_at !== undefined
      ? patch.starts_at
      : (item.starts_at as Date | undefined)?.toISOString() ?? null,
    ends_at: patch.ends_at !== undefined
      ? patch.ends_at
      : (item.ends_at as Date | undefined)?.toISOString() ?? null,
  }
}

function galleryAction(
  status: string,
  previous: string,
): "publish" | "archive" | "unpublish" | "update" {
  if (status === "published" && previous !== "published") return "publish"
  if (status === "archived") return "archive"
  if (previous === "published" && status !== "published") return "unpublish"
  return "update"
}

export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const patch = updateGalleryInputSchema.safeParse(req.body)
  if (!patch.success) return res.status(400).json({ message: "La galería no es válida", errors: patch.error.flatten() })
  const item = await current(req, res)
  if (!item) return
  const input = galleryInputSchema.safeParse(mergedGalleryInput(patch.data, item))
  if (!input.success) return res.status(400).json({ message: "La galería no es válida", errors: input.error.flatten() })
  const action = galleryAction(String(input.data.status), String(item.status))
  const { result } = await saveGalleryWorkflow(req.scope).run({
    input: { ...input.data, id: item.id, actor_id: getAdminActorId(req), action },
  })
  res.json({ item: await responseItem(req, result) })
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const item = await current(req, res)
  if (!item) return
  await deleteBrandWorkflow(req.scope).run({ input: { entity: "gallery", id: item.id, actor_id: getAdminActorId(req) } })
  res.status(204).send()
}
