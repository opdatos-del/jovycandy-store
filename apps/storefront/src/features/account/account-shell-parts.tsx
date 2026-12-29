"use client"

import Image from "next/image"
import Link from "next/link"

import { MapPinIcon } from "@/components/icons"
import { ArrowRightIcon, CartIcon, HeartIcon, LogOutIcon, UserIcon } from "@/components/icons-animated"
import { Alert, Button, Skeleton, TextField } from "@/components/ui/primitives"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { Customer } from "@/lib/medusa/customer"

import { AccountAvatar } from "./account-visuals"
import {
  accountNavLabels,
  type AuthFieldErrors,
  type AuthFields,
  type AuthMode,
} from "./account-shell-model"
import { PasswordField } from "./password-field"

const navItems = [
  { key: "dashboard", path: "", icon: "home" },
  { key: "orders", path: "/pedidos", icon: "orders" },
  { key: "lists", path: "/listas", icon: "lists" },
  { key: "addresses", path: "/direcciones", icon: "addresses" },
  { key: "profile", path: "/perfil", icon: "profile" },
  { key: "notices", path: "/notificaciones", icon: "notices" },
] as const

export function AccountLoadingScreen({ dictionary }: { dictionary: Dictionary }) {
  return (
    <div className="account-auth-page" aria-busy="true">
      <span className="sr-only">{dictionary.commerce.loading}</span>
      <div className="account-auth">
        <Skeleton className="account-auth__skeleton" />
        <div className="account-auth__panel grid gap-4">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-12 w-56 max-w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-40" />
        </div>
      </div>
    </div>
  )
}

function AuthBrandAside({ spanish }: { spanish: boolean }) {
  return (
    <aside className="account-auth__aside">
      <div className="account-auth__brand">
        <span className="account-auth__logo">
          <Image
            src="/assets/brand/logo/jovy-logo-480.webp"
            alt="Jovy"
            width={480}
            height={270}
            className="h-11 w-auto object-contain"
          />
        </span>
        <span className="account-kicker">
          {spanish ? "Tu espacio Jovy" : "Your Jovy space"}
        </span>
        <h2 className="account-auth__title">
          {spanish
            ? <>Un espacio para tus <em>antojos</em>.</>
            : <>A space for your <em>cravings</em>.</>}
        </h2>
        <p className="account-auth__copy">
          {spanish
            ? "Hechos para convivir, también cuando compras en línea."
            : "Made to share, online too."}
        </p>
      </div>

      <div className="account-auth__media">
        <span className="account-auth__photo">
          <Image
            src="/assets/catalog/products/gummi-bears-640.webp"
            alt=""
            width={640}
            height={640}
            className="h-full w-full object-contain"
          />
        </span>
        <Image
          src="/hechos-para-convivir.webp"
          alt="Hechos para convivir"
          width={400}
          height={400}
          className="account-auth__stamp"
        />
      </div>
    </aside>
  )
}

function VerificationPanel({
  dictionary,
  spanish,
  email,
  code,
  notice,
  error,
  busy,
  onCodeChange,
  onSubmit,
  onResend,
  onChangeEmail,
}: {
  dictionary: Dictionary
  spanish: boolean
  email: string
  code: string
  notice: string
  error: string
  busy: boolean
  onCodeChange: (value: string) => void
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
  onResend: () => void
  onChangeEmail: () => void
}) {
  return (
    <>
      <span className="account-kicker account-kicker--berry">
        {spanish ? "JovyCandy · Cuenta" : "JovyCandy · Account"}
      </span>
      <h1 className="account-title">
        {dictionary.account.verifyTitle}
      </h1>
      <p className="account-lead">
        {dictionary.account.verifyLead}{" "}
        <strong className="break-all font-semibold text-jovy-ink">{email}</strong>.
      </p>

      <form onSubmit={onSubmit} noValidate aria-busy={busy} className="mt-6 grid gap-4">
        <TextField
          label={dictionary.account.verificationCode}
          name="code"
          autoComplete="one-time-code"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          maxLength={200}
          value={code}
          onChange={(event) => onCodeChange(event.target.value.trim())}
        />
        {notice ? <Alert tone="info">{notice}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Button type="submit" size="lg" disabled={busy} className="w-full">
          {busy ? dictionary.commerce.processing : dictionary.account.verify}
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onResend}
            disabled={busy}
            className="account-link disabled:opacity-50"
          >
            {dictionary.account.resendCode}
          </button>
          <button
            type="button"
            onClick={onChangeEmail}
            disabled={busy}
            className="account-link disabled:opacity-50"
          >
            {dictionary.account.changeEmail}
          </button>
        </div>
      </form>
    </>
  )
}

