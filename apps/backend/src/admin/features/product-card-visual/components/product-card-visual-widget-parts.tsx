import { Badge, Button, Input, Label, Select, Text } from "@medusajs/ui"
import type { Dispatch, SetStateAction } from "react"
import {
  CARD_MODES,
  CARD_PRESETS,
  type FamilyVisual,
  type ProductVisualMetadata,
} from "../api"
import type { Draft } from "../model"

export function CardVisualHeaderBadge({ draft }: { draft: Draft }) {
  return draft.mode === "inherit" && draft.preset === "inherit" ? (
    <Badge color="grey">Heredando</Badge>
  ) : (
    <Badge color="green">Configuración propia</Badge>
  )
}

type CardVisualControlsProps = {
  draft: Draft
  update: (field: keyof Draft, value: string) => void
  family: FamilyVisual | null
  familyPreset: string
  setFamilyPreset: (value: string) => void
  savingFamily: boolean
  onSaveFamily: () => void
  effectiveMode: string
  uploading: "swap" | "overlay" | "full" | null
  onUpload: (target: "swap" | "overlay" | "full", file: File | undefined) => void
  error: string
  notice: string
  saving: boolean
  onSave: () => void
  onReset: () => void
}

export function CardVisualControls({
  draft,
  update,
  family,
  familyPreset,
  setFamilyPreset,
  savingFamily,
  onSaveFamily,
  effectiveMode,
  uploading,
  onUpload,
  error,
  notice,
  saving,
  onSave,
  onReset,
}: CardVisualControlsProps) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5" data-testid="card-visual-preset">
          <Label htmlFor="card-visual-preset" className="text-ui-fg-subtle text-xs">
            Preset
          </Label>
          <Select value={draft.preset} onValueChange={(value) => update("preset", value)}>
            <Select.Trigger id="card-visual-preset">
              <Select.Value placeholder="Selecciona un preset" />
            </Select.Trigger>
            <Select.Content>
              {CARD_PRESETS.map((preset) => (
                <Select.Item key={preset.value} value={preset.value}>
                  {preset.label}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </div>

        <div className="grid gap-1.5" data-testid="card-visual-mode">
          <Label htmlFor="card-visual-mode" className="text-ui-fg-subtle text-xs">
            Efecto
          </Label>
          <Select value={draft.mode} onValueChange={(value) => update("mode", value)}>
            <Select.Trigger id="card-visual-mode">
              <Select.Value placeholder="Selecciona un efecto" />
            </Select.Trigger>
            <Select.Content>
              {CARD_MODES.map((mode) => (
                <Select.Item key={mode.value} value={mode.value}>
                  {mode.label}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </div>
      </div>

      {family ? (
        <div
          className="flex flex-wrap items-center gap-2 rounded-lg border border-ui-border-base px-2.5 py-2"
          data-testid="card-visual-family"
        >
          <div className="min-w-0 flex-1">
            <Text size="xsmall" className="text-ui-fg-subtle">
              Familia
            </Text>
            <Text size="small" weight="plus" className="truncate">
              {family.name}
            </Text>
          </div>
          <Select value={familyPreset} onValueChange={setFamilyPreset}>
            <Select.Trigger
              id="card-visual-family-preset"
              aria-label={`Preset de familia ${family.name}`}
              className="min-w-[190px] flex-1 sm:flex-none"
            >
              <Select.Value placeholder="Heredar configuración" />
            </Select.Trigger>
            <Select.Content>
              {CARD_PRESETS.map((preset) => (
                <Select.Item key={preset.value} value={preset.value}>
                  {preset.label}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
          <Button
            size="small"
            variant="secondary"
            isLoading={savingFamily}
            onClick={onSaveFamily}
            title="Aplica a todos los productos de la familia que heredan"
          >
            Guardar familia
          </Button>
        </div>
      ) : null}

      {effectiveMode === "swap" ? (
        <AssetField
          label="Imagen alternativa"
          hint="Se muestra al pasar el cursor"
          value={draft.swapUrl}
          uploading={uploading === "swap"}
          onChange={(value) => update("swapUrl", value)}
          onUpload={(file) => onUpload("swap", file)}
        />
      ) : null}

      {effectiveMode === "layered" ? (
        <>
          <AssetField
            label="Capa de gomitas"
            hint="PNG/WebP transparente, mismo lienzo que la bolsa"
            value={draft.overlayUrl}
            uploading={uploading === "overlay"}
            onChange={(value) => update("overlayUrl", value)}
            onUpload={(file) => onUpload("overlay", file)}
          />
          <details className="rounded-lg border border-ui-border-base px-2.5 py-2">
            <summary className="cursor-pointer text-ui-fg-subtle text-xs font-medium">
              Composición completa (opcional)
            </summary>
            <div className="mt-2">
              <AssetField
                label="Composición alternativa"
                value={draft.fullUrl}
                uploading={uploading === "full"}
                onChange={(value) => update("fullUrl", value)}
                onUpload={(file) => onUpload("full", file)}
              />
            </div>
          </details>
        </>
      ) : null}

      <details className="rounded-lg border border-ui-border-base px-2.5 py-2">
        <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-ui-fg-subtle text-xs font-medium">
          Ajustes avanzados
          <span className="text-ui-fg-muted">
            {draft.background || "sin fondo"} · {draft.duration || "350"} ms ·{" "}
            {draft.intensity || "100"}
          </span>
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="grid gap-1.5">
            <Label htmlFor="card-visual-bg" className="text-ui-fg-subtle text-xs">
              Fondo
            </Label>
            <Input
              id="card-visual-bg"
              placeholder="#EAF7E8"
              value={draft.background}
              onChange={(event) => update("background", event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="card-visual-duration" className="text-ui-fg-subtle text-xs">
              Duración (ms)
            </Label>
            <Input
              id="card-visual-duration"
              type="number"
              min={150}
              max={900}
              placeholder="350"
              value={draft.duration}
              onChange={(event) => update("duration", event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="card-visual-intensity" className="text-ui-fg-subtle text-xs">
              Intensidad (0-150)
            </Label>
            <Input
              id="card-visual-intensity"
              type="number"
              min={0}
              max={150}
              placeholder="100"
              value={draft.intensity}
              onChange={(event) => update("intensity", event.target.value)}
            />
          </div>
        </div>
      </details>

      {error ? <Text className="text-ui-fg-error">{error}</Text> : null}
      {notice ? <Text className="text-ui-fg-subtle">{notice}</Text> : null}

      <div className="flex flex-wrap gap-2">
        <Button
          size="small"
          variant="primary"
          isLoading={saving}
          onClick={onSave}
          data-testid="card-visual-save"
        >
          Guardar configuración
        </Button>
        <Button size="small" variant="secondary" disabled={saving} onClick={onReset}>
          Restablecer herencia
        </Button>
      </div>
    </div>
  )
}

function CardVisualLayeredImage({
  overlay,
  previewHover,
  duration,
}: {
  overlay: string
  previewHover: boolean
  duration: number
}) {
  return (
    <img
      src={overlay}
      alt=""
      aria-hidden="true"
      className="absolute inset-0 h-full w-full object-contain p-[7%] transition-all"
      style={{
        opacity: previewHover ? 1 : 0,
        transform: previewHover ? "none" : "translateY(12px) scale(0.9)",
        transitionDuration: `${duration}ms`,
      }}
    />
  )
}

function CardVisualThumbnail({
  thumbnail,
  title,
  previewHover,
  mode,
  duration,
}: {
  thumbnail: string | null | undefined
  title: string | undefined
  previewHover: boolean
  mode: string
  duration: number
}) {
  if (!thumbnail) return <Text size="small">Producto sin imagen principal</Text>

  return (
    <img
      src={thumbnail}
      alt={title ?? "Producto"}
      className="absolute inset-0 h-full w-full object-contain p-[7%]"
      style={{
        transform: previewHover && mode === "zoom" ? "scale(1.04)" : "none",
        transitionDuration: `${duration}ms`,
      }}
    />
  )
}

function CardVisualSwapImage({
  swap,
  previewHover,
  duration,
}: {
  swap: string
  previewHover: boolean
  duration: number
}) {
  return (
    <img
      src={swap}
      alt=""
      aria-hidden="true"
      className="absolute inset-0 h-full w-full object-contain p-[7%]"
      style={{ opacity: previewHover ? 1 : 0, transitionDuration: `${duration}ms` }}
    />
  )
}

type CardVisualPreviewProps = {
  product: ProductVisualMetadata | null
  preview: { mode: string; overlay: string; swap: string; background: string; duration: number }
  previewHover: boolean
  setPreviewHover: Dispatch<SetStateAction<boolean>>
  modeLabel: string
}

export function CardVisualPreview({
  product,
  preview,
  previewHover,
  setPreviewHover,
  modeLabel,
}: CardVisualPreviewProps) {
  return (
    <div className="grid content-start gap-2 lg:sticky lg:top-6 lg:self-start">
      <div className="flex items-center justify-between gap-2">
        <Text size="small" weight="plus">
          Vista previa
        </Text>
        <Button
          size="small"
          variant="secondary"
          aria-pressed={previewHover}
          onClick={() => setPreviewHover((current) => !current)}
        >
          {previewHover ? "Ver reposo" : "Probar hover"}
        </Button>
      </div>
      <div
        className="relative grid aspect-square place-items-center overflow-hidden rounded-xl border border-ui-border-base"
        style={{ background: preview.background }}
        data-mode={preview.mode}
        data-testid="card-visual-preview"
        onMouseEnter={() => setPreviewHover(true)}
        onMouseLeave={() => setPreviewHover(false)}
      >
        {preview.mode === "layered" && preview.overlay ? (
          <CardVisualLayeredImage
            overlay={preview.overlay}
            previewHover={previewHover}
            duration={preview.duration}
          />
        ) : null}
        <CardVisualThumbnail
          thumbnail={product?.thumbnail}
          title={product?.title}
          previewHover={previewHover}
          mode={preview.mode}
          duration={preview.duration}
        />
        {preview.mode === "swap" && preview.swap ? (
          <CardVisualSwapImage
            swap={preview.swap}
            previewHover={previewHover}
            duration={preview.duration}
          />
        ) : null}
      </div>
      <Text size="xsmall" className="text-ui-fg-subtle">
        {modeLabel} · la bolsa conserva tamaño y encuadre
      </Text>
    </div>
  )
}

function AssetField({
  label,
  hint,
  value,
  uploading,
  onChange,
  onUpload,
}: {
  label: string
  hint?: string
  value: string
  uploading: boolean
  onChange: (value: string) => void
  onUpload: (file: File | undefined) => void
}) {
  return (
    <div
      className="flex gap-3 rounded-lg border border-ui-border-base p-2.5"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        if (!uploading) onUpload(event.dataTransfer.files?.[0])
      }}
    >
      <div className="bg-ui-bg-subtle grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-md border border-ui-border-base">
        {value ? (
          <img src={value} alt="" className="h-full w-full object-contain p-1" />
        ) : (
          <Text size="xsmall" className="text-ui-fg-muted">
            Sin imagen
          </Text>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <Text size="small" weight="plus" className="block truncate">
              {label}
            </Text>
            {hint ? (
              <Text size="xsmall" className="text-ui-fg-subtle">
                {hint}
              </Text>
            ) : null}
          </div>
          <label className="border-ui-border-base inline-flex cursor-pointer items-center rounded-md border px-2 py-1 text-xs font-medium">
            {uploading ? "Cargando…" : "Subir imagen"}
            <input
              type="file"
              accept="image/png,image/webp"
              className="hidden"
              disabled={uploading}
              onChange={(event) => {
                onUpload(event.target.files?.[0])
                event.currentTarget.value = ""
              }}
            />
          </label>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <Input
            placeholder="https://…"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="h-8 min-w-0 flex-1 text-xs"
          />
          {value ? (
            <Button size="small" variant="transparent" onClick={() => onChange("")}>
              Quitar
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
