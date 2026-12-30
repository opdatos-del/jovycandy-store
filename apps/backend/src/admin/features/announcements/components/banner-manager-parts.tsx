import { MagnifyingGlass, Photo, PlusMini } from "@medusajs/icons"
import { Badge, Button, Container, Heading, Input, Skeleton, Text } from "@medusajs/ui"
import {
  labelClass,
  selectClass,
  windowState,
  type Banner,
  type SlotFilter,
  type Status,
  type StatusFilter,
} from "../types"
import { BannerCard } from "./banner-card"
import type { BannerStats } from "./banner-manager-model"

type BannerManagerHeaderProps = {
  heading: string
  headingLevel: "h1" | "h2" | "h3"
  showDescription: boolean
  loadError: string | null
  loading: boolean
  canCreate: boolean
  onRefresh: () => void
  onCreate: () => void
}

export function BannerManagerHeader({
  heading,
  headingLevel,
  showDescription,
  loadError,
  loading,
  canCreate,
  onRefresh,
  onCreate,
}: BannerManagerHeaderProps) {
  const headerActions = (
    <>
      <Button size="small" variant="secondary" onClick={onRefresh} isLoading={loading}>
        Actualizar
      </Button>
      {canCreate && (
        <Button size="small" onClick={onCreate}>
          <PlusMini />
          Nuevo banner
        </Button>
      )}
    </>
  )

  return heading.trim() !== "" || showDescription ? (
    <Container className="p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {/* El anfitrión puede ocultar el título (`heading=""`) cuando su sección ya titula el bloque. */}
          {heading.trim() !== "" && <Heading level={headingLevel}>{heading}</Heading>}
          {showDescription && (
            <Text size="small" className="text-ui-fg-subtle mt-1">
              Dos tipos de anuncio: el banner fijo bajo el logo y el modal de entrada. La
              frecuencia y la apertura automática solo aplican al modal.
            </Text>
          )}
        </div>
        <div className="flex flex-wrap gap-2">{headerActions}</div>
      </div>
      {loadError && (
        <p role="alert" className="text-ui-fg-error mt-3 text-sm">
          {loadError}
        </p>
      )}
    </Container>
  ) : (
    // Sin título ni descripción (modo embebido) el `Container` quedaría vacío:
    // las acciones pasan a una fila compacta justo encima de los filtros.
    <>
      {loadError && (
        <p role="alert" className="text-ui-fg-error text-sm">
          {loadError}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">{headerActions}</div>
    </>
  )
}

type BannerManagerFiltersProps = {
  query: string
  onQueryChange: (value: string) => void
  showSlotFilter: boolean
  slotFilter: SlotFilter
  onSlotFilterChange: (value: SlotFilter) => void
  statusFilter: StatusFilter
  onStatusFilterChange: (value: StatusFilter) => void
  filtersActive: boolean
  onClearFilters: () => void
  showStats: boolean
  stats: BannerStats
  visibleCount: number
  totalCount: number
  showDescription: boolean
}

export function BannerManagerFilters({
  query,
  onQueryChange,
  showSlotFilter,
  slotFilter,
  onSlotFilterChange,
  statusFilter,
  onStatusFilterChange,
  filtersActive,
  onClearFilters,
  showStats,
  stats,
  visibleCount,
  totalCount,
  showDescription,
}: BannerManagerFiltersProps) {
  return (
    <Container className="p-4 sm:p-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-56 flex-1 flex-col gap-y-1">
          <label htmlFor="banner-search" className={labelClass}>
            Buscar banners
          </label>
          <div className="relative">
            <MagnifyingGlass
              aria-hidden
              className="text-ui-fg-muted pointer-events-none absolute left-2.5 top-2.5 h-4 w-4"
            />
            <Input
              id="banner-search"
              value={query}
              className="pl-8"
              placeholder="Título, texto alternativo, CTA o id"
              onChange={(event) => onQueryChange(event.target.value)}
            />
          </div>
        </div>

        {showSlotFilter && (
          <div className="flex flex-col gap-y-1">
            <label htmlFor="banner-slot-filter" className={labelClass}>
              ¿Dónde aparece?
            </label>
            <select
              id="banner-slot-filter"
              aria-label="¿Dónde aparece?"
              className={selectClass}
              value={slotFilter}
              onChange={(event) => onSlotFilterChange(event.target.value as SlotFilter)}
            >
              <option value="all">Todos</option>
              <option value="hint">Bajo el logo</option>
              <option value="promo">Modal de entrada</option>
            </select>
          </div>
        )}

        <div className="flex flex-col gap-y-1">
          <label htmlFor="banner-status-filter" className={labelClass}>
            Filtro por estado
          </label>
          <select
            id="banner-status-filter"
            aria-label="Filtro por estado"
            className={selectClass}
            value={statusFilter}
            onChange={(event) => onStatusFilterChange(event.target.value as StatusFilter)}
          >
            <option value="all">Todos los estados</option>
            <option value="draft">Borrador</option>
            <option value="published">Publicado</option>
            <option value="archived">Archivado</option>
          </select>
        </div>

        {filtersActive && (
          <Button size="small" variant="secondary" onClick={onClearFilters}>
            Limpiar filtros
          </Button>
        )}
      </div>

      <Text size="xsmall" className="text-ui-fg-subtle mt-3">
        Subir/Bajar reordena la vista; si cambia de prioridad, se intercambian las prioridades.
      </Text>

      {showStats && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge size="small" color="grey" data-testid="banner-stat-total">
            Total {stats.total}
          </Badge>
          <Badge size="small" color="green" data-testid="banner-stat-published">
            Publicados {stats.published}
          </Badge>
          <Badge size="small" color="blue" data-testid="banner-stat-active">
            Activos ahora {stats.active}
          </Badge>
          <Badge size="small" color="purple" data-testid="banner-stat-scheduled">
            Programados {stats.scheduled}
          </Badge>
          <Text size="xsmall" className="text-ui-fg-subtle">
            {filtersActive ? `${visibleCount} de ${totalCount} visibles` : "Sin filtros activos"}
          </Text>
        </div>
      )}

      {showDescription && (
        <Text size="xsmall" className="text-ui-fg-subtle mt-2">
          La prioridad más alta se muestra primero en el storefront. Subir/Bajar mueve el banner
          dentro de la vista; si el banner de al lado tiene otra prioridad, se intercambian.
        </Text>
      )}
    </Container>
  )
}

type BannerManagerListProps = {
  items: Banner[]
  filtered: Banner[]
  loading: boolean
  listHeadingLevel: "h2" | "h3"
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
  canPublish: boolean
  canArchive: boolean
  busyId: string | null
  reordering: boolean
  mediaUrls: Record<string, string | null>
  now: number
  onCreate: () => void
  onEdit: (banner: Banner) => void
  onChangeStatus: (banner: Banner, status: Status) => void
  onMove: (banner: Banner, direction: -1 | 1) => void
  onRemove: (banner: Banner) => void
  onClearFilters: () => void
}

export function BannerManagerList({
  items,
  filtered,
  loading,
  listHeadingLevel,
  canCreate,
  canUpdate,
  canDelete,
  canPublish,
  canArchive,
  busyId,
  reordering,
  mediaUrls,
  now,
  onCreate,
  onEdit,
  onChangeStatus,
  onMove,
  onRemove,
  onClearFilters,
}: BannerManagerListProps) {
  return (
    <Container className="p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={listHeadingLevel}>Banners</Heading>
        {!loading && (
          <Text size="small" className="text-ui-fg-subtle">
            {filtered.length} de {items.length}
          </Text>
        )}
      </div>

      {loading ? (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status">
          <span className="sr-only">Cargando banners…</span>
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="border-ui-border-base bg-ui-bg-base flex flex-col gap-y-3 rounded-lg border p-3"
            >
              <Skeleton className="aspect-[16/10] w-full rounded-md" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="border-ui-border-base mt-4 rounded-lg border border-dashed p-8 text-center">
          <Photo aria-hidden className="text-ui-fg-muted mx-auto h-8 w-8" />
          <Text className="mt-3">Aún no hay banners.</Text>
          <Text size="small" className="text-ui-fg-subtle mt-1">
            Crea el primero para el modal de entrada o para el banner bajo el logo.
          </Text>
          <Button className="mt-4" size="small" onClick={onCreate} disabled={!canCreate}>
            Crear el primer banner
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="border-ui-border-base mt-4 rounded-lg border border-dashed p-8 text-center">
          <Text>No hay banners con estos filtros.</Text>
          <Button className="mt-4" size="small" variant="secondary" onClick={onClearFilters}>
            Limpiar filtros
          </Button>
        </div>
      ) : (
        <ul
          className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="Banners"
        >
          {filtered.map((banner) => {
            const state = windowState(banner, now)
            const imageUrl = banner.media_file_id ? mediaUrls[banner.media_file_id] : null
            const position = filtered.findIndex((item) => item.id === banner.id)

            return (
              <BannerCard
                key={banner.id}
                banner={banner}
                imageUrl={imageUrl}
                state={state}
                busy={busyId === banner.id}
                reordering={reordering}
                canMoveUp={position > 0}
                canMoveDown={position >= 0 && position < filtered.length - 1}
                onEdit={onEdit}
                onChangeStatus={onChangeStatus}
                onMove={onMove}
                onRemove={onRemove}
                canUpdate={canUpdate}
                canDelete={canDelete}
                canPublish={canPublish}
                canArchive={canArchive}
              />
            )
          })}
        </ul>
      )}
    </Container>
  )
}
