"use client"

import { useEffect, useState } from "react"

import { Button, Card, SectionTitle, TextField } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"

import { jsonRequest } from "@/features/commerce/account-request"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"

export function AccountProfileView({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const { customer, refreshCustomer, busy: accountBusy } = useAccount()
  const { notify } = useToast()
  const [fields, setFields] = useState({
    first_name: customer.first_name ?? "",
    last_name: customer.last_name ?? "",
    phone: customer.phone ?? "",
  })
  const [errors, setErrors] = useState<Partial<Record<keyof typeof fields, string>>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [marketing, setMarketing] = useState<boolean | null>(null)
  const [marketingBusy, setMarketingBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void jsonRequest<{ marketingEmail: boolean }>("/api/account/notices", { signal: controller.signal })
      .then((value) => { if (!controller.signal.aborted) setMarketing(value.marketingEmail) })
      .catch(() => { if (!controller.signal.aborted) setMarketing(null) })
    return () => controller.abort()
  }, [])

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Partial<Record<keyof typeof fields, string>> = {}
    if (!fields.first_name.trim()) next.first_name = spanish ? "Este campo es obligatorio." : "This field is required."
    if (!fields.last_name.trim()) next.last_name = spanish ? "Este campo es obligatorio." : "This field is required."
    setErrors(next)
    if (Object.keys(next).length) return

    setBusy(true)
    setError("")
    try {
      await jsonRequest("/api/account", {
        method: "PATCH",
        body: JSON.stringify({ first_name: fields.first_name, last_name: fields.last_name, phone: fields.phone }),
      })
      await refreshCustomer()
      notify({ title: spanish ? "Perfil actualizado" : "Profile updated" })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo guardar el perfil." : "The profile could not be saved."))
    } finally {
      setBusy(false)
    }
  }

  async function saveMarketing(enabled: boolean) {
    setMarketingBusy(true)
    try {
      const result = await jsonRequest<{ marketingEmail: boolean }>("/api/account/notices", {
        method: "POST",
        body: JSON.stringify({ action: "set_marketing_email", enabled }),
      })
      setMarketing(result.marketingEmail)
      notify({ title: spanish ? "Preferencias guardadas" : "Preferences saved" })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo guardar la preferencia." : "The preference could not be saved."))
    } finally {
      setMarketingBusy(false)
    }
  }

  return (
    <div className="grid gap-5">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight text-jovy-ink">{spanish ? "Mi perfil" : "My profile"}</h2>
        <p className="mt-1 text-sm leading-6 text-jovy-ink-soft">
          {spanish ? "Mantén tus datos al día. El correo de acceso se mantiene protegido." : "Keep your details up to date. Your sign-in email stays protected."}
        </p>
      </header>

      {error ? <p role="alert" className="rounded-xl border border-jovy-danger/30 bg-jovy-danger-soft px-4 py-3 text-sm text-jovy-danger">{error}</p> : null}

      <Card>
        <SectionTitle>{spanish ? "Datos personales" : "Personal details"}</SectionTitle>
        <form onSubmit={save} className="mt-4 grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={spanish ? "Nombre" : "First name"} name="first_name" autoComplete="given-name"
              value={fields.first_name} error={errors.first_name}
              onChange={(event) => { setFields((current) => ({ ...current, first_name: event.target.value })); setErrors((current) => ({ ...current, first_name: undefined })) }} />
            <TextField label={spanish ? "Apellidos" : "Last name"} name="last_name" autoComplete="family-name"
              value={fields.last_name} error={errors.last_name}
              onChange={(event) => { setFields((current) => ({ ...current, last_name: event.target.value })); setErrors((current) => ({ ...current, last_name: undefined })) }} />
          </div>
          <TextField label={spanish ? "Teléfono" : "Phone"} name="phone" type="tel" autoComplete="tel" optional optionalLabel={spanish ? "Opcional" : "Optional"}
            hint={spanish ? "Solo lo usamos para avisarte del pedido." : "We only use it to contact you about your order."}
            value={fields.phone} onChange={(event) => setFields((current) => ({ ...current, phone: event.target.value }))} />
          <Button type="submit" disabled={busy || accountBusy}>{busy ? (spanish ? "Guardando…" : "Saving…") : (spanish ? "Guardar cambios" : "Save changes")}</Button>
        </form>
      </Card>

      <Card>
        <SectionTitle>{spanish ? "Datos de acceso" : "Sign-in details"}</SectionTitle>
        <div className="mt-4 grid gap-2">
          <p className="text-sm font-semibold text-jovy-ink">{spanish ? "Correo electrónico" : "Email address"}</p>
          <p className="break-all rounded-xl border border-jovy-ink-line bg-jovy-sand px-3.5 py-3 text-base text-jovy-ink-soft">{customer.email}</p>
          <p className="text-xs leading-5 text-jovy-ink-soft">
            {spanish
              ? "El correo de acceso no se puede cambiar desde aquí mientras no exista un flujo verificado de cambio."
              : "The sign-in email cannot be changed here until a verified change flow exists."}
          </p>
        </div>
      </Card>

      <Card>
        <SectionTitle>{spanish ? "Preferencias" : "Preferences"}</SectionTitle>
        <div className="mt-3 grid gap-3">
          <p className="text-sm leading-6 text-jovy-ink-soft">
            {spanish
              ? "Las novedades de tus pedidos aparecen en tu cuenta. Puedes elegir si quieres promociones por correo cuando habilitemos ese envío."
              : "Order updates appear in your account. You can choose whether to receive email promotions when that channel is enabled."}
          </p>
          <label className="flex min-h-11 items-center gap-3 text-sm text-jovy-ink">
            <input
              type="checkbox"
              className="h-5 w-5 accent-jovy-teal-deep"
              checked={marketing === true}
              disabled={marketing === null || marketingBusy}
              onChange={(event) => void saveMarketing(event.target.checked)}
            />
            {spanish ? "Quiero recibir promociones por correo." : "Send me email promotions."}
          </label>
          {marketing === null ? <p className="text-xs text-jovy-ink-soft">{spanish ? "No se pudo leer esta preferencia." : "This preference could not be read."}</p> : null}
        </div>
      </Card>
    </div>
  )
}
