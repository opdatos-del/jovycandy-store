"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { RestockSubscription } from "@/lib/medusa/customer"

/**
 * Aviso interno de reposición. No envía correo ni reserva stock.
 * La API exige sesión de cliente; un invitado recibe el enlace de acceso.
 */
export function RestockButton({
  locale,
  variantId,
  compact = false,
}: {
  locale: Locale
  variantId: string
  compact?: boolean
}) {
  const spanish = locale === "es"
  const [subscription, setSubscription] = useState<RestockSubscription | null>(null)
  const [signedOut, setSignedOut] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    void fetch("/api/account/restock-subscriptions", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return
        const payload = await response.json() as { subscriptions?: RestockSubscription[] }
        if (!cancelled) {
          setSubscription(payload.subscriptions?.find((item) => item.variant_id === variantId) ?? null)
        }
      })
      .catch(() => undefined)
    return () => { cancelled = true }
  }, [variantId])

  async function subscribe() {
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/account/restock-subscriptions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "subscribe", variant_id: variantId }),
      })
      const payload = await response.json().catch(() => null) as { subscription?: RestockSubscription; message?: string } | null
      if (response.status === 401) {
        setSignedOut(true)
        return
      }
      if (!response.ok || !payload?.subscription) {
        throw new Error(payload?.message ?? (spanish ? "No se pudo activar el aviso." : "Could not enable the alert."))
      }
      setSubscription(payload.subscription)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo activar el aviso." : "Could not enable the alert."))
    } finally {
      setBusy(false)
    }
  }

  async function cancel() {
    if (!subscription) return
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/account/restock-subscriptions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "cancel", id: subscription.id }),
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { message?: string } | null
        throw new Error(payload?.message ?? (spanish ? "No se pudo cancelar el aviso." : "Could not cancel the alert."))
      }
      setSubscription(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo cancelar el aviso." : "Could not cancel the alert."))
    } finally {
      setBusy(false)
    }
  }

  if (signedOut) {
    return (
      <Link href={`/${locale}/cuenta`} className="inline-flex min-h-10 items-center text-xs font-semibold text-jovy-ink underline underline-offset-4">
        {spanish ? "Inicia sesión para avisarte" : "Sign in to get an alert"}
      </Link>
    )
  }

  return (
    <div className={compact ? "grid gap-1" : "grid gap-2"}>
      {subscription ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-jovy-teal-deep">
            {spanish ? "Aviso activo en tu cuenta" : "Alert active in your account"}
          </span>
          <button type="button" disabled={busy} onClick={() => void cancel()} className="min-h-9 text-xs text-jovy-ink-soft underline underline-offset-4 disabled:opacity-50">
            {spanish ? "Cancelar aviso" : "Cancel alert"}
          </button>
        </div>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => void subscribe()} disabled={busy} className="justify-self-start">
          {busy
            ? (spanish ? "Activando…" : "Enabling…")
            : (spanish ? "Avisarme en mi cuenta" : "Alert me in my account")}
        </Button>
      )}
      {error ? <p role="alert" className="text-xs text-jovy-danger">{error}</p> : null}
    </div>
  )
}
