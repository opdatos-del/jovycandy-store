"use client"

import Link from "next/link"
import { useState } from "react"

import { formatMoney } from "@/lib/commerce/format"
import { visibleVariantTitle } from "@/lib/commerce/variant-label"
import type { Locale } from "@/lib/i18n"

type Alternative = {
  id: string
  handle: string
  title: string
  thumbnail: string | null
  price: number
  currencyCode: string
  variantTitle: string
}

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
      <button
        type="button"
        onClick={() => void load()}
        aria-expanded={open}
        className="min-h-9 text-xs font-semibold text-jovy-ink underline underline-offset-4"
      >
        {open ? (spanish ? "Ocultar alternativas" : "Hide alternatives") : (spanish ? "Ver alternativas" : "See alternatives")}
      </button>
      {open ? (
        <div className="mt-2 rounded-xl border border-jovy-ink-line bg-jovy-sand/50 p-3">
          {loading ? <p role="status" className="text-xs text-jovy-ink-soft">{spanish ? "Buscando alternativas…" : "Looking for alternatives…"}</p> : null}
          {error ? <p role="alert" className="text-xs text-jovy-danger">{error}</p> : null}
          {!loading && !error && alternatives?.length === 0 ? (
            <p className="text-xs text-jovy-ink-soft">
              {spanish ? "No hay alternativas publicadas de la misma familia o categoría." : "No published alternatives in the same family or category."}
            </p>
          ) : null}
          {alternatives?.length ? (
            <ul className="grid gap-2">
              {alternatives.map((alternative) => (
                <li key={alternative.id}>
                  <Link
                    href={`/${locale}/productos/${encodeURIComponent(alternative.handle)}`}
                    className="flex items-center justify-between gap-3 text-xs font-medium text-jovy-ink underline-offset-4 hover:underline"
                  >
                    <span className="min-w-0 truncate">
                      {alternative.title}
                      {visibleVariantTitle(alternative.variantTitle) ? ` · ${visibleVariantTitle(alternative.variantTitle)}` : ""}
                    </span>
                    <span className="shrink-0 font-semibold">
                      {formatMoney(alternative.price, alternative.currencyCode, locale)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <Link href={`/${locale}/productos/${encodeURIComponent(productHandle)}`} className="mt-2 inline-flex min-h-8 items-center text-xs text-jovy-ink-soft underline underline-offset-4">
            {spanish ? "Ver ficha completa" : "View full product page"}
          </Link>
        </div>
      ) : null}
    </div>
  )
}
