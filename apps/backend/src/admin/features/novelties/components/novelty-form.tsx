import { Badge } from "@medusajs/ui"
import { useRef } from "react"
import { AdminDialog } from "@admin/shared/components/admin-dialog"
import {
  STATUS_META,
  publishIssues,
  type NoveltyDraft,
  type NoveltyEvent,
} from "../model"
import type { EventType } from "../types"
import {
  NoveltyContentSection,
  NoveltyFormError,
  NoveltyFormFooter,
  NoveltyMediaSection,
  NoveltyPublishSection,
} from "./novelty-form-parts"

type Props = {
  draft: NoveltyDraft
  editing: NoveltyEvent | null
  eventTypes: EventType[]
  uploading: boolean
  saving: boolean
  error: string | null
  onChange: (patch: Partial<NoveltyDraft>) => void
  onUpload: (file: File) => void
  onRemoveMedia: () => void
  onSave: () => void
  onCancel: () => void
}

/**
 * Editor de Novedades como diálogo modal: se monta sobre el listado en un
 * portal, atrapa el foco, cierra con Escape y bloquea el scroll del documento.
 * Evita el salto al inicio de la página que provocaba el formulario inline y
 * concentra el llenado en una sola ventana con scroll interno y pie fijo.
 */
export const NoveltyForm = ({
  draft,
  editing,
  eventTypes,
  uploading,
  saving,
  error,
  onChange,
  onUpload,
  onRemoveMedia,
  onSave,
  onCancel,
}: Props) => {
  const titleRef = useRef<HTMLInputElement>(null)

  const issues = draft.status === "published" ? publishIssues(draft) : []
  const titleId = "novelty-editor-title"

  return (
    <AdminDialog
      title={editing ? "Editar novedad" : "Nueva novedad"}
      titleId={titleId}
      description="Misma entidad que Eventos Jovy. Aquí se administran la multimedia, la vigencia, el orden y la visibilidad del carrusel; el contenido largo se edita en Eventos."
      titleAdornment={
        <Badge color={STATUS_META[draft.status].color}>{STATUS_META[draft.status].label}</Badge>
      }
      onClose={onCancel}
      closeDisabled={saving}
      initialFocusRef={titleRef}
      width="xl"
      panelId="novelty-editor"
      backdropTestId="novelty-editor-backdrop"
      footer={<NoveltyFormFooter editing={editing} saving={saving} onCancel={onCancel} />}
    >
      <form
        id="novelty-form"
        data-testid="novelty-form"
        className="flex flex-col gap-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <NoveltyFormError error={error} />

        <div className="grid grid-cols-1 gap-x-6 gap-y-6 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-y-5 lg:col-span-8">
            <NoveltyContentSection
              draft={draft}
              eventTypes={eventTypes}
              titleRef={titleRef}
              onChange={onChange}
            />
          </div>

          <aside className="flex min-w-0 flex-col gap-y-5 lg:col-span-4">
            <NoveltyPublishSection
              draft={draft}
              issues={issues}
              saving={saving}
              onChange={onChange}
            />
            <NoveltyMediaSection
              draft={draft}
              uploading={uploading}
              saving={saving}
              onUpload={onUpload}
              onRemoveMedia={onRemoveMedia}
            />
          </aside>
        </div>
      </form>
    </AdminDialog>
  )
}
