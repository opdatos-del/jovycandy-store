import { ExclamationCircle, Photo } from "@medusajs/icons"
import { Button, Heading, Input, Switch, Text, Textarea } from "@medusajs/ui"
import { MARKETING_IMAGE_ACCEPT } from "@admin/shared/lib/media"
import {
  ALT_MAX,
  CTA_LABEL_MAX,
  CTA_URL_MAX,
  DESCRIPTION_MAX,
  FIELD_ID,
  PRIORITY_MAX,
  ROTATION_PRESETS,
  TITLE_MAX,
  labelClass,
  selectClass,
  toDateTimeLocal,
  toIso,
  vigenciaLabel,
  type BannerDraft,
  type FieldErrors,
  type Frequency,
  type LocalizedBannerContent,
  type Slot,
  type Status,
} from "../types"

export function BannerFormErrorSummary({
  error,
  attempted,
  errorCount,
}: {
  error: string | null
  attempted: boolean
  errorCount: number
}) {
  if (!(error || (attempted && errorCount > 0))) return null

  return (
    <p role="alert" className="text-ui-fg-error text-sm">
      {error ??
        `Revisa ${errorCount === 1 ? "el campo marcado" : `los ${errorCount} campos marcados`} antes de guardar.`}
    </p>
  )
}

type BannerMediaSectionProps = {
  mediaFileId: string | null
  previewUrl: string | null
  previewError: string | null
  uploadError: string | null
  uploading: boolean
  saving: boolean
  mediaReady: boolean
  onUpload: (file: File | undefined) => void
  onRemoveImage: () => void
}

export function BannerMediaSection({
  mediaFileId,
  previewUrl,
  previewError,
  uploadError,
  uploading,
  saving,
  mediaReady,
  onUpload,
  onRemoveImage,
}: BannerMediaSectionProps) {
  return (
    <section
      aria-labelledby="banner-media-heading"
      className="border-ui-border-base bg-ui-bg-base flex flex-col gap-y-3 rounded-lg border p-4 sm:p-5"
    >
      <div>
        <Heading level="h2" id="banner-media-heading" className="text-base">
          Multimedia y vista previa
        </Heading>
        <Text size="xsmall" className="text-ui-fg-subtle mt-1">
          PNG, JPEG o WebP de hasta 5 MB. La imagen se muestra tal cual en el modal: no se
          recorta.
        </Text>
      </div>

      <div className="flex flex-col gap-y-1">
        <label htmlFor="banner-media" className={labelClass}>
          Imagen del banner
        </label>
        <Input
          id="banner-media"
          type="file"
          accept={MARKETING_IMAGE_ACCEPT}
          disabled={uploading || saving}
          onChange={(event) => {
            const file = event.target.files?.[0]
            onUpload(file)
            event.target.value = ""
          }}
        />
        {uploading && (
          <Text size="xsmall" className="text-ui-fg-subtle" role="status">
            Subiendo imagen…
          </Text>
        )}
        {uploadError && (
          <Text size="small" role="alert" className="text-ui-fg-error">
            {uploadError}
          </Text>
        )}
        {previewError && (
          <Text size="small" role="alert" className="text-ui-fg-error">
            {previewError}
          </Text>
        )}
      </div>

      <div className="bg-ui-bg-subtle border-ui-border-base flex aspect-[16/10] items-center justify-center overflow-hidden rounded-md border">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Vista previa del banner"
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 p-4 text-center">
            <Photo aria-hidden className="text-ui-fg-muted h-7 w-7" />
            <Text size="xsmall" className="text-ui-fg-subtle">
              {mediaFileId
                ? mediaReady
                  ? "Sin vista previa disponible"
                  : "Cargando vista previa…"
                : "Sin imagen asociada"}
            </Text>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {mediaFileId && (
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={onRemoveImage}
            disabled={uploading || saving}
          >
            Quitar imagen del banner
          </Button>
        )}
        <Text size="xsmall" className="text-ui-fg-subtle">
          El archivo anterior no se borra del File Module.
        </Text>
      </div>

      <Text size="xsmall" className="text-ui-fg-subtle border-ui-border-base border-t pt-3">
        Diferencia pendiente con el administrador histórico: el recorte y zoom del banner
        (<code className="font-mono">crop_zoom</code>, offsets y{" "}
        <code className="font-mono">original_src</code>) no existen en este backend. Sube la
        imagen ya recortada; no se simula persistencia del ajuste.
      </Text>
    </section>
  )
}

