"use client"

import Link from "next/link"
import { useState } from "react"

import { Alert, Button, buttonClass } from "@/components/ui/primitives"
import type { Dictionary, Locale } from "@/lib/i18n"

import { jsonRequest } from "@/features/commerce/account-request"

type Props = {
  token: string
  locale: Locale
  dictionary: Dictionary
}

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,200}$/

export function VerificationLink({ token, locale, dictionary }: Props) {
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "error">("idle")
  const [error, setError] = useState("")

  const valid = TOKEN_PATTERN.test(token)

  async function confirm() {
    setStatus("busy")
    setError("")
    try {
      await jsonRequest("/api/account/verification/confirm-link", {
        method: "POST",
        body: JSON.stringify({ token }),
      })
      setStatus("done")
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : dictionary.account.confirmInvalid)
      setStatus("error")
    }
  }

  if (!valid) {
    return (
      <div className="grid gap-4">
        <Alert tone="error">{dictionary.account.confirmMissing}</Alert>
        <Link href={`/${locale}/cuenta`} className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4">
          {dictionary.account.goToAccount}
        </Link>
      </div>
    )
  }

  if (status === "done") {
    return (
      <div className="grid gap-4">
        <Alert tone="success">{dictionary.account.confirmDoneLead}</Alert>
        <Link href={`/${locale}/cuenta`} className={buttonClass("primary", "lg")}>
          {dictionary.account.goToAccount}
        </Link>
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      {status === "error" ? <Alert tone="error">{error || dictionary.account.confirmInvalid}</Alert> : null}
      <Button
        type="button"
        size="lg"
        disabled={status === "busy"}
        onClick={() => void confirm()}
        className="w-full sm:w-auto"
      >
        {status === "busy" ? dictionary.commerce.processing : dictionary.account.confirmAction}
      </Button>
    </div>
  )
}
