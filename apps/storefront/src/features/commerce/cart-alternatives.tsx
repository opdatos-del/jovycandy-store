"use client"

import { useState } from "react"

import type { Locale } from "@/lib/i18n"

import {
  CartAlternativesPanel,
  CartAlternativesToggle,
  type Alternative,
} from "./cart-alternatives-parts"

/**
 * Alternativas bajo demanda para una línea agotada. La consulta se ejecuta solo
 * al abrir el panel y el resultado proviene del catálogo publicado del canal.
 */
export function CartAlternatives({
  locale,
  productHandle,
}: {
  locale: Locale
  productHandle: string | null
}) {
  const spanish = locale === "es"
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [alternatives, setAlternatives] = useState<Alternative[] | null>(null)

  if (!productHandle) return null

  const load = async () => {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    if (alternatives) return
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`/api/catalog/alternatives?handle=${encodeURIComponent(productHandle)}`, {
        cache: "no-store",
      })
      const payload = await response.json().catch(() => null) as { alternatives?: Alternative[] } | null
      if (!response.ok) throw new Error(spanish ? "No se pudieron cargar alternativas." : "Alternatives could not be loaded.")
      setAlternatives(payload?.alternatives ?? [])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudieron cargar alternativas." : "Alternatives could not be loaded."))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-1">
      <CartAlternativesToggle open={open} spanish={spanish} onToggle={() => void load()} />
      {open ? (
        <CartAlternativesPanel
          loading={loading}
          error={error}
          alternatives={alternatives}
          locale={locale}
          spanish={spanish}
          productHandle={productHandle}
        />
      ) : null}
    </div>
  )
}