type BannerDistributionSectionProps = {
  draft: BannerDraft
  visibleErrors: FieldErrors
  onSlotChange: (slot: Slot) => void
  onUpdate: (patch: Partial<BannerDraft>) => void
}

function BannerPromoFields({
  draft,
  onUpdate,
}: {
  draft: BannerDraft
  onUpdate: (patch: Partial<BannerDraft>) => void
}) {
  return (
    <div className="border-ui-border-base flex flex-col gap-y-3 rounded-md border px-3 py-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-sm font-medium">Apertura automática</span>
          <Text size="xsmall" className="text-ui-fg-subtle">
            Solo para el modal. El storefront lo abre a los ~700 ms.
          </Text>
        </div>
        <Switch
          id="banner-auto-open"
          aria-label="Apertura automática"
          checked={draft.auto_open}
          onCheckedChange={(checked) => onUpdate({ auto_open: checked })}
        />
      </div>

      <div className="flex flex-col gap-y-1">
        <label htmlFor="banner-frequency" className={labelClass}>
          Frecuencia Banner
        </label>
        <select
          id="banner-frequency"
          aria-label="Frecuencia Banner"
          className={selectClass}
          value={draft.frequency}
          onChange={(event) => onUpdate({ frequency: event.target.value as Frequency })}
        >
          <option value="every">Cada recarga completa</option>
          <option value="session">Una vez por sesión</option>
          <option value="daily">Una vez al día</option>
          <option value="once">Una vez por navegador</option>
        </select>
        <Text size="xsmall" className="text-ui-fg-subtle">
          La frecuencia controla cuándo se vuelve a abrir el modal, no si está publicado.
        </Text>
      </div>
    </div>
  )
}

