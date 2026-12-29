"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState, type ReactNode } from "react"

import type { Dictionary, Locale } from "@/lib/i18n"
import type { Customer } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"
import { useToast } from "@/features/commerce/toast-provider"

import { AccountContext } from "./account-context"
import {
  AccountAuthScreen,
  AccountHero,
  AccountLoadingScreen,
  AccountNav,
} from "./account-shell-parts"
import {
  currentNextPath,
  emptyAuth,
  validateAuthFields,
  type AuthFields,
  type AuthFieldErrors,
  type AuthMode,
} from "./account-shell-model"
import { accountAliasTarget } from "./dashboard-model"

type Props = {
  locale: Locale
  dictionary: Dictionary
  children: ReactNode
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
  const [mode, setMode] = useState<AuthMode>("login")
  const [auth, setAuth] = useState<AuthFields>(emptyAuth)
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({})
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

  function changeMode(next: AuthMode) {
    setMode(next)
    setError("")
    setNotice("")
    setFieldErrors({})
    // No conservar la contraseña al cambiar de formulario.
    setAuth((current) => ({ ...current, password: "" }))
  }

  function updateAuth(field: keyof AuthFields, value: string) {
    setAuth((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  function validateAuth() {
    const next = validateAuthFields(auth, mode, spanish)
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
      setAuth(emptyAuth())
      setFieldErrors({})
      notify({ title: dictionary.commerce.sessionStarted })
      await refreshCart()
      if (nextTarget) {
        window.location.replace(nextTarget)
        return
      }
      const aliasTarget = accountAliasTarget(locale, window.location.hash)
      if (aliasTarget) router.replace(aliasTarget)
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
        setAuth(emptyAuth())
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
      setAuth(emptyAuth())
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

  if (loading) return <AccountLoadingScreen dictionary={dictionary} />

  if (!customer) {
    return (
      <AccountAuthScreen
        dictionary={dictionary}
        spanish={spanish}
        locale={locale}
        mode={mode}
        auth={auth}
        fieldErrors={fieldErrors}
        notice={notice}
        error={error}
        busy={busy}
        verificationEmail={verification?.email ?? null}
        code={code}
        onChangeMode={changeMode}
        onUpdateAuth={updateAuth}
        onSubmitAuth={submitAuth}
        onCodeChange={(value) => setCode(value)}
        onSubmitVerification={submitVerification}
        onResendCode={() => void resendCode()}
        onChangeEmail={changeEmail}
      />
    )
  }

  return (
    <AccountContext.Provider value={{ customer, busy, refreshCustomer, logout }}>
      <div className="account-shell grid min-w-0 grid-cols-1 gap-6">
        <AccountHero
          customer={customer}
          dictionary={dictionary}
          spanish={spanish}
          busy={busy}
          onLogout={() => void logout()}
        />
        <div className="account-layout">
          <AccountNav
            locale={locale}
            spanish={spanish}
            pathname={pathname}
            dictionary={dictionary}
          />
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </AccountContext.Provider>
  )
}
