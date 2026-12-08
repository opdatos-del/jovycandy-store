"use client"

import { useState } from "react"

import { Alert, Button, Card, TextField } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"

type RecoveryState =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; previewUrl?: string }
  | { kind: "error"; message: string }

export function OrderRecoveryForm({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const [state, setState] = useState<RecoveryState>({ kind: "idle" })
  const [order, setOrder] = useState("")
  const [email, setEmail] = useState("")

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setState({ kind: "sending" })
    try {
      const response = await fetch("/api/orders/recover", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ order, email }),
      })
      const payload = (await response.json().catch(() => null)) as
        | { previewUrl?: string; message?: string }
        | null
      if (!response.ok) {
        setState({
          kind: "error",
          message:
            payload?.message ??
            (spanish
              ? "No pudimos procesar la solicitud. Intenta de nuevo."
              : "We couldn't process the request. Try again."),
        })
        return
      }
      setState({ kind: "sent", previewUrl: payload?.previewUrl })
    } catch {
      setState({
        kind: "error",
        message: spanish
          ? "Revisa tu conexión e intenta de nuevo."
          : "Check your connection and try again.",
      })
    }
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-3xl font-semibold tracking-tight text-jovy-ink">
        {spanish ? "Recupera tu pedido" : "Recover your order"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
        {spanish
          ? "Escribe el folio de tu compra y el correo que usaste. Te enviaremos el enlace de seguimiento."
          : "Enter your order number and the email you used. We'll send you the tracking link."}
      </p>

      <form className="mt-6 grid gap-4" onSubmit={onSubmit} noValidate>
        <TextField
          label={spanish ? "Folio del pedido" : "Order number"}
          name="order"
          placeholder="#8"
          autoComplete="off"
          value={order}
          onChange={(event) => setOrder(event.target.value)}
          required
        />
        <TextField
          label={spanish ? "Correo electrónico" : "Email"}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <Button type="submit" disabled={state.kind === "sending"} className="w-full sm:w-auto">
          {state.kind === "sending"
            ? spanish ? "Enviando…" : "Sending…"
            : spanish ? "Enviar enlace" : "Send link"}
        </Button>
      </form>

      {state.kind === "sent" ? (
        <div className="mt-5 grid gap-3">
          <Alert tone="success">
            {spanish
              ? "Si el folio y el correo coinciden con una compra, enviamos el enlace de seguimiento."
              : "If the order number and email match a purchase, we sent the tracking link."}
          </Alert>
          {state.previewUrl ? (
            <p className="text-sm text-jovy-ink-soft">
              {spanish ? "Vista previa local: " : "Local preview: "}
              <a className="font-medium text-jovy-ink underline underline-offset-4" href={state.previewUrl}>
                {spanish ? "abrir el pedido" : "open the order"}
              </a>
            </p>
          ) : null}
        </div>
      ) : null}

      {state.kind === "error" ? <Alert tone="error" className="mt-5">{state.message}</Alert> : null}

      <p className="mt-6 text-xs leading-5 text-jovy-ink-soft">
        {spanish
          ? "Por seguridad no confirmamos si el pedido existe. Revisa también la bandeja de spam."
          : "For security we don't confirm whether the order exists. Check your spam folder too."}
      </p>
    </Card>
  )
}