export function BannerDistributionSection({
  draft,
  visibleErrors,
  onSlotChange,
  onUpdate,
}: BannerDistributionSectionProps) {
  return (
    <section
      aria-labelledby="banner-distribution-heading"
      className="border-ui-border-base bg-ui-bg-base flex flex-col gap-y-4 rounded-lg border p-4 sm:p-5"
    >
      <div>
        <Heading level="h2" id="banner-distribution-heading" className="text-base">
          Distribución y activación
        </Heading>
        <Text size="xsmall" className="text-ui-fg-subtle mt-1">
          La ubicación decide dónde aparece; la prioridad domina el orden de presentación.
        </Text>
      </div>

      <div className="flex flex-col gap-y-1">
        <label htmlFor="banner-slot" className={labelClass}>
          ¿Dónde aparece?
        </label>
        <select
          id="banner-slot"
          aria-label="¿Dónde aparece?"
          className={selectClass}
          value={draft.slot}
          onChange={(event) => onSlotChange(event.target.value as Slot)}
        >
          <option value="hint">Bajo el logo (fijo)</option>
          <option value="promo">Modal de entrada</option>
        </select>
        <Text size="xsmall" className="text-ui-fg-subtle">
          {draft.slot === "promo"
            ? "El modal se abre solo si está publicado, habilitado, dentro de sus fechas y con apertura automática."
            : "El banner bajo el logo siempre está visible en la portada mientras esté publicado y habilitado."}
        </Text>
      </div>

      <div className="flex flex-col gap-y-1">
        <label htmlFor="banner-rotation-seconds" className={labelClass}>
          Duración en pantalla
        </label>
        <select
          id="banner-rotation-seconds"
          aria-label="Duración en pantalla"
          className={selectClass}
          aria-invalid={Boolean(visibleErrors.rotationSeconds)}
          aria-describedby={
            visibleErrors.rotationSeconds ? "banner-rotation-seconds-error" : undefined
          }
          value={String(draft.rotation_seconds)}
          onChange={(event) => onUpdate({ rotation_seconds: Number(event.target.value) })}
        >
          {/* Si el valor persistido no es un preset, se conserva como opción para no perderlo. */}
          {Array.from(new Set([...ROTATION_PRESETS, draft.rotation_seconds]))
            .sort((a, b) => a - b)
            .map((seconds) => (
              <option key={seconds} value={String(seconds)}>
                {seconds} s
              </option>
            ))}
        </select>
        {visibleErrors.rotationSeconds ? (
          <Text
            id="banner-rotation-seconds-error"
            role="alert"
            size="xsmall"
            className="text-ui-fg-error"
          >
            {visibleErrors.rotationSeconds}
          </Text>
        ) : (
          <Text size="xsmall" className="text-ui-fg-subtle">
            Se usa cuando hay más de un anuncio en este lugar; con uno solo no rota.
          </Text>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-y-1">
          <label htmlFor="banner-priority" className={labelClass}>
            Prioridad Banner
          </label>
          <Input
            id="banner-priority"
            type="number"
            min={0}
            max={PRIORITY_MAX}
            step={1}
            aria-label="Prioridad Banner"
            aria-invalid={Boolean(visibleErrors.priority)}
            aria-describedby={visibleErrors.priority ? "banner-priority-error" : undefined}
            value={draft.priority}
            onChange={(event) => onUpdate({ priority: Number(event.target.value) })}
          />
          {visibleErrors.priority ? (
            <Text id="banner-priority-error" role="alert" size="xsmall" className="text-ui-fg-error">
              {visibleErrors.priority}
            </Text>
          ) : (
            <Text size="xsmall" className="text-ui-fg-subtle">
              De 0 a {PRIORITY_MAX}. Mayor gana.
            </Text>
          )}
        </div>

        <div className="flex flex-col gap-y-1">
          <label htmlFor="banner-sort-order" className={labelClass}>
            Orden Banner
          </label>
          <Input
            id="banner-sort-order"
            type="number"
            min={0}
            step={1}
            aria-label="Orden Banner"
            aria-invalid={Boolean(visibleErrors.sortOrder)}
            aria-describedby={visibleErrors.sortOrder ? "banner-sort-order-error" : undefined}
            value={draft.sort_order}
            onChange={(event) => onUpdate({ sort_order: Number(event.target.value) })}
          />
          {visibleErrors.sortOrder && (
            <Text id="banner-sort-order-error" role="alert" size="xsmall" className="text-ui-fg-error">
              {visibleErrors.sortOrder}
            </Text>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-y-1">
        <label htmlFor="banner-status" className={labelClass}>
          Estado Banner
        </label>
        <select
          id="banner-status"
          aria-label="Estado Banner"
          className={selectClass}
          value={draft.status}
          onChange={(event) => onUpdate({ status: event.target.value as Status })}
        >
          <option value="draft">Borrador</option>
          <option value="published">Publicado</option>
          <option value="archived">Archivado</option>
        </select>
      </div>

      <div className="border-ui-border-base flex items-center justify-between gap-3 rounded-md border px-3 py-3">
        <div>
          <span className="text-sm font-medium">Activo Banner</span>
          <Text size="xsmall" className="text-ui-fg-subtle">
            Si está deshabilitado, no se muestra aunque esté publicado.
          </Text>
        </div>
        <Switch
          id="banner-enabled"
          aria-label="Activo Banner"
          checked={draft.enabled}
          onCheckedChange={(checked) => onUpdate({ enabled: checked })}
        />
      </div>

      {draft.slot === "promo" && <BannerPromoFields draft={draft} onUpdate={onUpdate} />}
    </section>
  )
}

type Language = "es" | "en"

type LanguageFieldKeys = {
  legend: string
  titleKey: keyof FieldErrors
  titleLabel: string
  altKey: keyof FieldErrors
  altLabel: string
  descriptionKey: keyof FieldErrors
  descriptionLabel: string
  ctaLabelKey: keyof FieldErrors
  ctaLabel: string
}

const LANGUAGE_FIELDS: Record<Language, LanguageFieldKeys> = {
  es: {
    legend: "Español",
    titleKey: "esTitle",
    titleLabel: "Banner título es",
    altKey: "esAlt",
    altLabel: "Texto alternativo Banner es",
    descriptionKey: "esDescription",
    descriptionLabel: "Banner descripción es",
    ctaLabelKey: "esCtaLabel",
    ctaLabel: "Etiqueta CTA es",
  },
  en: {
    legend: "English",
    titleKey: "enTitle",
    titleLabel: "Banner título en",
    altKey: "enAlt",
    altLabel: "Texto alternativo Banner en",
    descriptionKey: "enDescription",
    descriptionLabel: "Banner descripción en",
    ctaLabelKey: "enCtaLabel",
    ctaLabel: "Etiqueta CTA en",
  },
}

function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null
  return (
    <Text id={id} role="alert" size="xsmall" className="text-ui-fg-error">
      {message}
    </Text>
  )
}

function InlineFieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return <span />
  return (
    <Text id={id} role="alert" size="xsmall" className="text-ui-fg-error">
      {message}
    </Text>
  )
}

function describedBy(id: string, message?: string) {
  return message ? `${id}-error` : undefined
}

function LanguageFields({
  language,
  content,
  visibleErrors,
  onUpdateTranslation,
}: {
  language: Language
  content: LocalizedBannerContent
  visibleErrors: FieldErrors
  onUpdateTranslation: (language: Language, patch: Partial<LocalizedBannerContent>) => void
}) {
  const fields = LANGUAGE_FIELDS[language]
  const titleId = FIELD_ID[fields.titleKey]
  const altId = FIELD_ID[fields.altKey]
  const descriptionId = FIELD_ID[fields.descriptionKey]
  const ctaLabelId = FIELD_ID[fields.ctaLabelKey]
  const titleError = visibleErrors[fields.titleKey]
  const altError = visibleErrors[fields.altKey]
  const descriptionError = visibleErrors[fields.descriptionKey]
  const ctaLabelError = visibleErrors[fields.ctaLabelKey]
  const description = content.description ?? ""
  const ctaLabel = content.cta_label ?? ""

  return (
    <fieldset className="border-ui-border-base flex flex-col gap-y-3 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">{fields.legend}</legend>

      <div className="flex flex-col gap-y-1">
        <label htmlFor={titleId} className={labelClass}>
          {fields.titleLabel}
        </label>
        <Input
          id={titleId}
          value={content.title}
          maxLength={TITLE_MAX}
          aria-invalid={Boolean(titleError)}
          aria-describedby={describedBy(titleId, titleError)}
          onChange={(event) => onUpdateTranslation(language, { title: event.target.value })}
        />
        <div className="flex items-center justify-between gap-2">
          <InlineFieldError id={`${titleId}-error`} message={titleError} />
          <Text size="xsmall" className="text-ui-fg-subtle tabular-nums">
            {content.title.trim().length}/{TITLE_MAX}
          </Text>
        </div>
      </div>

      <div className="flex flex-col gap-y-1">
        <label htmlFor={altId} className={labelClass}>
          {fields.altLabel}
        </label>
        <Input
          id={altId}
          value={content.alt}
          maxLength={ALT_MAX}
          aria-invalid={Boolean(altError)}
          onChange={(event) => onUpdateTranslation(language, { alt: event.target.value })}
        />
        <FieldError id={`${altId}-error`} message={altError} />
      </div>

      <div className="flex flex-col gap-y-1">
        <label htmlFor={descriptionId} className={labelClass}>
          {fields.descriptionLabel}
        </label>
        <Textarea
          id={descriptionId}
          value={description}
          maxLength={DESCRIPTION_MAX}
          aria-invalid={Boolean(descriptionError)}
          aria-describedby={describedBy(descriptionId, descriptionError)}
          onChange={(event) => onUpdateTranslation(language, { description: event.target.value })}
        />
        <div className="flex items-center justify-between gap-2">
          <InlineFieldError id={`${descriptionId}-error`} message={descriptionError} />
          <Text size="xsmall" className="text-ui-fg-subtle tabular-nums">
            {description.length}/{DESCRIPTION_MAX}
          </Text>
        </div>
      </div>

      <div className="flex flex-col gap-y-1">
        <label htmlFor={ctaLabelId} className={labelClass}>
          {fields.ctaLabel}
        </label>
        <Input
          id={ctaLabelId}
          value={ctaLabel}
          maxLength={CTA_LABEL_MAX}
          aria-invalid={Boolean(ctaLabelError)}
          onChange={(event) => onUpdateTranslation(language, { cta_label: event.target.value })}
        />
        <FieldError id={`${ctaLabelId}-error`} message={ctaLabelError} />
      </div>
    </fieldset>
  )
}

type BannerContentSectionProps = {
  draft: BannerDraft
  visibleErrors: FieldErrors
  onUpdateTranslation: (language: Language, patch: Partial<LocalizedBannerContent>) => void
}

export function BannerContentSection({
  draft,
  visibleErrors,
  onUpdateTranslation,
}: BannerContentSectionProps) {
  return (
    <section
      aria-labelledby="banner-content-heading"
      className="border-ui-border-base bg-ui-bg-base flex flex-col gap-y-4 rounded-lg border p-4 sm:p-5"
    >
      <div>
        <Heading level="h2" id="banner-content-heading" className="text-base">
          Contenido bilingüe
        </Heading>
        <Text size="xsmall" className="text-ui-fg-subtle mt-1">
          Título, descripción y texto alternativo en español e inglés. Ambos idiomas son
          obligatorios para el título y el alt.
        </Text>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {(["es", "en"] as const).map((language) => (
          <LanguageFields
            key={language}
            language={language}
            content={draft.translations[language]}
            visibleErrors={visibleErrors}
            onUpdateTranslation={onUpdateTranslation}
          />
        ))}
      </div>
    </section>
  )
}

export function BannerCtaSection({
  ctaUrl,
  error,
  onChange,
}: {
  ctaUrl: string | null
  error?: string
  onChange: (value: string | null) => void
}) {
  return (
    <section
      aria-labelledby="banner-cta-heading"
      className="border-ui-border-base bg-ui-bg-base flex flex-col gap-y-3 rounded-lg border p-4 sm:p-5"
    >
      <div>
        <Heading level="h2" id="banner-cta-heading" className="text-base">
          CTA
        </Heading>
        <Text size="xsmall" className="text-ui-fg-subtle mt-1">
          Destino del botón. Acepta rutas relativas (<code className="font-mono">/tienda</code>)
          o HTTPS.
        </Text>
      </div>
      <div className="flex flex-col gap-y-1">
        <label htmlFor="banner-cta-url" className={labelClass}>
          CTA Banner
        </label>
        <Input
          id="banner-cta-url"
          value={ctaUrl ?? ""}
          placeholder="/tienda o https://…"
          maxLength={CTA_URL_MAX}
          aria-label="CTA Banner"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "banner-cta-url-error" : undefined}
          onChange={(event) => onChange(event.target.value || null)}
        />
        {error && (
          <Text id="banner-cta-url-error" role="alert" size="xsmall" className="text-ui-fg-error">
            {error}
          </Text>
        )}
      </div>
    </section>
  )
}

type BannerScheduleSectionProps = {
  draft: BannerDraft
  visibleErrors: FieldErrors
  onUpdate: (patch: Partial<BannerDraft>) => void
  onApplyDatePreset: (days: number) => void
}

export function BannerScheduleSection({
  draft,
  visibleErrors,
  onUpdate,
  onApplyDatePreset,
}: BannerScheduleSectionProps) {
  return (
    <section
      aria-labelledby="banner-schedule-heading"
      className="border-ui-border-base bg-ui-bg-base flex flex-col gap-y-3 rounded-lg border p-4 sm:p-5"
    >
      <div>
        <Heading level="h2" id="banner-schedule-heading" className="text-base">
          Programación
        </Heading>
        <Text size="xsmall" className="text-ui-fg-subtle mt-1">
          Opcional. Se guarda en UTC; el formulario usa tu hora local. Sin fechas, permanece
          hasta que lo desactives.
        </Text>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Presets de vigencia">
        <Button
          type="button"
          size="small"
          variant="secondary"
          onClick={() => onUpdate({ starts_at: null, ends_at: null })}
        >
          Permanente
        </Button>
        <Button
          type="button"
          size="small"
          variant="secondary"
          onClick={() => onApplyDatePreset(7)}
        >
          1 semana
        </Button>
        <Button
          type="button"
          size="small"
          variant="secondary"
          onClick={() => onApplyDatePreset(14)}
        >
          2 semanas
        </Button>
        <Button
          type="button"
          size="small"
          variant="secondary"
          onClick={() => document.getElementById("banner-starts-at")?.focus()}
        >
          Personalizado
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-y-1">
          <label htmlFor="banner-starts-at" className={labelClass}>
            Inicio Banner
          </label>
          <Input
            id="banner-starts-at"
            type="datetime-local"
            aria-label="Inicio Banner"
            aria-invalid={Boolean(visibleErrors.startsAt)}
            value={toDateTimeLocal(draft.starts_at)}
            onChange={(event) => onUpdate({ starts_at: toIso(event.target.value) })}
          />
          {visibleErrors.startsAt && (
            <Text role="alert" size="xsmall" className="text-ui-fg-error">
              {visibleErrors.startsAt}
            </Text>
          )}
        </div>

        <div className="flex flex-col gap-y-1">
          <label htmlFor="banner-ends-at" className={labelClass}>
            Fin Banner
          </label>
          <Input
            id="banner-ends-at"
            type="datetime-local"
            aria-label="Fin Banner"
            aria-invalid={Boolean(visibleErrors.endsAt)}
            aria-describedby={visibleErrors.endsAt ? "banner-ends-at-error" : undefined}
            value={toDateTimeLocal(draft.ends_at)}
            onChange={(event) => onUpdate({ ends_at: toIso(event.target.value) })}
          />
          {visibleErrors.endsAt && (
            <Text id="banner-ends-at-error" role="alert" size="xsmall" className="text-ui-fg-error">
              {visibleErrors.endsAt}
            </Text>
          )}
        </div>
      </div>

      <Text size="xsmall" className="text-ui-fg-subtle">
        Vigencia: {vigenciaLabel(draft)}
      </Text>
    </section>
  )
}

export function BannerFormFooter({
  isEditing,
  saving,
  uploading,
  errorCount,
  attempted,
  onCancel,
}: {
  isEditing: boolean
  saving: boolean
  uploading: boolean
  errorCount: number
  attempted: boolean
  onCancel: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="submit" isLoading={saving} disabled={uploading}>
        {isEditing ? "Guardar cambios" : "Crear Banner"}
      </Button>
      <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
        Cancelar
      </Button>
      {errorCount > 0 && attempted && (
        <Text size="small" className="text-ui-fg-subtle">
          <ExclamationCircle aria-hidden className="mr-1 inline h-4 w-4" />
          Hay campos por corregir.
        </Text>
      )}
    </div>
  )
}
