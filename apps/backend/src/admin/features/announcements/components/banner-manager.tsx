import { toast, usePrompt } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { errorMessage } from "@admin/shared/lib/admin-api"
import {
  bannerPayload,
  changeBannerStatus,
  createBanner,
  deleteBanner,
  fetchBannerMediaUrl,
  fetchBanners,
  reorderBanners,
  updateBanner,
} from "../api"
import {
  initialSlotFilter,
  priorityLabel,
  type Banner,
  type BannerDraft,
  type Slot,
  type SlotFilter,
  type Status,
  type StatusFilter,
} from "../types"
import { BannerForm } from "./banner-form"
import {
  bannerFiltersActive,
  bannerFormSlot,
  bannerStats,
  filterBanners,
  pinnedSlotFilter,
} from "./banner-manager-model"
import {
  BannerManagerFilters,
  BannerManagerHeader,
  BannerManagerList,
} from "./banner-manager-parts"
import { useJovyPermissions } from "@admin/shared/hooks/use-jovy-permissions"

/**
 * Administración de los anuncios de portada: `promo` es el modal de entrada y
 * `hint` el banner fijo bajo el logo. Es el único CRUD de los dos tipos: Anuncios
 * de portada monta este mismo componente y Marketing ya no lo embebe.
 * Reutiliza los endpoints existentes `/admin/jovy/marketing/banners`: no hay
 * endpoints nuevos.
 *
 * Diferencia pendiente con el administrador histórico: el recorte interactivo
 * (`crop_zoom`, `crop_offset_x`, `crop_offset_y`, `original_src`) no existe en
 * el backend de Medusa. Solo se persiste `media_file_id`; la imagen se sube ya
 * recortada y la UI lo declara explícitamente, sin simular el ajuste.
 */

export type BannerManagerProps = {
  initialSlot?: Slot
  headingLevel?: "h1" | "h2" | "h3"
  heading?: string
  /** Slot preseleccionado en el filtro; sin él la URL decide y por defecto se ven todos. */
  defaultSlotFilter?: SlotFilter
  /**
   * Copia explicativa del gestor (descripción de slots y nota de prioridad).
   * El anfitrión embebido la oculta cuando su propia sección ya explica el bloque.
   */
  showDescription?: boolean
  /**
   * Muestra el selector «¿Dónde aparece?». Al ocultarlo el listado queda fijado
   * al slot de `defaultSlotFilter`.
   */
  showSlotFilter?: boolean
  /** Oculta las insignias de conteo (`banner-stat-*`) en modo embebido. */
  showStats?: boolean
  /** Nivel del título interno del listado para no competir con el `h2` del anfitrión. */
  listHeadingLevel?: "h2" | "h3"
  /** Se invoca después de crear, editar, publicar, archivar, reordenar o eliminar. */
  onBannersChange?: () => void
}

