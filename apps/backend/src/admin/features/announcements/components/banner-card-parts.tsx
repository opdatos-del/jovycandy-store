import { PencilSquare, Photo } from "@medusajs/icons"
import { Button, DropdownMenu, Text } from "@medusajs/ui"
import {
  FREQUENCY_LABEL,
  ROTATION_DEFAULT,
  formatDate,
  type Banner,
  type Status,
} from "../types"

export function BannerCardPreview({
  imageUrl,
  title,
  mediaFileId,
}: {
  imageUrl: string | null
  title: string
  mediaFileId: string | null
}) {
  return (
    <div className="relative mb-3 aspect-[16/9] overflow-hidden rounded bg-ui-bg-subtle">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={`Vista previa de ${title}`}
          className="h-full w-full object-contain"
          loading="lazy"
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-1 p-4 text-center">
          <Photo aria-hidden className="text-ui-fg-muted h-6 w-6" />
          <Text size="xsmall" className="text-ui-fg-subtle">
            {mediaFileId ? "Imagen no disponible" : "Sin imagen"}
          </Text>
        </div>
      )}
    </div>
  )
}

export function BannerCardDetails({ banner }: { banner: Banner }) {
  return (
    <details className="jovy-card-details">
      <summary className="text-ui-fg-subtle w-fit cursor-pointer text-xs">Detalles</summary>
      <dl className="text-ui-fg-subtle mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <div className="col-span-2">
          <dt className="inline">Duración: </dt>
          <dd className="inline font-medium">{banner.rotation_seconds ?? ROTATION_DEFAULT} s</dd>
        </div>
        {banner.slot === "promo" && (
          <div className="col-span-2">
            <dt className="inline">Frecuencia: </dt>
            <dd className="inline font-medium">{FREQUENCY_LABEL[banner.frequency]}</dd>
          </div>
        )}
        <div className="col-span-2">
          <dt className="inline">Ventana: </dt>
          <dd className="inline font-medium">
            {formatDate(banner.starts_at)} → {formatDate(banner.ends_at)}
          </dd>
        </div>
        {banner.cta_url && (
          <div className="col-span-2 min-w-0">
            <dt className="inline">CTA: </dt>
            <dd className="inline truncate font-mono">{banner.cta_url}</dd>
          </div>
        )}
        {banner.slot === "promo" && (
          <div>
            <dt className="inline">Auto-apertura: </dt>
            <dd className="inline font-medium">{banner.auto_open ? "Sí" : "No"}</dd>
          </div>
        )}
        <div>
          <dt className="inline">Estado: </dt>
          <dd className="inline font-medium">{banner.enabled ? "Habilitado" : "Deshabilitado"}</dd>
        </div>
      </dl>
    </details>
  )
}

type BannerCardPrimaryActionsProps = {
  banner: Banner
  title: string
  busy: boolean
  reordering: boolean
  canUpdate: boolean
  canPublish: boolean
  onEdit: (banner: Banner) => void
  onChangeStatus: (banner: Banner, next: Status) => void
}

function BannerCardPrimaryActions({
  banner,
  title,
  busy,
  reordering,
  canUpdate,
  canPublish,
  onEdit,
  onChangeStatus,
}: BannerCardPrimaryActionsProps) {
  return (
    <>
      {canUpdate && (
        <Button
          size="small"
          variant="secondary"
          aria-label={`Editar ${title}`}
          onClick={() => onEdit(banner)}
          disabled={busy || reordering}
        >
          <PencilSquare />
          Editar
        </Button>
      )}

      {canPublish && (banner.status === "published" ? (
        <Button
          size="small"
          variant="secondary"
          aria-label={`Despublicar ${title}`}
          isLoading={busy}
          disabled={busy || reordering}
          onClick={() => onChangeStatus(banner, "draft")}
        >
          Despublicar
        </Button>
      ) : (
        <Button
          size="small"
          variant="secondary"
          aria-label={`Publicar ${title}`}
          isLoading={busy}
          disabled={busy || reordering || banner.status === "archived"}
          onClick={() => onChangeStatus(banner, "published")}
        >
          Publicar
        </Button>
      ))}
    </>
  )
}

type BannerCardMoreMenuProps = {
  banner: Banner
  title: string
  busy: boolean
  reordering: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  canUpdate: boolean
  canDelete: boolean
  canArchive: boolean
  onChangeStatus: (banner: Banner, next: Status) => void
  onMove: (banner: Banner, direction: -1 | 1) => void
  onRemove: (banner: Banner) => void
}

function BannerCardMoreMenu({
  banner,
  title,
  busy,
  reordering,
  canMoveUp,
  canMoveDown,
  canUpdate,
  canDelete,
  canArchive,
  onChangeStatus,
  onMove,
  onRemove,
}: BannerCardMoreMenuProps) {
  if (!(canUpdate || canDelete || canArchive)) return null

  return (
    <DropdownMenu>
        <DropdownMenu.Trigger asChild>
          <Button
            size="small"
            variant="secondary"
            aria-label={`Más acciones para ${title}`}
            data-testid={`banner-actions-${banner.id}`}
            disabled={busy || reordering}
          >
            Más
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="end">
          {canArchive && (
            <DropdownMenu.Item
              aria-label={`Archivar ${title}`}
              disabled={busy || reordering || banner.status === "archived"}
              onSelect={() => onChangeStatus(banner, "archived")}
            >
              Archivar
            </DropdownMenu.Item>
          )}
          {canUpdate && (
            <>
              <DropdownMenu.Item
                aria-label={`Subir ${title}`}
                disabled={busy || reordering || !canMoveUp}
                onSelect={() => onMove(banner, -1)}
              >
                Subir
              </DropdownMenu.Item>
              <DropdownMenu.Item
                aria-label={`Bajar ${title}`}
                disabled={busy || reordering || !canMoveDown}
                onSelect={() => onMove(banner, 1)}
              >
                Bajar
              </DropdownMenu.Item>
            </>
          )}
          {canDelete && (
            <>
              <DropdownMenu.Separator />
              <DropdownMenu.Item
                className="text-ui-fg-error"
                aria-label={`Eliminar ${title}`}
                disabled={busy || reordering}
                onSelect={() => onRemove(banner)}
              >
                Eliminar
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu>
  )
}

type BannerCardActionsProps = BannerCardPrimaryActionsProps &
  Omit<BannerCardMoreMenuProps, "title" | "busy" | "reordering" | "canUpdate">

export function BannerCardActions({
  banner,
  title,
  busy,
  reordering,
  canMoveUp,
  canMoveDown,
  canUpdate,
  canDelete,
  canPublish,
  canArchive,
  onEdit,
  onChangeStatus,
  onMove,
  onRemove,
}: BannerCardActionsProps) {
  return (
    <div className="jovy-actions jovy-actions--end-danger mt-auto flex flex-wrap gap-2 border-t border-ui-border-base pt-3">
      <BannerCardPrimaryActions
        banner={banner}
        title={title}
        busy={busy}
        reordering={reordering}
        canUpdate={canUpdate}
        canPublish={canPublish}
        onEdit={onEdit}
        onChangeStatus={onChangeStatus}
      />
      <BannerCardMoreMenu
        banner={banner}
        title={title}
        busy={busy}
        reordering={reordering}
        canMoveUp={canMoveUp}
        canMoveDown={canMoveDown}
        canUpdate={canUpdate}
        canDelete={canDelete}
        canArchive={canArchive}
        onChangeStatus={onChangeStatus}
        onMove={onMove}
        onRemove={onRemove}
      />
    </div>
  )
}
