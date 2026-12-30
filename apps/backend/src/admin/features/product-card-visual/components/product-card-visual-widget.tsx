"use client"

import { useEffect, useMemo, useState } from "react"

import { Container, Heading, Text, usePrompt } from "@medusajs/ui"

import {
  CARD_MODES,
  fetchProductVisual,
  fetchVisualFamilies,
  saveProductVisual,
  updateFamilyPreset,
  uploadCardAsset,
  type FamilyVisual,
  type ProductVisualMetadata,
} from "../api"
import {
  registerWorkspaceBlock,
  setWorkspaceMeta,
  unregisterWorkspaceBlock,
} from "@admin/shared/state/product-workspace"
import { EMPTY, buildPatch, draftFrom, type Draft } from "../model"
import {
  CardVisualControls,
  CardVisualHeaderBadge,
  CardVisualPreview,
} from "./product-card-visual-widget-parts"

export function ProductCardVisualWidget({ productId }: { productId: string }) {
  const prompt = usePrompt()
  const [product, setProduct] = useState<ProductVisualMetadata | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<"swap" | "overlay" | "full" | null>(null)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [previewHover, setPreviewHover] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [family, setFamily] = useState<FamilyVisual | null>(null)
  const [familyPreset, setFamilyPreset] = useState("inherit")
  const [savingFamily, setSavingFamily] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await fetchProductVisual(productId)
        if (cancelled) return
        setProduct(data)
        setDraft(draftFrom(data.metadata))

        const families = await fetchVisualFamilies().catch((): FamilyVisual[] => [])
        if (cancelled) return
        const linked = families.find((item) => item.product_ids.includes(productId)) ?? null
        setFamily(linked)
        setFamilyPreset(linked?.card_preset ?? "inherit")
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "No se pudo cargar el producto.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [productId])

  const update = (field: keyof Draft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
    setDirty(true)
  }

  const upload = async (target: "swap" | "overlay" | "full", file: File | undefined) => {
    if (!file) return
    setUploading(target)
    setError("")
    setNotice("")
    try {
      const uploaded = await uploadCardAsset(file)
      if (!uploaded.url) throw new Error("Medusa no devolvió una URL para la imagen.")
      update(target === "swap" ? "swapUrl" : target === "overlay" ? "overlayUrl" : "fullUrl", uploaded.url)
      setNotice("Imagen cargada. Recuerda guardar los cambios.")
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo cargar la imagen.")
    } finally {
      setUploading(null)
    }
  }

  const save = async () => {
    setSaving(true)
    setError("")
    setNotice("")
    try {
      const saved = await saveProductVisual(productId, product?.metadata ?? {}, buildPatch(draft))
      setProduct(saved)
      setDirty(false)
      setNotice("Configuración visual guardada.")
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar la configuración.")
      return false
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    registerWorkspaceBlock({
      id: "visual",
      label: "Presentación visual",
      dirty,
      saving,
      save,
    })
    return () => unregisterWorkspaceBlock("visual")
  }, [dirty, saving, save])

  const reset = () => {
    setDraft(EMPTY)
    setDirty(true)
    setNotice("Se quitarán las claves visuales al guardar.")
  }

  const saveFamily = async () => {
    if (!family) return
    const confirmed = await prompt({
      title: "Guardar preset de familia",
      description: `El preset se aplicará a productos que hereden de “${family.name}”. Las configuraciones propias no se modificarán. La familia tiene ${family.product_ids.length} producto${family.product_ids.length === 1 ? "" : "s"} vinculado${family.product_ids.length === 1 ? "" : "s"}.`,
      confirmText: "Guardar preset",
      cancelText: "Cancelar",
    })
    if (!confirmed) return
    setSavingFamily(true)
    setError("")
    setNotice("")
    try {
      const preset = familyPreset === "inherit" ? null : familyPreset
      const result = await updateFamilyPreset(family.id, preset)
      setFamily(result.family)
      setFamilyPreset(result.family.card_preset ?? "inherit")
      setNotice("Preset de familia guardado. Aplica a los productos que lo heredan.")
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar el preset de familia.")
    } finally {
      setSavingFamily(false)
    }
  }

  const preview = useMemo(() => {
    const modeForPreset = (preset: string) =>
      preset === "jovy-gummies"
        ? "layered"
        : preset === "jovy-swap"
          ? "swap"
          : preset === "jovy-none"
            ? "none"
            : "zoom"
    const mode =
      draft.mode !== "inherit"
        ? draft.mode
        : draft.preset !== "inherit"
          ? modeForPreset(draft.preset)
          : modeForPreset(familyPreset)
    return {
      mode,
      overlay: draft.overlayUrl,
      swap: draft.swapUrl,
      background: draft.background || "#f5f7f9",
      duration: Number(draft.duration || 350),
    }
  }, [draft, familyPreset])

  const effectiveMode = preview.mode
  const modeLabel = CARD_MODES.find((mode) => mode.value === preview.mode)?.label ?? preview.mode

  useEffect(() => {
    setWorkspaceMeta("visualMode", preview.mode)
  }, [preview.mode])

  return (
    <Container
      id="jovy-product-visual"
      className="scroll-mt-24 p-4 pb-24 sm:p-6 sm:pb-24"
      data-testid="product-card-visual-widget"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Heading level="h2">Presentación visual del catálogo</Heading>
          <Text size="xsmall" className="text-ui-fg-subtle mt-0.5">
            Tarjeta del catálogo · no altera precios, stock ni galería
          </Text>
        </div>
        <CardVisualHeaderBadge draft={draft} />
      </div>

      {loading ? <Text className="mt-4">Cargando configuración…</Text> : null}

      {!loading && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
          <CardVisualControls
            draft={draft}
            update={update}
            family={family}
            familyPreset={familyPreset}
            setFamilyPreset={setFamilyPreset}
            savingFamily={savingFamily}
            onSaveFamily={() => void saveFamily()}
            effectiveMode={effectiveMode}
            uploading={uploading}
            onUpload={(target, file) => void upload(target, file)}
            error={error}
            notice={notice}
            saving={saving}
            onSave={() => void save()}
            onReset={reset}
          />
          <CardVisualPreview
            product={product}
            preview={preview}
            previewHover={previewHover}
            setPreviewHover={setPreviewHover}
            modeLabel={modeLabel}
          />
        </div>
      )}
    </Container>
  )
}
