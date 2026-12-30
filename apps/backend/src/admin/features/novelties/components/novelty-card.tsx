import { Badge, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { STATUS_META, type NoveltyEvent, type NoveltyMediaType } from "../model"
import {
  NoveltyCardActions,
  NoveltyCardDetails,
  NoveltyCardPreview,
  toNumber,
} from "./novelty-card-parts"

type Props = {
  event: NoveltyEvent
  /** Posición real en la Store (prioridad y orden), no la posición filtrada. */
  position: number
  store: { visible: boolean; reason: string }
  canMoveUp: boolean
  canMoveDown: boolean
  filtersActive: boolean
  busy: boolean
  highlighted: boolean
  onEdit: () => void
  onMove: (direction: -1 | 1) => void
  onSaveOrder: (order: { priority: number; sort_order: number }) => void
  onToggleEnabled: () => void
  onPublish: () => void
  onArchive: () => void
  onDelete: () => void
  onReplaceMedia: (file: File) => void
  onRemoveMedia: () => void
  canUpdate: boolean
  canDelete: boolean
  canPublish: boolean
  canArchive: boolean
}

/** Etiquetas legibles del medio; el valor crudo de la API no se muestra al editor. */
const MEDIA_TITLE: Record<NoveltyMediaType, string> = {
  image: "Imagen",
  gif: "GIF",
  video: "Vídeo",
}

export const NoveltyCard = ({
  event,
  position,
  store,
  canMoveUp,
  canMoveDown,
  filtersActive,
  busy,
  highlighted,
  onEdit,
  onMove,
  onSaveOrder,
  onToggleEnabled,
  onPublish,
  onArchive,
  onDelete,
  onReplaceMedia,
  onRemoveMedia,
  canUpdate,
  canDelete,
  canPublish,
  canArchive,
}: Props) => {
  const [priority, setPriority] = useState(String(event.priority))
  const [sortOrder, setSortOrder] = useState(String(event.sort_order))
  const titleId = `novelty-title-${event.id}`
  const status = STATUS_META[event.status]
  const mediaLabel = event.media_type ? MEDIA_TITLE[event.media_type] : "Sin medio"
  const orderDirty =
    toNumber(priority, event.priority) !== event.priority ||
    toNumber(sortOrder, event.sort_order) !== event.sort_order
  const moveHint = filtersActive
    ? "El reordenamiento se desactiva mientras hay búsqueda o filtros activos."
    : "Las flechas sólo mueven dentro del mismo grupo de prioridad."

  useEffect(() => {
    setPriority(String(event.priority))
    setSortOrder(String(event.sort_order))
  }, [event.id, event.priority, event.sort_order])

  return (
    <article
      data-testid={`novelty-card-${event.id}`}
      aria-labelledby={titleId}
      className={`jovy-container bg-ui-bg-base flex min-w-0 flex-col rounded-md border p-3 shadow-elevation-card-rest transition-shadow ${
        highlighted ? "border-ui-border-interactive ring-ui-border-interactive ring-2" : "border-ui-border-base"
      }`}
    >
      <NoveltyCardPreview event={event} position={position} mediaLabel={mediaLabel} />

      <div className="flex min-w-0 flex-1 flex-col gap-y-2">
        <div className="min-w-0">
          <h3 id={titleId} className="truncate text-base leading-snug font-medium">
            {event.title}
          </h3>
          <Text size="xsmall" className="text-ui-fg-subtle truncate">
            {event.title_en || "Sin título EN"}
          </Text>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <Badge size="2xsmall" color={status.color}>
            {status.label}
          </Badge>
          <Badge data-testid={`novelty-store-state-${event.id}`} size="2xsmall" color={store.visible ? "green" : "grey"}>
            {store.visible ? "En Store" : "Fuera de Store"}
          </Badge>
        </div>

        {/* El motivo sólo ocupa espacio cuando explica una ausencia; si la novedad
            está publicada, ese mismo dato vive plegado en «Detalles». */}
        {!store.visible && (
          <Text size="xsmall" className="text-ui-fg-subtle">
            {store.reason}
          </Text>
        )}

        <NoveltyCardDetails
          event={event}
          store={store}
          priority={priority}
          sortOrder={sortOrder}
          orderDirty={orderDirty}
          busy={busy}
          canUpdate={canUpdate}
          onPriorityChange={setPriority}
          onSortOrderChange={setSortOrder}
          onSaveOrder={onSaveOrder}
        />

        <NoveltyCardActions
          event={event}
          busy={busy}
          moveHint={moveHint}
          canMoveUp={canMoveUp}
          canMoveDown={canMoveDown}
          canUpdate={canUpdate}
          canDelete={canDelete}
          canPublish={canPublish}
          canArchive={canArchive}
          onEdit={onEdit}
          onMove={onMove}
          onPublish={onPublish}
          onArchive={onArchive}
          onToggleEnabled={onToggleEnabled}
          onDelete={onDelete}
          onReplaceMedia={onReplaceMedia}
          onRemoveMedia={onRemoveMedia}
        />
      </div>
    </article>
  )
}
