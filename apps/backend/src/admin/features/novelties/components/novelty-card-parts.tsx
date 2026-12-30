import { Badge, Button, DropdownMenu, Input, Text } from "@medusajs/ui"
import { useRef } from "react"
import {
  MEDIA_COLOR,
  NOVELTY_MEDIA_ACCEPT,
  formatWindow,
  type NoveltyEvent,
} from "../model"

export const toNumber = (value: string, fallback: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : fallback
}

export function NoveltyCardPreview({
  event,
  position,
  mediaLabel,
}: {
  event: NoveltyEvent
  position: number
  mediaLabel: string
}) {
  return (
    <div className="bg-ui-bg-subtle relative mb-3 aspect-[16/9] max-h-40 overflow-hidden rounded">
      {event.media_url && event.media_type === "video" ? (
        <video
          data-testid={`novelty-preview-${event.id}`}
          aria-label={`Vista previa de novedad: ${event.title}`}
          src={event.media_url}
          muted
          loop
          playsInline
          controls
          preload="metadata"
          className="h-full w-full bg-black object-contain"
        />
      ) : event.media_url ? (
        <img
          data-testid={`novelty-preview-${event.id}`}
          src={event.media_url}
          alt={`Vista previa de novedad: ${event.title}`}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="text-ui-fg-muted flex h-full items-center justify-center px-3 text-center">
          <Text size="xsmall" weight="plus">
            Sin multimedia
          </Text>
        </div>
      )}

      <div className="absolute left-2 top-2 flex flex-wrap items-center gap-1">
        <Badge size="2xsmall" color="grey">{`#${position}`}</Badge>
        <Badge
          size="2xsmall"
          color={event.media_type ? MEDIA_COLOR[event.media_type] : "grey"}
        >
          {mediaLabel}
        </Badge>
      </div>
    </div>
  )
}

type NoveltyCardDetailsProps = {
  event: NoveltyEvent
  store: { visible: boolean; reason: string }
  priority: string
  sortOrder: string
  orderDirty: boolean
  busy: boolean
  canUpdate: boolean
  onPriorityChange: (value: string) => void
  onSortOrderChange: (value: string) => void
  onSaveOrder: (order: { priority: number; sort_order: number }) => void
}

export function NoveltyCardDetails({
  event,
  store,
  priority,
  sortOrder,
  orderDirty,
  busy,
  canUpdate,
  onPriorityChange,
  onSortOrderChange,
  onSaveOrder,
}: NoveltyCardDetailsProps) {
  return (
    <details className="jovy-card-details">
      <summary className="text-ui-fg-subtle w-fit cursor-pointer text-xs">Detalles</summary>
      <div className="mt-2 flex flex-col gap-2">
        <dl className="text-ui-fg-subtle grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          <div className="col-span-2 flex min-w-0 items-baseline gap-1">
            <dt className="shrink-0">Slug: </dt>
            <dd className="min-w-0 truncate font-mono">/{event.slug}</dd>
          </div>
          <div className="col-span-2">
            <dt className="inline">Vigencia: </dt>
            <dd className="inline font-medium">{formatWindow(event)}</dd>
          </div>
          <div>
            <dt className="inline">Estado: </dt>
            <dd className="inline font-medium">{event.enabled ? "Activa" : "Inactiva"}</dd>
          </div>
          {store.visible && (
            <div>
              <dt className="inline">Store: </dt>
              <dd className="inline font-medium">{store.reason}</dd>
            </div>
          )}
        </dl>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label className="text-ui-fg-subtle text-xs" htmlFor={`novelty-priority-${event.id}`}>
              Prioridad
            </label>
            <Input
              id={`novelty-priority-${event.id}`}
              type="number"
              min={0}
              max={1000}
              aria-label={`Prioridad de ${event.title}`}
              value={priority}
              disabled={busy || !canUpdate}
              onChange={(changeEvent) => onPriorityChange(changeEvent.target.value)}
              className="w-full"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label className="text-ui-fg-subtle text-xs" htmlFor={`novelty-order-${event.id}`}>
              Orden
            </label>
            <Input
              id={`novelty-order-${event.id}`}
              type="number"
              min={0}
              aria-label={`Orden de ${event.title}`}
              value={sortOrder}
              disabled={busy || !canUpdate}
              onChange={(changeEvent) => onSortOrderChange(changeEvent.target.value)}
              className="w-full"
            />
          </div>
        </div>
        <Button
          size="small"
          variant="secondary"
          isLoading={busy}
          disabled={!orderDirty || !canUpdate}
          className="w-full"
          onClick={() =>
            onSaveOrder({
              priority: toNumber(priority, event.priority),
              sort_order: toNumber(sortOrder, event.sort_order),
            })
          }
        >
          Guardar orden
        </Button>
        <Text size="xsmall" id={`novelty-media-help-${event.id}`} className="text-ui-fg-subtle">
          PNG/JPEG/WebP hasta 5 MB; GIF, MP4 o WebM hasta 100 MB.
        </Text>
      </div>
    </details>
  )
}

type MediaInputRef = { current: HTMLInputElement | null }

type NoveltyCardMenuProps = {
  event: NoveltyEvent
  busy: boolean
  moveHint: string
  canMoveUp: boolean
  canMoveDown: boolean
  canUpdate: boolean
  canDelete: boolean
  canArchive: boolean
  mediaInput: MediaInputRef
  onMove: (direction: -1 | 1) => void
  onArchive: () => void
  onToggleEnabled: () => void
  onRemoveMedia: () => void
  onDelete: () => void
}

