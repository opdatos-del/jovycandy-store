export type Draft = {
  mode: string
  preset: string
  swapUrl: string
  overlayUrl: string
  fullUrl: string
  background: string
  duration: string
  intensity: string
}

export const EMPTY: Draft = {
  mode: "inherit",
  preset: "inherit",
  swapUrl: "",
  overlayUrl: "",
  fullUrl: "",
  background: "",
  duration: "",
  intensity: "",
}

export function draftFrom(metadata: Record<string, unknown> | null | undefined): Draft {
  const text = (value: unknown) => (typeof value === "string" ? value : "")
  return {
    mode: text(metadata?.card_hover_mode) || "inherit",
    preset: text(metadata?.card_hover_preset) || "inherit",
    swapUrl: text(metadata?.card_hover_swap_url),
    overlayUrl: text(metadata?.card_hover_overlay_url),
    fullUrl: text(metadata?.card_hover_full_url),
    background: text(metadata?.card_hover_background),
    duration: metadata?.card_hover_duration_ms ? String(metadata.card_hover_duration_ms) : "",
    intensity: metadata?.card_hover_intensity ? String(metadata.card_hover_intensity) : "",
  }
}

export function buildPatch(draft: Draft): Record<string, unknown> {
  const patch: Record<string, unknown> = { card_visual_version: 1 }
  if (draft.mode !== "inherit") {
    patch.card_hover_mode = draft.mode
    patch.card_hover_enabled = draft.mode !== "none"
  }
  if (draft.preset !== "inherit") patch.card_hover_preset = draft.preset
  if (draft.mode === "swap" && draft.swapUrl) patch.card_hover_swap_url = draft.swapUrl
  if (draft.mode === "layered") {
    if (draft.overlayUrl) patch.card_hover_overlay_url = draft.overlayUrl
    if (draft.fullUrl) patch.card_hover_full_url = draft.fullUrl
  }
  if (draft.background) patch.card_hover_background = draft.background
  if (draft.duration) patch.card_hover_duration_ms = Number(draft.duration)
  if (draft.intensity) patch.card_hover_intensity = Number(draft.intensity)
  return patch
}
