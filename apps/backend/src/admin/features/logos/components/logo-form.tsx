import { Button, Container, Heading } from "@medusajs/ui"
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type RefObject,
  type SetStateAction,
} from "react"
import { CropModal } from "@admin/features/logos/components/crop-modal"
import {
  LogoCatalogSection,
  LogoResourceSection,
  LogoVisualSection,
} from "@admin/features/logos/components/logo-form-parts"
import type { CatalogueCategory, Family, LogoForm } from "@admin/features/logos/types"

type LogoFormPanelProps = {
  /** `"new"` crea; cualquier otro valor es el id en edición. */
  editing: string | null
  form: LogoForm
  setForm: Dispatch<SetStateAction<LogoForm>>
  families: Family[]
  familyDirectory: Family[]
  categories: CatalogueCategory[]
  familyCategory: string
  legacyFamilies: string[]
  previewUrl: string | null
  uploading: boolean
  saving: boolean
  error: string | null
  notice: string | null
  /** El orquestador enfoca el botón si se cancela la confirmación de guardado. */
  saveButtonRef: RefObject<HTMLButtonElement>
  onSelectCategory: (categoryKey: string) => void
  onToggleFamily: (familyId: string) => void
  onUpload: (file?: File) => void
  onSave: (event: FormEvent) => void
  onClose: () => void
}

/**
 * Panel de edición de un logo. Mantiene el mismo formulario, validaciones y
 * testids del gestor histórico; el recorte se edita en un diálogo propio.
 */
export function LogoFormPanel({
  editing,
  form,
  setForm,
  families,
  familyDirectory,
  categories,
  familyCategory,
  legacyFamilies,
  previewUrl,
  uploading,
  saving,
  error,
  notice,
  saveButtonRef,
  onSelectCategory,
  onToggleFamily,
  onUpload,
  onSave,
  onClose,
}: LogoFormPanelProps) {
  const formTitle = useRef<HTMLDivElement>(null)
  const [cropModalOpen, setCropModalOpen] = useState(false)

  useEffect(() => { if (editing !== null) formTitle.current?.focus() }, [editing])

  const selectableFamilies = useMemo(() => [
    ...families,
    ...familyDirectory.filter((family) => form.family_ids.includes(family.id) && !families.some((item) => item.id === family.id)),
  ], [families, familyDirectory, form.family_ids])

  return <>
    <Container className="p-6" data-testid="jovy-logo-form-panel">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-ui-border-base pb-4">
      <div ref={formTitle} tabIndex={-1}><Button type="button" variant="transparent" size="small" onClick={onClose}>← Volver a logos</Button><Heading level="h2">{editing === "new" ? "Nuevo logo" : "Editar logo"}</Heading><p className="text-ui-fg-subtle text-sm">Recurso, familias y encuadre se editan en este panel separado.</p></div>
    </div>
    {error && <p role="alert" className="mb-4 text-ui-fg-error">{error}</p>}
    {notice && <p role="status" className="mb-4 text-ui-fg-success">{notice}</p>}
    <form id="jovy-logo-form" className="grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(19rem,.85fr)]" onSubmit={onSave}>
      <div className="flex flex-col gap-5">
        <LogoResourceSection form={form} setForm={setForm} uploading={uploading} onUpload={onUpload} />
        <LogoVisualSection form={form} previewUrl={previewUrl} onOpenCrop={() => setCropModalOpen(true)} />
      </div>
      <div className="flex flex-col gap-5">
        <LogoCatalogSection
          form={form}
          setForm={setForm}
          families={families}
          familyDirectory={familyDirectory}
          categories={categories}
          familyCategory={familyCategory}
          legacyFamilies={legacyFamilies}
          selectableFamilies={selectableFamilies}
          onSelectCategory={onSelectCategory}
          onToggleFamily={onToggleFamily}
        />
        <div className="flex flex-wrap gap-2"><Button ref={saveButtonRef} type="submit" isLoading={saving} disabled={uploading}>{editing === "new" ? "Crear logo" : "Guardar cambios"}</Button><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button></div>
      </div>
    </form>
    </Container>
    {cropModalOpen && <CropModal
      previewUrl={previewUrl}
      alt={form.alt || form.name}
      crop={form.crop}
      onApply={(nextCrop) => { setForm((current) => ({ ...current, crop: nextCrop })); setCropModalOpen(false) }}
      onClose={() => setCropModalOpen(false)}
    />}
  </>
}