export const BannerManager = ({
  initialSlot = "promo",
  headingLevel = "h1",
  heading = "Banners y anuncios",
  defaultSlotFilter,
  showDescription = true,
  showSlotFilter = true,
  showStats = true,
  listHeadingLevel = "h2",
  onBannersChange,
}: BannerManagerProps = {}) => {
  const prompt = usePrompt()
  const permissions = useJovyPermissions()
  const canCreate = permissions.can("jovy_announcements", "create")
  const canUpdate = permissions.can("jovy_announcements", "update")
  const canDelete = permissions.can("jovy_announcements", "delete")
  const canPublish = permissions.can("jovy_announcements", "publish")
  const canArchive = permissions.can("jovy_announcements", "archive")
  const [items, setItems] = useState<Banner[]>([])
  const [mediaUrls, setMediaUrls] = useState<Record<string, string | null>>({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [view, setView] = useState<"list" | "form">("list")
  const [editing, setEditing] = useState<Banner | null>(null)
  const [formVersion, setFormVersion] = useState(0)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [reordering, setReordering] = useState(false)
  const [query, setQuery] = useState("")
  const [slotFilter, setSlotFilter] = useState<SlotFilter>(() => defaultSlotFilter ?? initialSlotFilter())
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const resolveMedia = useCallback(async (banners: Banner[]) => {
    const ids = Array.from(
      new Set(banners.map((banner) => banner.media_file_id).filter((id): id is string => Boolean(id))),
    )
    if (ids.length === 0) return

    const resolved = await Promise.all(
      ids.map(async (id) => {
        try {
          const url = await fetchBannerMediaUrl(id)
          return [id, url] as const
        } catch {
          return [id, null] as const
        }
      }),
    )
    setMediaUrls((current) => ({ ...current, ...Object.fromEntries(resolved) }))
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const banners = await fetchBanners()
      setItems(banners)
      setLoadError(null)
      void resolveMedia(banners)
    } catch (error) {
      setLoadError(errorMessage(error, "No fue posible cargar los banners."))
    } finally {
      setLoading(false)
    }
  }, [resolveMedia])

  useEffect(() => {
    void load()
  }, [load])

  const startCreate = () => {
    setEditing(null)
    setFormError(null)
    setFormVersion((version) => version + 1)
    setView("form")
  }

  const startEdit = (banner: Banner) => {
    setEditing(banner)
    setFormError(null)
    setFormVersion((version) => version + 1)
    setView("form")
  }

  const returnToList = () => {
    setEditing(null)
    setFormError(null)
    setView("list")
  }

  const save = async (draft: BannerDraft) => {
    setSaving(true)
    setFormError(null)
    try {
      await (editing ? updateBanner(editing.id, bannerPayload(draft)) : createBanner(draft))

      toast.success(editing ? "Banner actualizado." : "Banner creado.")
      returnToList()
      await load()
      onBannersChange?.()
    } catch (error) {
      setFormError(errorMessage(error, "No se pudo guardar el banner."))
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async (banner: Banner, next: Status) => {
    const actionLabel =
      next === "published" ? "Publicar" : next === "archived" ? "Archivar" : "Despublicar"
    const confirmed = await prompt({
      variant: next === "archived" ? "danger" : "confirmation",
      title: `${actionLabel} banner`,
      description:
        next === "published"
          ? `«${banner.translations.es.title}» pasará a publicado. Solo se mostrará en Store si está habilitado y dentro de su ventana de fechas.`
          : next === "archived"
            ? `«${banner.translations.es.title}» quedará archivado y dejará de mostrarse en Store.`
            : `«${banner.translations.es.title}» volverá a borrador y dejará de mostrarse en Store.`,
      confirmText: `${actionLabel} banner`,
      cancelText: "Cancelar",
    })
    if (!confirmed) return

    setBusyId(banner.id)
    try {
      await changeBannerStatus(banner.id, next)
      toast.success(
        next === "published"
          ? "Banner publicado."
          : next === "archived"
            ? "Banner archivado."
            : "Banner despublicado.",
      )
      await load()
      onBannersChange?.()
    } catch (error) {
      toast.error(errorMessage(error, "No se pudo actualizar el estado del banner."))
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (banner: Banner) => {
    const confirmed = await prompt({
      variant: "danger",
      title: "Eliminar banner",
      description: `Se eliminará definitivamente «${banner.translations.es.title}». El archivo de imagen queda en el File Module porque no existe endpoint de borrado de medios.`,
      confirmText: "Eliminar banner",
      cancelText: "Cancelar",
    })
    if (!confirmed) return

    setBusyId(banner.id)
    try {
      await deleteBanner(banner.id)
      toast.success("Banner eliminado.")
      await load()
      onBannersChange?.()
    } catch (error) {
      toast.error(errorMessage(error, "No se pudo eliminar el banner."))
    } finally {
      setBusyId(null)
    }
  }

  const term = query.trim().toLowerCase()
  const filtered = useMemo(
    () => filterBanners(items, slotFilter, statusFilter, term),
    [items, slotFilter, statusFilter, term],
  )

  /**
   * Mueve el banner dentro de la vista filtrada. Con la misma prioridad alcanza
   * con reordenar `sort_order`, pero la prioridad manda sobre él, así que mover
   * un banner sobre otro de prioridad distinta exige intercambiar prioridades;
   * el prompt lo declara antes de mutar nada.
   */
  const move = async (banner: Banner, direction: -1 | 1) => {
    const position = filtered.findIndex((item) => item.id === banner.id)
    const target = position + direction
    if (reordering || position < 0 || target < 0 || target >= filtered.length) return
    const destination = filtered[target]

    if (destination.priority !== banner.priority) {
      const confirmed = await prompt({
        variant: "confirmation",
        title: "Intercambiar prioridades",
        description: `«${banner.translations.es.title}» pasará a prioridad ${priorityLabel(destination.priority)} y «${destination.translations.es.title}» a ${priorityLabel(banner.priority)}. La prioridad manda sobre el orden de la vista, así que se intercambian para que el movimiento se note.`,
        confirmText: "Intercambiar prioridades",
        cancelText: "Cancelar",
      })
      if (!confirmed) return

      setReordering(true)
      try {
        await updateBanner(banner.id, { priority: destination.priority })
        await updateBanner(destination.id, { priority: banner.priority })
        toast.success("Prioridades intercambiadas y orden actualizado.")
        onBannersChange?.()
      } catch (error) {
        toast.error(errorMessage(error, "No se pudo intercambiar la prioridad de los banners."))
      } finally {
        // El primer PUT pudo aplicarse antes del fallo: recargar deja la vista
        // igual que el estado guardado en ambos casos.
        await load()
        setReordering(false)
      }
      return
    }

    // Solo se mueve la subsecuencia visible: los banners ocultos por los filtros
    // conservan su sitio en el array global que se envía al endpoint.
    const visibleIds = filtered.map((item) => item.id)
    ;[visibleIds[position], visibleIds[target]] = [visibleIds[target], visibleIds[position]]
    const visibleSet = new Set(visibleIds)
    let nextVisible = 0
    const ids = items.map((item) =>
      visibleSet.has(item.id) ? visibleIds[nextVisible++] : item.id,
    )

    setReordering(true)
    try {
      await reorderBanners(ids)
      toast.success("Orden de banners actualizado.")
      await load()
      onBannersChange?.()
    } catch (error) {
      toast.error(errorMessage(error, "No se pudo reordenar los banners."))
    } finally {
      setReordering(false)
    }
  }

  const now = Date.now()
  const stats = useMemo(() => bannerStats(items), [items])

  const pinnedSlot = pinnedSlotFilter(showSlotFilter, defaultSlotFilter)
  const filtersActive = bannerFiltersActive(showSlotFilter, slotFilter, statusFilter, term)
  const clearFilters = () => {
    setQuery("")
    setSlotFilter(pinnedSlot)
    setStatusFilter("all")
  }

  if (view === "form") {
    return (
      <BannerForm
        key={`${editing?.id ?? "new"}-${formVersion}`}
        initial={editing}
        defaultSlot={bannerFormSlot(slotFilter, initialSlot)}
        saving={saving}
        error={formError}
        onCancel={returnToList}
        onSubmit={(draft) => void save(draft)}
      />
    )
  }

  return (
    <div className="flex flex-col gap-y-4" data-testid="banner-manager">
      <BannerManagerHeader
        heading={heading}
        headingLevel={headingLevel}
        showDescription={showDescription}
        loadError={loadError}
        loading={loading}
        canCreate={canCreate}
        onRefresh={() => void load()}
        onCreate={startCreate}
      />

      <BannerManagerFilters
        query={query}
        onQueryChange={setQuery}
        showSlotFilter={showSlotFilter}
        slotFilter={slotFilter}
        onSlotFilterChange={setSlotFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        filtersActive={filtersActive}
        onClearFilters={clearFilters}
        showStats={showStats}
        stats={stats}
        visibleCount={filtered.length}
        totalCount={items.length}
        showDescription={showDescription}
      />

      <BannerManagerList
        items={items}
        filtered={filtered}
        loading={loading}
        listHeadingLevel={listHeadingLevel}
        canCreate={canCreate}
        canUpdate={canUpdate}
        canDelete={canDelete}
        canPublish={canPublish}
        canArchive={canArchive}
        busyId={busyId}
        reordering={reordering}
        mediaUrls={mediaUrls}
        now={now}
        onCreate={startCreate}
        onEdit={startEdit}
        onChangeStatus={(item, next) => void changeStatus(item, next)}
        onMove={(item, direction) => void move(item, direction)}
        onRemove={(item) => void remove(item)}
        onClearFilters={clearFilters}
      />
    </div>
  )
}
