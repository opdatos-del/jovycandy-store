"use client"

import Link from "next/link"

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

import { AccountAvatar, AccountSectionHeading } from "./account-visuals"
import type { ProfileFieldErrors, ProfileFields } from "./profile-view-model"

export function ProfileSummaryCard({
  fields,
  email,
  fullName,
  spanish,
}: {
  fields: ProfileFields
  email: string
  fullName: string
  spanish: boolean
}) {
  return (
    <Card className="account-profile-card relative overflow-hidden p-5 sm:p-6">
      <div className="relative flex flex-wrap items-center gap-4">
        <AccountAvatar size="lg" firstName={fields.first_name} lastName={fields.last_name} email={email} />
        <div className="min-w-0 flex-1">
          <span className="account-kicker">
            {spanish ? "Cuenta Jovy" : "Jovy account"}
          </span>
          <p className="account-heading-sm mt-2 break-words">
            {fullName || (spanish ? "Tu perfil" : "Your profile")}
          </p>
          <p className="mt-0.5 break-all text-sm text-jovy-ink-soft">{email}</p>
        </div>
        <span className="account-pill basis-full sm:basis-auto">
          <CheckIcon className="h-3.5 w-3.5" />
          {spanish ? "Sesión iniciada" : "Signed in"}
        </span>
      </div>
    </Card>
  )
}

export function PersonalDetailsCard({
  fields,
  errors,
  saved,
  busy,
  accountBusy,
  spanish,
  onUpdateField,
  onSubmit,
}: {
  fields: ProfileFields
  errors: ProfileFieldErrors
  saved: boolean
  busy: boolean
  accountBusy: boolean
  spanish: boolean
  onUpdateField: (field: keyof ProfileFields, value: string) => void
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
}) {
  return (
    <Card>
      <AccountSectionHeading
        icon={<UserIcon className="h-5 w-5" />}
        title={spanish ? "Datos personales" : "Personal details"}
        description={spanish ? "Así te saludamos y te contactamos sobre tus pedidos." : "Used to greet you and contact you about your orders."}
      />
      <form onSubmit={onSubmit} noValidate className="mt-5 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={spanish ? "Nombre" : "First name"}
            name="first_name"
            autoComplete="given-name"
            value={fields.first_name}
            error={errors.first_name}
            onChange={(event) => onUpdateField("first_name", event.target.value)}
          />
          <TextField
            label={spanish ? "Apellidos" : "Last name"}
            name="last_name"
            autoComplete="family-name"
            value={fields.last_name}
            error={errors.last_name}
            onChange={(event) => onUpdateField("last_name", event.target.value)}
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
          onChange={(event) => onUpdateField("phone", event.target.value)}
        />
        {saved ? (
          <Alert tone="success">
            <div className="inline-flex items-center gap-2">
              <CheckIcon className="h-4 w-4" />
              {spanish ? "Cambios guardados." : "Changes saved."}
            </div>
          </Alert>
        ) : null}
        <div>
          <Button type="submit" disabled={busy || accountBusy} className="w-full sm:w-auto">
            {busy ? (spanish ? "Guardando…" : "Saving…") : (spanish ? "Guardar cambios" : "Save changes")}
          </Button>
        </div>
      </form>
    </Card>
  )
}

export function SignInDetailsCard({
  email,
  locale,
  spanish,
}: {
  email: string
  locale: Locale
  spanish: boolean
}) {
  return (
    <Card>
      <AccountSectionHeading
        icon={<LockIcon className="h-5 w-5" />}
        title={spanish ? "Datos de acceso" : "Sign-in details"}
        description={spanish ? "Tu correo de acceso está protegido." : "Your sign-in email stays protected."}
      />
      <div className="mt-5 grid gap-3">
        <div className="account-field-box flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-jovy-ink-soft">
              {spanish ? "Correo electrónico" : "Email address"}
            </p>
            <p className="mt-0.5 break-all text-sm font-medium text-jovy-ink">{email}</p>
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
        <Link href={`/${locale}/restablecer`} className={`${buttonClass("secondary", "sm")} min-h-11 w-full justify-center sm:w-fit`}>
          {spanish ? "Restablecer contraseña" : "Reset password"}
        </Link>
      </div>
    </Card>
  )
}

function MarketingPreferenceControl({
  marketing,
  marketingBusy,
  spanish,
  onChangeMarketing,
}: {
  marketing: boolean | null
  marketingBusy: boolean
  spanish: boolean
  onChangeMarketing: (checked: boolean) => void
}) {
  if (marketing === null) {
    return (
      <Alert tone="info">{spanish ? "No se pudo leer esta preferencia." : "This preference could not be read."}</Alert>
    )
  }
  return (
    <ToggleSwitch
      label={spanish ? "Quiero recibir promociones por correo." : "Send me email promotions."}
      description={spanish ? "Cuando habilitemos ese envío, podrás desactivarlo cuando quieras." : "When that channel is enabled, you can turn it off anytime."}
      checked={marketing}
      disabled={marketingBusy}
      onChange={onChangeMarketing}
    />
  )
}

function MarketingSaveRow({
  marketing,
  marketingBusy,
  marketingDirty,
  marketingNotice,
  spanish,
  onSaveMarketing,
}: {
  marketing: boolean | null
  marketingBusy: boolean
  marketingDirty: boolean
  marketingNotice: string
  spanish: boolean
  onSaveMarketing: () => void
}) {
  if (marketing === null) return null
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm" className="min-h-11 w-full sm:w-auto" onClick={onSaveMarketing} disabled={!marketingDirty || marketingBusy}>
        {marketingBusy ? (spanish ? "Guardando…" : "Saving…") : (spanish ? "Guardar preferencia" : "Save preference")}
      </Button>
      {marketingNotice ? (
        <span role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-jovy-teal-deep">
          <CheckIcon className="h-4 w-4" />
          {marketingNotice}
        </span>
      ) : null}
      {marketingDirty && !marketingBusy ? (
        <p role="status" className="text-xs text-jovy-ink-soft">
          {spanish ? "Tienes un cambio sin guardar." : "You have an unsaved change."}
        </p>
      ) : null}
    </div>
  )
}

export function PreferencesCard({
  marketing,
  marketingBusy,
  marketingDirty,
  marketingNotice,
  spanish,
  onChangeMarketing,
  onSaveMarketing,
}: {
  marketing: boolean | null
  marketingBusy: boolean
  marketingDirty: boolean
  marketingNotice: string
  spanish: boolean
  onChangeMarketing: (checked: boolean) => void
  onSaveMarketing: () => void
}) {
  return (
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
      <MarketingPreferenceControl
        marketing={marketing}
        marketingBusy={marketingBusy}
        spanish={spanish}
        onChangeMarketing={onChangeMarketing}
      />
      <MarketingSaveRow
        marketing={marketing}
        marketingBusy={marketingBusy}
        marketingDirty={marketingDirty}
        marketingNotice={marketingNotice}
        spanish={spanish}
        onSaveMarketing={onSaveMarketing}
      />
    </Card>
  )
}
