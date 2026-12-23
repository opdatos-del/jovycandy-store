"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"

import { MapPinIcon } from "@/components/icons"
import { ArrowRightIcon, CartIcon, HeartIcon, UserIcon } from "@/components/icons-animated"
import { Alert, Button, Skeleton, TextField } from "@/components/ui/primitives"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { Customer } from "@/lib/medusa/customer"
import { safeNextPath } from "@/lib/security/safe-next-path"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"
import { useToast } from "@/features/commerce/toast-provider"

import { AccountContext } from "./account-context"
import { AccountAvatar } from "./account-visuals"
import { PasswordField } from "./password-field"

type Props = {
  locale: Locale
  dictionary: Dictionary
  children: ReactNode
}

const navItems = [
  { key: "dashboard", path: "", icon: "home" },
  { key: "orders", path: "/pedidos", icon: "orders" },
  { key: "lists", path: "/listas", icon: "lists" },
  { key: "addresses", path: "/direcciones", icon: "addresses" },
  { key: "profile", path: "/perfil", icon: "profile" },
  { key: "notices", path: "/notificaciones", icon: "notices" },
] as const

function currentNextPath(locale: Locale) {
  if (typeof window === "undefined") return null
  return safeNextPath(new URLSearchParams(window.location.search).get("next"), locale)
}

