"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { LockIcon } from "@/components/icons"
import { BellIcon, CheckIcon, UserIcon } from "@/components/icons-animated"
import {
  Alert,
  Button,
  Card,
  StatusBadge,
  TextField,
  ToggleSwitch,
  buttonClass,
} from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"

import { jsonRequest } from "@/features/commerce/account-request"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"
import { AccountAvatar, AccountSectionHeading } from "./account-visuals"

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
  const [saved, setSaved] = useState(false)
  const [marketing, setMarketing] = useState<boolean | null>(null)
  const [savedMarketing, setSavedMarketing] = useState<boolean | null>(null)
  const [marketingBusy, setMarketingBusy] = useState(false)
  const [marketingNotice, setMarketingNotice] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    void jsonRequest<{ marketingEmail: boolean }>("/api/account/notices", { signal: controller.signal })
      .then((value) => {
        if (controller.signal.aborted) return
        setMarketing(value.marketingEmail)
        setSavedMarketing(value.marketingEmail)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setMarketing(null)
        setSavedMarketing(null)
      })
    return () => controller.abort()
  }, [])

  function updateField(field: keyof typeof fields, value: string) {
    setFields((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSaved(false)
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Partial<Record<keyof typeof fields, string>> = {}
    if (!fields.first_name.trim()) next.first_name = spanish ? "Este campo es obligatorio." : "This field is required."
    if (!fields.last_name.trim()) next.last_name = spanish ? "Este campo es obligatorio." : "This field is required."
    setErrors(next)
    if (Object.keys(next).length) return

    setBusy(true)
    setError("")
    setSaved(false)
    try {
      await jsonRequest("/api/account", {
        method: "PATCH",
        body: JSON.stringify({ first_name: fields.first_name, last_name: fields.last_name, phone: fields.phone }),
      })
      await refreshCustomer()
      setSaved(true)
      notify({ title: spanish ? "Perfil actualizado" : "Profile updated" })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo guardar el perfil." : "The profile could not be saved."))
    } finally {
      setBusy(false)
    }
  }

  async function saveMarketing() {
    if (marketing === null || marketingBusy) return
    setMarketingBusy(true)
    setError("")
    setMarketingNotice("")
    try {
      const result = await jsonRequest<{ marketingEmail: boolean }>("/api/account/notices", {
        method: "POST",
        body: JSON.stringify({ action: "set_marketing_email", enabled: marketing }),
      })
      setMarketing(result.marketingEmail)
      setSavedMarketing(result.marketingEmail)
      setMarketingNotice(spanish ? "Preferencia guardada." : "Preference saved.")
      notify({ title: spanish ? "Preferencias guardadas" : "Preferences saved" })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo guardar la preferencia." : "The preference could not be saved."))
    } finally {
      setMarketingBusy(false)
    }
  }

  const fullName = [fields.first_name, fields.last_name].map((part) => part.trim()).filter(Boolean).join(" ")
  const marketingDirty = marketing !== null && savedMarketing !== null && marketing !== savedMarketing

  return (
    <div className="grid gap-5">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight text-jovy-ink">{spanish ? "Mi perfil" : "My profile"}</h2>
        <p className="mt-1 text-sm leading-6 text-jovy-ink-soft">
          {spanish ? "Mantén tus datos al día. El correo de acceso se mantiene protegido." : "Keep your details up to date. Your sign-in email stays protected."}
        </p>
      </header>

      <Card className="relative overflow-hidden p-5 sm:p-6">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-jovy-teal-soft" />
        <div className="relative flex flex-wrap items-center gap-4">
          <AccountAvatar size="lg" firstName={fields.first_name} lastName={fields.last_name} email={customer.email} />
          <div className="min-w-0 flex-1">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-jovy-teal-deep">
              {spanish ? "Cuenta Jovy" : "Jovy account"}
            </p>
            <p className="mt-0.5 break-words text-xl font-semibold text-jovy-ink">
              {fullName || (spanish ? "Tu perfil" : "Your profile")}
            </p>
            <p className="mt-0.5 break-all text-sm text-jovy-ink-soft">{customer.email}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-jovy-teal/40 bg-white px-3 py-1 text-xs font-semibold text-jovy-teal-deep">
            <CheckIcon className="h-3.5 w-3.5" />
            {spanish ? "Sesión iniciada" : "Signed in"}
          </span>
        </div>
      </Card>

      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
        <div className="grid gap-5">
          <Card>
            <AccountSectionHeading
              icon={<UserIcon className="h-5 w-5" />}
              title={spanish ? "Datos personales" : "Personal details"}
              description={spanish ? "Así te saludamos y te contactamos sobre tus pedidos." : "Used to greet you and contact you about your orders."}
            />
            <form onSubmit={save} noValidate className="mt-5 grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={spanish ? "Nombre" : "First name"}
                  name="first_name"
                  autoComplete="given-name"
                  value={fields.first_name}
                  error={errors.first_name}
                  onChange={(event) => updateField("first_name", event.target.value)}
                />
                <TextField
                  label={spanish ? "Apellidos" : "Last name"}
                  name="last_name"
                  autoComplete="family-name"
                  value={fields.last_name}
                  error={errors.last_name}
                  onChange={(event) => updateField("last_name", event.target.value)}
                />
              </div>
              <TextField
                label={spanish ? "Teléfono" : "Phone"}
                name="phone"
                type="tel"
                autoComplete="tel"
                optional
                optionalLabel={spanish ? "Opcional" : "Optional"}
                hint={spanish ? "Solo lo usamos para avisarte del pedido." : "We only use it to contact you about your order."}
                value={fields.phone}
                onChange={(event) => updateField("phone", event.target.value)}
              />
              {saved ? (
                <Alert tone="success">
                  <span className="inline-flex items-center gap-2">
                    <CheckIcon className="h-4 w-4" />
                    {spanish ? "Cambios guardados." : "Changes saved."}
                  </span>
                </Alert>
              ) : null}
              <div>
                <Button type="submit" disabled={busy || accountBusy} className="w-full sm:w-auto">
                  {busy ? (spanish ? "Guardando…" : "Saving…") : (spanish ? "Guardar cambios" : "Save changes")}
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <AccountSectionHeading
              icon={<LockIcon className="h-5 w-5" />}
              title={spanish ? "Datos de acceso" : "Sign-in details"}
              description={spanish ? "Tu correo de acceso está protegido." : "Your sign-in email stays protected."}
            />
            <div className="mt-5 grid gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-jovy-ink-line bg-white px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-jovy-ink-soft">
                    {spanish ? "Correo electrónico" : "Email address"}
                  </p>
                  <p className="mt-0.5 break-all text-sm font-medium text-jovy-ink">{customer.email}</p>
                </div>
                <StatusBadge tone="success">
                  <LockIcon className="mr-1 h-3 w-3" />
                  {spanish ? "Protegido" : "Protected"}
                </StatusBadge>
              </div>
              <p className="text-xs leading-5 text-jovy-ink-soft">
                {spanish
                  ? "El correo de acceso no se puede cambiar desde aquí mientras no exista un flujo verificado de cambio."
                  : "The sign-in email cannot be changed here until a verified change flow exists."}
              </p>
              <Link href={`/${locale}/restablecer`} className={`${buttonClass("secondary", "sm")} min-h-11 w-fit`}>
                {spanish ? "Restablecer contraseña" : "Reset password"}
              </Link>
            </div>
          </Card>
        </div>

        <Card className="grid content-start gap-4">
          <AccountSectionHeading
            icon={<BellIcon className="h-5 w-5" />}
            title={spanish ? "Preferencias" : "Preferences"}
            description={spanish ? "Elige cómo quieres saber de JovyCandy." : "Choose how you hear from JovyCandy."}
          />
          <p className="text-sm leading-6 text-jovy-ink-soft">
            {spanish
              ? "Las novedades de tus pedidos aparecen en tu cuenta. Puedes elegir si quieres promociones por correo cuando habilitemos ese envío."
              : "Order updates appear in your account. You can choose whether to receive email promotions when that channel is enabled."}
          </p>
          {marketing === null ? (
            <Alert tone="info">{spanish ? "No se pudo leer esta preferencia." : "This preference could not be read."}</Alert>
          ) : (
            <ToggleSwitch
              label={spanish ? "Quiero recibir promociones por correo." : "Send me email promotions."}
              description={spanish ? "Cuando habilitemos ese envío, podrás desactivarlo cuando quieras." : "When that channel is enabled, you can turn it off anytime."}
              checked={marketing}
              disabled={marketingBusy}
              onChange={(checked) => { setMarketing(checked); setMarketingNotice("") }}
            />
          )}
          {marketing !== null ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" className="min-h-11" onClick={() => void saveMarketing()} disabled={!marketingDirty || marketingBusy}>
                {marketingBusy ? (spanish ? "Guardando…" : "Saving…") : (spanish ? "Guardar preferencia" : "Save preference")}
              </Button>
              {marketingNotice ? (
                <p role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-jovy-teal-deep">
                  <CheckIcon className="h-4 w-4" />
                  {marketingNotice}
                </p>
              ) : null}
              {marketingDirty && !marketingBusy ? (
                <p role="status" className="text-xs text-jovy-ink-soft">
                  {spanish ? "Tienes un cambio sin guardar." : "You have an unsaved change."}
                </p>
              ) : null}
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  )
}
