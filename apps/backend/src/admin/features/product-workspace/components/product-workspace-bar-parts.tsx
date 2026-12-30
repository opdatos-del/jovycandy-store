import { Badge, Button, Text } from "@medusajs/ui"

type WorkspaceProduct = {
  id: string
  title?: string
  status?: string
  thumbnail?: string | null
  metadata?: Record<string, unknown> | null
}

const MODE_LABELS: Record<string, string> = {
  zoom: "Zoom",
  swap: "Cambio de imagen",
  layered: "Explosión",
  none: "Sin animación",
}

function resolveVisualLabel(
  meta: Record<string, string | null>,
  product: WorkspaceProduct,
) {
  const visualMode =
    meta.visualMode ??
    (typeof product.metadata?.card_hover_mode === "string" ? product.metadata.card_hover_mode : "zoom")
  return MODE_LABELS[visualMode] ?? "Zoom"
}

function editorialStatusLabel(loading: boolean, status: string | null | undefined) {
  if (loading) return "Ficha…"
  if (status === "published") return "Ficha publicada"
  if (status) return `Ficha ${status}`
  return "Sin ficha"
}

export function WorkspaceProductSummary({
  product,
  meta,
  editorialStatus,
  editorialLoading,
}: {
  product: WorkspaceProduct
  meta: Record<string, string | null>
  editorialStatus: string | null
  editorialLoading: boolean
}) {
  const visualLabel = resolveVisualLabel(meta, product)
  const effectiveEditorialStatus = meta.editorialStatus ?? editorialStatus

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Text size="small" weight="plus" className="truncate">
        {product.title ?? "Producto"}
      </Text>
      <Badge size="2xsmall" color={product.status === "published" ? "green" : "grey"}>
        {product.status === "published" ? "Publicado" : product.status ?? "Borrador"}
      </Badge>
      <Badge size="2xsmall" color={effectiveEditorialStatus === "published" ? "green" : "grey"}>
        {editorialStatusLabel(editorialLoading, effectiveEditorialStatus)}
      </Badge>
      <Badge size="2xsmall" color="blue">
        Visual: {visualLabel}
      </Badge>
    </div>
  )
}

export function WorkspaceSaveSummary({
  saveSummary,
  dirtyCount,
}: {
  saveSummary: { message: string; failed: boolean } | null
  dirtyCount: number
}) {
  if (saveSummary) {
    return (
      <Text
        size="xsmall"
        className={saveSummary.failed ? "text-ui-fg-error" : "text-ui-fg-subtle"}
        aria-live="polite"
        data-testid="workspace-save-summary"
      >
        {saveSummary.message}
      </Text>
    )
  }
  if (dirtyCount > 0) {
    return (
      <Text size="xsmall" className="text-ui-fg-subtle" data-testid="workspace-dirty">
        {dirtyCount === 1 ? "1 bloque sin guardar" : `${dirtyCount} bloques sin guardar`}
      </Text>
    )
  }
  return (
    <Text size="xsmall" className="text-ui-fg-subtle">
      Sin cambios pendientes
    </Text>
  )
}

export function WorkspaceSaveButton({
  blocksCount,
  dirtyCount,
  saving,
  onSave,
}: {
  blocksCount: number
  dirtyCount: number
  saving: boolean
  onSave: () => void
}) {
  const pendingSuffix = blocksCount && dirtyCount ? ` (${dirtyCount})` : ""
  return (
    <Button
      size="small"
      variant="primary"
      isLoading={saving}
      disabled={!dirtyCount || saving}
      onClick={onSave}
      data-testid="workspace-save-all"
    >
      Guardar cambios{pendingSuffix}
    </Button>
  )
}