export function AccountShell({ locale, dictionary, children }: Props) {
  const spanish = locale === "es"
  const router = useRouter()
  const pathname = usePathname()
  const { refresh: refreshCart } = useCommerce()
  const { notify } = useToast()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<"login" | "register">("login")
  const [auth, setAuth] = useState({ email: "", password: "", first_name: "", last_name: "" })
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof typeof auth, string>>>({})
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [verification, setVerification] = useState<{ email: string } | null>(null)
  const [code, setCode] = useState("")
  const nextRedirectRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    void jsonRequest<{
      customer: Customer | null
      verificationPending?: { email: string } | null
    }>("/api/account")
      .then(({ customer, verificationPending }) => {
        if (cancelled) return
        setCustomer(customer)
        if (verificationPending) setVerification({ email: verificationPending.email })
      })
      .catch(() => { if (!cancelled) setCustomer(null) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (loading || !customer || nextRedirectRef.current) return
    const target = currentNextPath(locale)
    if (!target) return
    nextRedirectRef.current = true
    // Navegación completa: evita reutilizar la ficha cacheada como invitado.
    window.location.replace(target)
  }, [customer, loading, locale])

  const labels = useMemo(() => ({
    dashboard: spanish ? "Resumen" : "Overview",
    orders: dictionary.account.orders,
    lists: spanish ? "Mis listas" : "My lists",
    addresses: dictionary.account.addresses,
    profile: dictionary.account.profile,
    notices: spanish ? "Notificaciones" : "Notifications",
  }), [dictionary.account.addresses, dictionary.account.orders, dictionary.account.profile, spanish])

  function changeMode(next: "login" | "register") {
    setMode(next)
    setError("")
    setNotice("")
    setFieldErrors({})
    // No conservar la contraseña al cambiar de formulario.
    setAuth((current) => ({ ...current, password: "" }))
  }

  function updateAuth(field: keyof typeof auth, value: string) {
    setAuth((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  function validateAuth() {
    const next: Partial<Record<keyof typeof auth, string>> = {}
    if (mode === "register") {
      if (!auth.first_name.trim()) next.first_name = spanish ? "Escribe tu nombre." : "Enter your first name."
      if (!auth.last_name.trim()) next.last_name = spanish ? "Escribe tus apellidos." : "Enter your last name."
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(auth.email.trim())) {
      next.email = spanish ? "Escribe un correo válido." : "Enter a valid email."
    }
    if (auth.password.length < 8) {
      next.password = spanish ? "La contraseña debe tener al menos 8 caracteres." : "Password must be at least 8 characters."
    }
    setFieldErrors(next)
    const firstInvalid = Object.keys(next)[0]
    if (firstInvalid) document.getElementById(firstInvalid)?.focus()
    return !firstInvalid
  }

  async function submitAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setNotice("")
    if (!validateAuth()) return
    setBusy(true)
    try {
      const path = mode === "login" ? "/api/account" : "/api/account/register"
      const result = await jsonRequest<{
        customer?: Customer | null
        verificationRequired?: boolean
        email?: string
      }>(path, {
        method: "POST",
        body: JSON.stringify({
          ...auth,
          email: auth.email.trim().toLowerCase(),
          first_name: auth.first_name.trim(),
          last_name: auth.last_name.trim(),
        }),
      })
      if (result.verificationRequired) {
        // La contraseña se conserva solo en memoria para completar el OTP.
        setVerification({ email: result.email ?? auth.email.trim().toLowerCase() })
        setCode("")
        setNotice("")
        return
      }
      const nextTarget = result.customer ? currentNextPath(locale) : null
      if (nextTarget) nextRedirectRef.current = true
      setCustomer(result.customer ?? null)
      setAuth({ email: "", password: "", first_name: "", last_name: "" })
      setFieldErrors({})
      notify({ title: dictionary.commerce.sessionStarted })
      await refreshCart()
      if (nextTarget) {
        window.location.replace(nextTarget)
        return
      }
      const hash = window.location.hash.replace("#", "")
      const alias: Record<string, string> = {
        pedidos: "/pedidos",
        listas: "/listas",
        direcciones: "/direcciones",
        perfil: "/perfil",
        notificaciones: "/notificaciones",
      }
      if (alias[hash]) router.replace(`/${locale}/cuenta${alias[hash]}`)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : dictionary.commerce.error
      setError(message)
      notify({ title: dictionary.commerce.cartError, description: message, tone: "error" })
    } finally {
      setBusy(false)
    }
  }

  async function submitVerification(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setNotice("")
    const normalized = code.trim()
    if (!/^[A-Za-z0-9_-]{20,200}$/.test(normalized)) {
      setError(spanish ? "Escribe el código que recibiste por correo." : "Enter the code you received by email.")
      return
    }
    const pendingEmail = verification?.email ?? auth.email
    setBusy(true)
    try {
      const result = await jsonRequest<{
        customer?: Customer | null
        loginRequired?: boolean
        email?: string
      }>("/api/account/verification/confirm", {
        method: "POST",
        body: JSON.stringify({ code: normalized, password: auth.password }),
      })
      setVerification(null)
      setCode("")
      if (result.customer) {
        const nextTarget = currentNextPath(locale)
        if (nextTarget) nextRedirectRef.current = true
        setCustomer(result.customer)
        setAuth({ email: "", password: "", first_name: "", last_name: "" })
        notify({ title: dictionary.commerce.sessionStarted })
        await refreshCart()
        if (nextTarget) {
          window.location.replace(nextTarget)
          return
        }
      } else {
        setMode("login")
        setAuth((current) => ({
          ...current,
          email: result.email ?? pendingEmail,
          password: "",
        }))
        setNotice(dictionary.account.verifiedLogin)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : dictionary.commerce.error)
    } finally {
      setBusy(false)
    }
  }

  async function resendCode() {
    setError("")
    setNotice("")
    setBusy(true)
    try {
      await jsonRequest("/api/account/verification/request", { method: "POST" })
      setNotice(dictionary.account.codeSent)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : dictionary.commerce.error)
    } finally {
      setBusy(false)
    }
  }

  function changeEmail() {
    setVerification(null)
    setCode("")
    setError("")
    setNotice("")
    setAuth((current) => ({ ...current, password: "" }))
  }

  const refreshCustomer = async () => {
    const result = await jsonRequest<{ customer: Customer | null }>("/api/account")
    setCustomer(result.customer)
    return result.customer
  }

  const logout = async () => {
    setBusy(true)
    try {
      await jsonRequest("/api/account", { method: "DELETE" })
      setCustomer(null)
      // Tras cerrar sesión se vuelve al formulario de acceso, no al de registro.
      setMode("login")
      setAuth({ email: "", password: "", first_name: "", last_name: "" })
      setFieldErrors({})
      setError("")
      setNotice("")
      setVerification(null)
      setCode("")
      notify({ title: dictionary.commerce.sessionClosed, tone: "info" })
      await refreshCart()
      nextRedirectRef.current = false
      router.replace(`/${locale}/cuenta`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : dictionary.commerce.error)
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl" aria-busy="true">
        <span className="sr-only">{dictionary.commerce.loading}</span>
        <div className="grid overflow-hidden jovy-card jovy-card--lg lg:grid-cols-[0.92fr_1.08fr]">
          <Skeleton className="hidden min-h-[560px] rounded-none lg:block" />
          <div className="grid gap-4 p-6 sm:p-8">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-40" />
          </div>
        </div>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <div className="overflow-hidden jovy-card jovy-card--lg">
          <div className="grid lg:grid-cols-[0.92fr_1.08fr]">
            <aside className="relative hidden min-h-[560px] flex-col overflow-hidden bg-jovy-ink p-8 text-white lg:flex">
              <span aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-jovy-teal/25 blur-2xl" />
              <span aria-hidden="true" className="pointer-events-none absolute -left-24 bottom-10 h-72 w-72 rounded-full border border-white/10" />
              <span aria-hidden="true" className="pointer-events-none absolute right-10 top-40 h-3 w-3 rounded-full bg-jovy-berry" />

              <div className="relative z-10">
                <span className="inline-flex rounded-2xl bg-white p-2.5 shadow-jovy-float">
                  <Image
                    src="/assets/brand/logo/jovy-logo-480.webp"
                    alt="Jovy"
                    width={480}
                    height={270}
                    className="h-11 w-auto object-contain"
                  />
                </span>
                <p className="mt-8 text-xs font-semibold uppercase tracking-[0.22em] text-jovy-teal-soft">
                  {spanish ? "Tu espacio Jovy" : "Your Jovy space"}
                </p>
                <h2 className="mt-3 max-w-xs text-3xl font-semibold leading-tight tracking-tight">
                  {spanish ? "Un espacio para tus antojos." : "A space for your cravings."}
                </h2>
                <p className="mt-3 max-w-xs text-sm leading-6 text-white/75">
                  {spanish
                    ? "Hechos para convivir, también cuando compras en línea."
                    : "Made to share, online too."}
                </p>
              </div>

              <div className="relative z-10 mt-auto flex items-end justify-between gap-4 pt-10">
                <span className="grid h-48 w-48 place-items-center rounded-full bg-jovy-cream/95 p-4 shadow-jovy-float">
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
                  className="h-24 w-auto object-contain"
                />
              </div>
            </aside>

            <div className="p-5 sm:p-8">
              {verification ? (
                <>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-jovy-berry">
                    {spanish ? "JovyCandy · Cuenta" : "JovyCandy · Account"}
                  </p>
                  <h1 className="mt-2 text-3xl font-semibold tracking-tight text-jovy-ink">
                    {dictionary.account.verifyTitle}
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
                    {dictionary.account.verifyLead}{" "}
                    <strong className="break-all font-semibold text-jovy-ink">{verification.email}</strong>.
                  </p>

                  <form onSubmit={submitVerification} noValidate aria-busy={busy} className="mt-6 grid gap-4">
                    <TextField
                      label={dictionary.account.verificationCode}
                      name="code"
                      autoComplete="one-time-code"
                      autoCapitalize="none"
                      spellCheck={false}
                      autoFocus
                      maxLength={200}
                      value={code}
                      onChange={(event) => setCode(event.target.value.trim())}
                    />
                    {notice ? <Alert tone="info">{notice}</Alert> : null}
                    {error ? <Alert tone="error">{error}</Alert> : null}
                    <Button type="submit" size="lg" disabled={busy} className="w-full">
                      {busy ? dictionary.commerce.processing : dictionary.account.verify}
                    </Button>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void resendCode()}
                        disabled={busy}
                        className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4 disabled:opacity-50"
                      >
                        {dictionary.account.resendCode}
                      </button>
                      <button
                        type="button"
                        onClick={changeEmail}
                        disabled={busy}
                        className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4 disabled:opacity-50"
                      >
                        {dictionary.account.changeEmail}
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <>
                  <div
                    role="group"
                    aria-label={spanish ? "Entrar o crear cuenta" : "Sign in or create account"}
                    className="flex rounded-full border border-jovy-ink-line bg-jovy-sand p-1"
                  >
                    {([
                      ["login", dictionary.account.login],
                      ["register", dictionary.account.register],
                    ] as const).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={mode === value}
                        onClick={() => changeMode(value)}
                        className={`min-h-10 flex-1 rounded-full px-3 text-sm font-semibold transition ${
                          mode === value
                            ? "bg-jovy-ink text-white shadow-sm"
                            : "text-jovy-ink-soft hover:text-jovy-ink"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-jovy-berry">
                    {spanish ? "JovyCandy · Cuenta" : "JovyCandy · Account"}
                  </p>
                  <h1 className="mt-2 text-3xl font-semibold tracking-tight text-jovy-ink">
                    {mode === "login" ? dictionary.account.loginTitle : dictionary.account.registerTitle}
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
                    {mode === "login" ? dictionary.account.loginLead : dictionary.account.registerLead}
                  </p>

                  <form onSubmit={submitAuth} noValidate aria-busy={busy} className="mt-6 grid gap-4">
                    {mode === "register" ? (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <TextField label={dictionary.account.firstName} name="first_name" autoComplete="given-name"
                          maxLength={80} value={auth.first_name} error={fieldErrors.first_name}
                          onChange={(event) => updateAuth("first_name", event.target.value)} />
                        <TextField label={dictionary.account.lastName} name="last_name" autoComplete="family-name"
                          maxLength={120} value={auth.last_name} error={fieldErrors.last_name}
                          onChange={(event) => updateAuth("last_name", event.target.value)} />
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
                      onChange={(event) => updateAuth("email", event.target.value)}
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
                      onChange={(value) => updateAuth("password", value)}
                    />
                    {mode === "login" ? (
                      <div className="-mt-1 text-right">
                        <Link
                          href={`/${locale}/restablecer`}
                          className="text-xs font-medium text-jovy-ink-soft underline underline-offset-4 hover:text-jovy-ink"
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
              )}

              <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-jovy-ink-soft">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" className="mt-0.5 shrink-0">
                  <rect x="4" y="10" width="16" height="11" rx="2.5" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
                {spanish
                  ? "Tu sesión se guarda en una cookie HttpOnly. La contraseña nunca se almacena en el navegador."
                  : "Your session is stored in an HttpOnly cookie. Your password is never stored in the browser."}
              </p>

              <div className="mt-5 border-t border-jovy-ink-line pt-4">
                <Link href={`/${locale}/catalogo`} className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4">
                  {spanish ? "Seguir comprando como invitado" : "Continue as a guest"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const base = `/${locale}/cuenta`
  const isActive = (path: string) => path === "" ? pathname === base : pathname.startsWith(`${base}${path}`)

  return (
    <AccountContext.Provider value={{ customer, busy, refreshCustomer, logout }}>
      <div className="grid min-w-0 grid-cols-1 gap-6">
        <header className="relative overflow-hidden jovy-card jovy-card--lg jovy-card--ink p-5 text-white sm:p-7">
          <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-jovy-teal/25 blur-2xl" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/4 h-48 w-48 rounded-full border border-white/10" />
          <span aria-hidden="true" className="pointer-events-none absolute right-24 top-5 h-2.5 w-2.5 rounded-full bg-jovy-berry" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
              <AccountAvatar
                firstName={customer.first_name}
                lastName={customer.last_name}
                email={customer.email}
              />
              <div className="min-w-0">
                <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-jovy-teal-soft">
                  {spanish ? "Tu espacio Jovy" : "Your Jovy space"}
                </p>
                <h1 className="mt-0.5 break-words text-2xl font-semibold tracking-tight sm:text-3xl">
                  {customer.first_name
                    ? (spanish ? `Hola, ${customer.first_name}` : `Hello, ${customer.first_name}`)
                    : dictionary.account.title}
                </h1>
                <p className="mt-0.5 break-all text-sm text-white/75">{customer.email}</p>
              </div>
            </div>
            <Button variant="inverse" size="sm" onClick={() => void logout()} disabled={busy} className="min-h-11">
              {dictionary.account.logout}
            </Button>
          </div>
        </header>

        <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:items-start">
          <nav aria-label={spanish ? "Secciones de mi cuenta" : "Account sections"} className="min-w-0 max-w-full lg:sticky lg:top-28">
            <div className="jovy-card p-2">
              <ul className="grid w-full max-w-full grid-cols-2 gap-1 lg:grid-cols-1">
                {navItems.map((item) => {
                  const active = isActive(item.path)
                  return (
                    <li key={item.key} className="min-w-0">
                      <Link
                        href={`${base}${item.path}`}
                        aria-current={active ? "page" : undefined}
                        className={`group flex min-h-11 w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2 sm:gap-2.5 sm:px-3 ${
                          active
                            ? "bg-jovy-ink text-white shadow-sm"
                            : "text-jovy-ink-soft hover:bg-jovy-cream hover:text-jovy-ink"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors ${
                            active
                              ? "bg-white/15 text-white"
                              : "bg-jovy-cream text-jovy-ink group-hover:bg-jovy-teal-soft group-hover:text-jovy-teal-deep"
                          }`}
                        >
                          <NavIcon name={item.icon} />
                        </span>
                        <span className="min-w-0 truncate">{labels[item.key]}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
            <div className="mt-4 hidden rounded-jovy border border-jovy-ink-line bg-jovy-sand p-2 lg:grid lg:gap-1">
              <Link
                href={`/${locale}/carrito`}
                className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-jovy-ink-soft transition-colors hover:bg-white hover:text-jovy-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
              >
                <CartIcon className="h-4 w-4" /> {spanish ? "Mi carrito" : "My cart"}
              </Link>
              <Link
                href={`/${locale}/catalogo`}
                className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-jovy-ink-soft transition-colors hover:bg-white hover:text-jovy-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
              >
                <ArrowRightIcon className="h-4 w-4" /> {spanish ? "Ir al catálogo" : "Go to catalog"}
              </Link>
            </div>
          </nav>

          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </AccountContext.Provider>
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