function NoveltyCardMenu({
  event,
  busy,
  moveHint,
  canMoveUp,
  canMoveDown,
  canUpdate,
  canDelete,
  canArchive,
  mediaInput,
  onMove,
  onArchive,
  onToggleEnabled,
  onRemoveMedia,
  onDelete,
}: NoveltyCardMenuProps) {
  if (!(canUpdate || canDelete || canArchive)) return null

  return (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild>
        <Button
          size="small"
          variant="secondary"
          aria-label={`Más acciones para ${event.title}`}
          data-testid={`novelty-actions-${event.id}`}
          disabled={busy}
        >
          Más
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end">
        {canUpdate && (
          <>
            <DropdownMenu.Item
              aria-label={`Subir ${event.title}`}
              title={moveHint}
              disabled={busy || !canMoveUp}
              onSelect={() => onMove(-1)}
            >
              Subir
            </DropdownMenu.Item>
            <DropdownMenu.Item
              aria-label={`Bajar ${event.title}`}
              title={moveHint}
              disabled={busy || !canMoveDown}
              onSelect={() => onMove(1)}
            >
              Bajar
            </DropdownMenu.Item>
          </>
        )}
        <DropdownMenu.Separator />
        {canArchive && event.status !== "archived" && (
          <DropdownMenu.Item disabled={busy} onSelect={onArchive}>
            Archivar
          </DropdownMenu.Item>
        )}
        {canUpdate && (
          <>
            <DropdownMenu.Item disabled={busy} onSelect={onToggleEnabled}>
              {event.enabled ? "Desactivar" : "Activar"}
            </DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item
              aria-label={`Multimedia de ${event.title}`}
              aria-describedby={`novelty-media-help-${event.id}`}
              disabled={busy}
              onSelect={(selectEvent) => {
                // Radix cierra el menú y devuelve el foco al disparador; se evita
                // para que el diálogo nativo de archivos conserve el gesto.
                selectEvent.preventDefault()
                mediaInput.current?.click()
              }}
            >
              {event.media_file_id ? "Reemplazar multimedia" : "Añadir multimedia"}
            </DropdownMenu.Item>
            <DropdownMenu.Item
              disabled={busy || !event.media_file_id}
              onSelect={onRemoveMedia}
            >
              Retirar medio
            </DropdownMenu.Item>
          </>
        )}
        {canDelete && (
          <>
            <DropdownMenu.Separator />
            <DropdownMenu.Item
              className="text-ui-fg-error"
              disabled={busy}
              onSelect={onDelete}
            >
              Eliminar
            </DropdownMenu.Item>
          </>
        )}
      </DropdownMenu.Content>
    </DropdownMenu>
  )
}

type NoveltyCardActionsProps = {
  event: NoveltyEvent
  busy: boolean
  moveHint: string
  canMoveUp: boolean
  canMoveDown: boolean
  canUpdate: boolean
  canDelete: boolean
  canPublish: boolean
  canArchive: boolean
  onEdit: () => void
  onMove: (direction: -1 | 1) => void
  onPublish: () => void
  onArchive: () => void
  onToggleEnabled: () => void
  onDelete: () => void
  onReplaceMedia: (file: File) => void
  onRemoveMedia: () => void
}

export function NoveltyCardActions({
  event,
  busy,
  moveHint,
  canMoveUp,
  canMoveDown,
  canUpdate,
  canDelete,
  canPublish,
  canArchive,
  onEdit,
  onMove,
  onPublish,
  onArchive,
  onToggleEnabled,
  onDelete,
  onReplaceMedia,
  onRemoveMedia,
}: NoveltyCardActionsProps) {
  const mediaInput = useRef<HTMLInputElement>(null)

  return (
    <div className="jovy-actions border-ui-border-base mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
      {canUpdate && (
        <Button size="small" variant="secondary" disabled={busy} onClick={onEdit}>
          Editar novedad
        </Button>
      )}
      {canPublish && event.status !== "published" && (
        <Button size="small" variant="secondary" disabled={busy} onClick={onPublish}>
          Publicar
        </Button>
      )}
      {busy && (
        <Text size="xsmall" role="status" className="text-ui-fg-subtle">
          Procesando cambio…
        </Text>
      )}

      <NoveltyCardMenu
        event={event}
        busy={busy}
        moveHint={moveHint}
        canMoveUp={canMoveUp}
        canMoveDown={canMoveDown}
        canUpdate={canUpdate}
        canDelete={canDelete}
        canArchive={canArchive}
        mediaInput={mediaInput}
        onMove={onMove}
        onArchive={onArchive}
        onToggleEnabled={onToggleEnabled}
        onRemoveMedia={onRemoveMedia}
        onDelete={onDelete}
      />

      <input
        ref={mediaInput}
        id={`novelty-media-${event.id}`}
        type="file"
        accept={NOVELTY_MEDIA_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        aria-describedby={`novelty-media-help-${event.id}`}
        disabled={busy}
        onClick={(changeEvent) => {
          changeEvent.currentTarget.value = ""
        }}
        onChange={(changeEvent) => {
          const file = changeEvent.target.files?.[0]
          if (file) onReplaceMedia(file)
        }}
      />
    </div>
  )
}
