"use client"

import { useEffect, useState } from "react"

import { Alert } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"

import { jsonRequest } from "@/features/commerce/account-request"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"
import {
  errorMessageOr,
  initialProfileFields,
  profileFullName,
  validateProfileFields,
  type ProfileFieldErrors,
  type ProfileFields,
} from "./profile-view-model"
import {
  PersonalDetailsCard,
  PreferencesCard,
  ProfileSummaryCard,
  SignInDetailsCard,
} from "./profile-view-parts"

export function AccountProfileView({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const { customer, refreshCustomer, busy: accountBusy } = useAccount()
  const { notify } = useToast()
  const [fields, setFields] = useState<ProfileFields>(() => initialProfileFields(customer))
  const [errors, setErrors] = useState<ProfileFieldErrors>({})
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

  function updateField(field: keyof ProfileFields, value: string) {
    setFields((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSaved(false)
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = validateProfileFields(fields, spanish)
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
      setError(errorMessageOr(reason, spanish ? "No se pudo guardar el perfil." : "The profile could not be saved."))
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
      setError(errorMessageOr(reason, spanish ? "No se pudo guardar la preferencia." : "The preference could not be saved."))
    } finally {
      setMarketingBusy(false)
    }
  }

  const fullName = profileFullName(fields)
  const marketingDirty = marketing !== null && savedMarketing !== null && marketing !== savedMarketing

  return (
    <div className="grid gap-5">
      <header>
        <h2 className="account-heading">{spanish ? "Mi perfil" : "My profile"}</h2>
        <p className="account-lead">
          {spanish ? "Mantén tus datos al día. El correo de acceso se mantiene protegido." : "Keep your details up to date. Your sign-in email stays protected."}
        </p>
      </header>

      <ProfileSummaryCard
        fields={fields}
        email={customer.email}
        fullName={fullName}
        spanish={spanish}
      />

      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
        <div className="grid gap-5">
          <PersonalDetailsCard
            fields={fields}
            errors={errors}
            saved={saved}
            busy={busy}
            accountBusy={accountBusy}
            spanish={spanish}
            onUpdateField={updateField}
            onSubmit={save}
          />
          <SignInDetailsCard email={customer.email} locale={locale} spanish={spanish} />
        </div>

        <PreferencesCard
          marketing={marketing}
          marketingBusy={marketingBusy}
          marketingDirty={marketingDirty}
          marketingNotice={marketingNotice}
          spanish={spanish}
          onChangeMarketing={(checked) => {
            setMarketing(checked)
            setMarketingNotice("")
          }}
          onSaveMarketing={() => void saveMarketing()}
        />
      </div>
    </div>
  )
}
