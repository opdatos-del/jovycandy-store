"use client"

import Link from "next/link"
import { useState } from "react"

import { Alert, Button, TextField, buttonClass } from "@/components/ui/primitives"
import type { Dictionary, Locale } from "@/lib/i18n"

import { jsonRequest } from "@/features/commerce/account-request"
import { PasswordField } from "./password-field"

type Props = {
  token: string
  locale: Locale
  dictionary: Dictionary
}

export function PasswordReset({ token, locale, dictionary }: Props) {
  const spanish = locale === "es"
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [repeat, setRepeat] = useState("")
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")

  async function requestLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setNotice("")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(spanish ? "Escribe un correo válido." : "Enter a valid email.")
      return
    }
    setBusy(true)
    try {
      await jsonRequest("/api/account/password/request", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })
      setNotice(dictionary.account.resetSent)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : dictionary.commerce.error)
    } finally {
      setBusy(false)
    }
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    if (password.length < 8) {
      setError(spanish ? "La contraseña debe tener al menos 8 caracteres." : "Password must be at least 8 characters.")
      return
    }
    if (password !== repeat) {
      setError(dictionary.account.passwordMismatch)
      return
    }
    setBusy(true)
    try {
      await jsonRequest("/api/account/password/reset", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      })
      setDone(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : dictionary.commerce.error)
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="grid gap-4">
        <Alert tone="success">{dictionary.account.resetDoneLead}</Alert>
        <Link href={`/${locale}/cuenta`} className={buttonClass("primary", "lg")}>
          {dictionary.account.goToAccount}
        </Link>
      </div>
    )
  }

  if (token) {
    return (
      <form onSubmit={changePassword} noValidate aria-busy={busy} className="grid gap-4">
        <PasswordField
          label={dictionary.account.newPassword}
          name="new_password"
          autoComplete="new-password"
          value={password}
          minLength={8}
          spanish={spanish}
          onChange={setPassword}
        />
        <PasswordField
          label={dictionary.account.repeatPassword}
          name="repeat_password"
          autoComplete="new-password"
          value={repeat}
          minLength={8}
          spanish={spanish}
          onChange={setRepeat}
        />
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Button type="submit" size="lg" disabled={busy} className="w-full">
          {busy ? dictionary.commerce.processing : dictionary.account.resetAction}
        </Button>
        <Link
          href={`/${locale}/cuenta`}
          className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4"
        >
          {dictionary.account.backToLogin}
        </Link>
      </form>
    )
  }

  return (
    <form onSubmit={requestLink} noValidate aria-busy={busy} className="grid gap-4">
      <TextField
        label={dictionary.account.email}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={254}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      {notice ? <Alert tone="info">{notice}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button type="submit" size="lg" disabled={busy} className="w-full">
        {busy ? dictionary.commerce.processing : dictionary.account.resetRequestAction}
      </Button>
      <Link
        href={`/${locale}/cuenta`}
        className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4"
      >
        {dictionary.account.backToLogin}
      </Link>
    </form>
  )
}
