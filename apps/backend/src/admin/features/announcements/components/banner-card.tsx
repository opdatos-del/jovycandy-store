import { Badge, Text } from "@medusajs/ui"
import {
  SLOT_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  WINDOW_COLOR,
  WINDOW_LABEL,
  priorityLabel,
  vigenciaLabel,
  type Banner,
  type Status,
  type WindowState,
} from "../types"
import { BannerCardActions, BannerCardDetails, BannerCardPreview } from "./banner-card-parts"

export type BannerCardProps = {
  banner: Banner
  imageUrl: string | null
  state: WindowState
  busy: boolean
  reordering: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onEdit: (banner: Banner) => void
  onChangeStatus: (banner: Banner, next: Status) => void
  onMove: (banner: Banner, direction: -1 | 1) => void
  onRemove: (banner: Banner) => void
  canUpdate: boolean
  canDelete: boolean
  canPublish: boolean
  canArchive: boolean
}

/** Tarjeta del listado: vista previa, insignias, vigencia, detalles y acciones. */
export const BannerCard = ({
  banner,
  imageUrl,
  state,
  busy,
  reordering,
  canMoveUp,
  canMoveDown,
  onEdit,
  onChangeStatus,
  onMove,
  onRemove,
  canUpdate,
  canDelete,
  canPublish,
  canArchive,
}: BannerCardProps) => {
  const title = banner.translations.es.title

  return (
    <li
      data-testid={`banner-card-${banner.id}`}
      className="jovy-container flex min-w-0 flex-col rounded-md border border-ui-border-base bg-ui-bg-base p-3 shadow-elevation-card-rest"
    >
      <BannerCardPreview
        imageUrl={imageUrl}
        title={title}
        mediaFileId={banner.media_file_id}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-y-2">
        <div className="flex flex-wrap gap-1.5">
          <Badge color={banner.slot === "promo" ? "purple" : "blue"}>{SLOT_LABEL[banner.slot]}</Badge>
          <Badge color={STATUS_COLOR[banner.status]}>{STATUS_LABEL[banner.status]}</Badge>
          <Badge color={WINDOW_COLOR[state]} data-testid={`banner-window-${banner.id}`}>
            {WINDOW_LABEL[state]}
          </Badge>
        </div>

        <div className="min-w-0">
          <h3 className="truncate font-medium">{title || "Sin título"}</h3>
          <Text size="xsmall" className="text-ui-fg-subtle line-clamp-1">
            {banner.translations.en.title || "Sin título EN"}
          </Text>
        </div>

        {banner.translations.es.description && (
          <Text size="small" className="text-ui-fg-subtle line-clamp-2">
            {banner.translations.es.description}
          </Text>
        )}

        <Text size="xsmall" className="text-ui-fg-subtle">
          {`Prioridad ${banner.priority} (${priorityLabel(banner.priority)}) · Orden ${banner.sort_order} · ${vigenciaLabel(banner)}`}
        </Text>

        <BannerCardDetails banner={banner} />

        <BannerCardActions
          banner={banner}
          title={title}
          busy={busy}
          reordering={reordering}
          canMoveUp={canMoveUp}
          canMoveDown={canMoveDown}
          canUpdate={canUpdate}
          canDelete={canDelete}
          canPublish={canPublish}
          canArchive={canArchive}
          onEdit={onEdit}
          onChangeStatus={onChangeStatus}
          onMove={onMove}
          onRemove={onRemove}
        />
      </div>
    </li>
  )
}
