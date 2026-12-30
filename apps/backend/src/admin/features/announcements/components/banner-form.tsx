import { Button, Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { errorMessage } from "@admin/shared/lib/admin-api"
import { fetchBannerMediaUrl, uploadBannerImage, validateBannerImage } from "../api"
import {
  FIELD_ID,
  FIELD_ORDER,
  draftFromBanner,
  emptyBanner,
  toDateTimeLocal,
  toIso,
  validateDraft,
  type Banner,
  type BannerDraft,
  type LocalizedBannerContent,
  type Slot,
} from "../types"
import {
  BannerContentSection,
  BannerCtaSection,
  BannerDistributionSection,
  BannerFormErrorSummary,
  BannerFormFooter,
  BannerMediaSection,
  BannerScheduleSection,
} from "./banner-form-parts"

export type BannerFormProps = {
  initial: Banner | null
  defaultSlot: Slot
  saving: boolean
  error: string | null
  onCancel: () => void
  onSubmit: (draft: BannerDraft) => void
}

export const BannerForm = ({
  initial,
  defaultSlot,
  saving,
  error,
  onCancel,
  onSubmit,
}: BannerFormProps) => {
  const [draft, setDraft] = useState<BannerDraft>(() =>
    initial ? draftFromBanner(initial) : emptyBanner(defaultSlot),
  )
  const [attempted, setAttempted] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)

  const [mediaReady, setMediaReady] = useState(false)

  useEffect(() => {
    let active = true
    const mediaId = initial?.media_file_id
    if (!mediaId) return () => { active = false }

    setMediaReady(false)
    fetchBannerMediaUrl(mediaId)
      .then((url) => {
        if (!active) return
        setPreviewUrl(url)
        setPreviewError(null)
      })
      .catch(() => {
        if (!active) return
        setPreviewError("No fue posible recuperar la vista previa del archivo asociado.")
      })
      .finally(() => {
        if (active) setMediaReady(true)
      })

    return () => {
      active = false
    }
  }, [initial?.media_file_id])

  const errors = validateDraft(draft)
  const errorCount = Object.keys(errors).length
  const visibleErrors = attempted ? errors : {}

  const update = (patch: Partial<BannerDraft>) => setDraft((current) => ({ ...current, ...patch }))
  const updateTranslation = (language: "es" | "en", patch: Partial<LocalizedBannerContent>) =>
    setDraft((current) => ({
      ...current,
      translations: {
        ...current.translations,
        [language]: { ...current.translations[language], ...patch },
      },
    }))

  const upload = async (file?: File) => {
    if (!file) return
    setUploadError(null)

    const validationError = validateBannerImage(file)
    if (validationError) {
      setUploadError(validationError)
      return
    }

    setUploading(true)
    try {
      const result = await uploadBannerImage(file)
      update({ media_file_id: result.id })
      setPreviewUrl(result.url)
      setPreviewError(null)
    } catch (reason) {
      setUploadError(errorMessage(reason, "No se pudo cargar la imagen."))
    } finally {
      setUploading(false)
    }
  }

  const setSlot = (slot: Slot) => {
    // `auto_open` y `frequency` solo tienen sentido en el modal.
    setDraft((current) => ({
      ...current,
      slot,
      auto_open: slot === "promo" ? current.auto_open : false,
      frequency: slot === "promo" ? current.frequency : "every",
    }))
  }

  const removeImage = () => {
    update({ media_file_id: null })
    setPreviewUrl(null)
    setPreviewError(null)
  }

  /**
   * Presets de vigencia. Escriben las mismas fechas locales que edita el
   * usuario (minuto exacto, como los inputs `datetime-local`).
   */
  const applyDatePreset = (days: number) => {
    const start = new Date()
    const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000)
    update({
      starts_at: toIso(toDateTimeLocal(start.toISOString())),
      ends_at: toIso(toDateTimeLocal(end.toISOString())),
    })
  }

  const submit = () => {
    if (uploading) return
    setAttempted(true)
    const currentErrors = validateDraft(draft)
    const firstError = FIELD_ORDER.find((field) => currentErrors[field])
    if (firstError) {
      document.getElementById(FIELD_ID[firstError])?.focus()
      return
    }
    onSubmit(draft)
  }

  const title = initial ? "Editar banner" : "Nuevo banner"

  return (
    <Container className="p-4 sm:p-6" data-testid="banner-form-panel">
      <div className="border-ui-border-base mb-6 flex flex-wrap items-start gap-3 border-b pb-4">
        <Button type="button" variant="transparent" size="small" onClick={onCancel} disabled={saving}>
          ← Volver a banners
        </Button>
        <div>
          <Heading level="h1">{title}</Heading>
          <Text size="small" className="text-ui-fg-subtle mt-1">
            Contenido bilingüe, multimedia, CTA, programación y prioridad. Publica cuando la ventana
            y los textos estén listos.
          </Text>
        </div>
      </div>

      <form
        id="banner-form"
        data-testid="banner-form"
        className="flex max-w-5xl flex-col gap-y-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <BannerFormErrorSummary error={error} attempted={attempted} errorCount={errorCount} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BannerMediaSection
            mediaFileId={draft.media_file_id}
            previewUrl={previewUrl}
            previewError={previewError}
            uploadError={uploadError}
            uploading={uploading}
            saving={saving}
            mediaReady={mediaReady}
            onUpload={(file) => void upload(file)}
            onRemoveImage={removeImage}
          />
          <BannerDistributionSection
            draft={draft}
            visibleErrors={visibleErrors}
            onSlotChange={setSlot}
            onUpdate={update}
          />
        </div>

        <BannerContentSection
          draft={draft}
          visibleErrors={visibleErrors}
          onUpdateTranslation={updateTranslation}
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BannerCtaSection
            ctaUrl={draft.cta_url}
            error={visibleErrors.ctaUrl}
            onChange={(value) => update({ cta_url: value })}
          />
          <BannerScheduleSection
            draft={draft}
            visibleErrors={visibleErrors}
            onUpdate={update}
            onApplyDatePreset={applyDatePreset}
          />
        </div>

        <BannerFormFooter
          isEditing={Boolean(initial)}
          saving={saving}
          uploading={uploading}
          errorCount={errorCount}
          attempted={attempted}
          onCancel={onCancel}
        />
      </form>
    </Container>
  )
}