function AuthTabs({
  dictionary,
  spanish,
  mode,
  onChangeMode,
}: {
  dictionary: Dictionary
  spanish: boolean
  mode: AuthMode
  onChangeMode: (mode: AuthMode) => void
}) {
  return (
    <div
      role="group"
      aria-label={spanish ? "Entrar o crear cuenta" : "Sign in or create account"}
      className="account-tabs"
    >
      {([
        ["login", dictionary.account.login],
        ["register", dictionary.account.register],
      ] as const).map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={() => onChangeMode(value)}
          className="account-tab"
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function AuthFormPanel({
  dictionary,
  spanish,
  locale,
  mode,
  auth,
  fieldErrors,
  notice,
  error,
  busy,
  onChangeMode,
  onUpdateAuth,
  onSubmit,
}: {
  dictionary: Dictionary
  spanish: boolean
  locale: Locale
  mode: AuthMode
  auth: AuthFields
  fieldErrors: AuthFieldErrors
  notice: string
  error: string
  busy: boolean
  onChangeMode: (mode: AuthMode) => void
  onUpdateAuth: (field: keyof AuthFields, value: string) => void
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
}) {
  return (
    <>
      <AuthTabs
        dictionary={dictionary}
        spanish={spanish}
        mode={mode}
        onChangeMode={onChangeMode}
      />

      <span className="account-kicker account-kicker--berry mt-6">
        {spanish ? "JovyCandy · Cuenta" : "JovyCandy · Account"}
      </span>
      <h1 className="account-title">
        {mode === "login" ? dictionary.account.loginTitle : dictionary.account.registerTitle}
      </h1>
      <p className="account-lead">
        {mode === "login" ? dictionary.account.loginLead : dictionary.account.registerLead}
      </p>

      <form onSubmit={onSubmit} noValidate aria-busy={busy} className="mt-6 grid gap-4">
        {mode === "register" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={dictionary.account.firstName} name="first_name" autoComplete="given-name"
              maxLength={80} value={auth.first_name} error={fieldErrors.first_name}
              onChange={(event) => onUpdateAuth("first_name", event.target.value)} />
            <TextField label={dictionary.account.lastName} name="last_name" autoComplete="family-name"
              maxLength={120} value={auth.last_name} error={fieldErrors.last_name}
              onChange={(event) => onUpdateAuth("last_name", event.target.value)} />
          </div>
        ) : null}
        <TextField
          label={dictionary.account.email}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          value={auth.email}
          error={fieldErrors.email}
          onChange={(event) => onUpdateAuth("email", event.target.value)}
        />
        <PasswordField
          label={dictionary.account.password}
          name="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={auth.password}
          error={fieldErrors.password}
          hint={mode === "register" ? (spanish ? "Usa al menos 8 caracteres." : "Use at least 8 characters.") : undefined}
          minLength={8}
          spanish={spanish}
          onChange={(value) => onUpdateAuth("password", value)}
        />
        {mode === "login" ? (
          <div className="-mt-1 text-right">
            <Link
              href={`/${locale}/restablecer`}
              className="account-link text-xs"
            >
              {dictionary.account.forgotPassword}
            </Link>
          </div>
        ) : null}
        {notice ? <Alert tone="success">{notice}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Button type="submit" size="lg" disabled={busy} className="w-full">
          {busy
            ? dictionary.commerce.processing
            : mode === "login"
              ? dictionary.account.login
              : dictionary.account.register}
        </Button>
      </form>
    </>
  )
}

function AuthNoteAndGuest({
  spanish,
  locale,
}: {
  spanish: boolean
  locale: Locale
}) {
  return (
    <>
      <p className="account-note">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" className="mt-0.5 shrink-0">
          <rect x="4" y="10" width="16" height="11" rx="2.5" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        {spanish
          ? "Tu sesión se guarda en una cookie HttpOnly. La contraseña nunca se almacena en el navegador."
          : "Your session is stored in an HttpOnly cookie. Your password is never stored in the browser."}
      </p>

      <div className="account-divider">
        <Link href={`/${locale}/catalogo`} className="account-link">
          {spanish ? "Seguir comprando como invitado" : "Continue as a guest"}
        </Link>
      </div>
    </>
  )
}

export function AccountAuthScreen({
  dictionary,
  spanish,
  locale,
  mode,
  auth,
  fieldErrors,
  notice,
  error,
  busy,
  verificationEmail,
  code,
  onChangeMode,
  onUpdateAuth,
  onSubmitAuth,
  onCodeChange,
  onSubmitVerification,
  onResendCode,
  onChangeEmail,
}: {
  dictionary: Dictionary
  spanish: boolean
  locale: Locale
  mode: AuthMode
  auth: AuthFields
  fieldErrors: AuthFieldErrors
  notice: string
  error: string
  busy: boolean
  verificationEmail: string | null
  code: string
  onChangeMode: (mode: AuthMode) => void
  onUpdateAuth: (field: keyof AuthFields, value: string) => void
  onSubmitAuth: (event: React.FormEvent<HTMLFormElement>) => void
  onCodeChange: (value: string) => void
  onSubmitVerification: (event: React.FormEvent<HTMLFormElement>) => void
  onResendCode: () => void
  onChangeEmail: () => void
}) {
  return (
    <div className="account-auth-page">
      <div className="account-auth">
        <AuthBrandAside spanish={spanish} />
        <div className="account-auth__panel">
          {verificationEmail !== null ? (
            <VerificationPanel
              dictionary={dictionary}
              spanish={spanish}
              email={verificationEmail}
              code={code}
              notice={notice}
              error={error}
              busy={busy}
              onCodeChange={onCodeChange}
              onSubmit={onSubmitVerification}
              onResend={onResendCode}
              onChangeEmail={onChangeEmail}
            />
          ) : (
            <AuthFormPanel
              dictionary={dictionary}
              spanish={spanish}
              locale={locale}
              mode={mode}
              auth={auth}
              fieldErrors={fieldErrors}
              notice={notice}
              error={error}
              busy={busy}
              onChangeMode={onChangeMode}
              onUpdateAuth={onUpdateAuth}
              onSubmit={onSubmitAuth}
            />
          )}
          <AuthNoteAndGuest spanish={spanish} locale={locale} />
        </div>
      </div>
    </div>
  )
}

export function AccountHero({
  customer,
  dictionary,
  spanish,
  busy,
  onLogout,
}: {
  customer: Customer
  dictionary: Dictionary
  spanish: boolean
  busy: boolean
  onLogout: () => void
}) {
  return (
    <header className="account-hero">
      <div className="account-hero__inner">
        <div className="account-hero__identity">
          <AccountAvatar
            firstName={customer.first_name}
            lastName={customer.last_name}
            email={customer.email}
          />
          <div className="min-w-0">
            <p className="account-hero__kicker">
              {spanish ? "Tu espacio Jovy" : "Your Jovy space"}
            </p>
            <h1 className="account-hero__title">
              {customer.first_name
                ? (spanish ? `Hola, ${customer.first_name}` : `Hello, ${customer.first_name}`)
                : dictionary.account.title}
            </h1>
            <p className="account-hero__email">{customer.email}</p>
          </div>
        </div>
        <Button
          variant="inverse"
          size="sm"
          onClick={onLogout}
          disabled={busy}
          className="account-hero__logout min-h-11"
          aria-label={dictionary.account.logout}
          title={dictionary.account.logout}
        >
          <LogOutIcon className="h-4 w-4 sm:hidden" />
          <span className="account-hero__logout-label">{dictionary.account.logout}</span>
        </Button>
      </div>
    </header>
  )
}

export function AccountNav({
  locale,
  spanish,
  pathname,
  dictionary,
}: {
  locale: Locale
  spanish: boolean
  pathname: string
  dictionary: Dictionary
}) {
  const base = `/${locale}/cuenta`
  const isActive = (path: string) => path === "" ? pathname === base : pathname.startsWith(`${base}${path}`)
  const labels = accountNavLabels(dictionary, spanish)

  return (
    <nav aria-label={spanish ? "Secciones de mi cuenta" : "Account sections"} className="account-nav">
      <div className="account-nav__panel">
        <ul className="account-nav__list">
          {navItems.map((item) => {
            const active = isActive(item.path)
            return (
              <li key={item.key} className="min-w-0">
                <Link
                  href={`${base}${item.path}`}
                  aria-current={active ? "page" : undefined}
                  className="account-nav__link"
                >
                  <span aria-hidden="true" className="account-nav__icon">
                    <NavIcon name={item.icon} />
                  </span>
                  <span className="min-w-0 truncate">{labels[item.key]}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="account-nav__extra">
        <Link
          href={`/${locale}/carrito`}
          className="account-nav__extra-link"
        >
          <CartIcon className="h-4 w-4" /> {spanish ? "Mi carrito" : "My cart"}
        </Link>
        <Link
          href={`/${locale}/catalogo`}
          className="account-nav__extra-link"
        >
          <ArrowRightIcon className="h-4 w-4" /> {spanish ? "Ir al catálogo" : "Go to catalog"}
        </Link>
      </div>
    </nav>
  )
}

function NavIcon({ name }: { name: string }) {
  const common = { className: "h-4 w-4 shrink-0", fill: "none", stroke: "currentColor", strokeWidth: 1.8, viewBox: "0 0 24 24", "aria-hidden": true } as const
  if (name === "orders") return <svg {...common}><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z" /><path d="M4 7.5l8 4.5 8-4.5M12 12v9" /></svg>
  if (name === "lists") return <HeartIcon className="h-4 w-4 shrink-0" />
  if (name === "addresses") return <MapPinIcon className="h-4 w-4 shrink-0" />
  if (name === "profile") return <UserIcon className="h-4 w-4 shrink-0" />
  if (name === "notices") return <svg {...common}><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
  return <svg {...common}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></svg>
}
