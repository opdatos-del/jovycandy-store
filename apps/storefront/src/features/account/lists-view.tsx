"use client"

import { useEffect, useRef, useState } from "react"

import { Alert } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"
import { ListsContent, ListsHeader } from "./lists-view-parts"

export function AccountListsView({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const { customer } = useAccount()
  const { notify } = useToast()
  const [lists, setLists] = useState<CustomerList[] | null>(null)
  const [name, setName] = useState("")
  const [nameError, setNameError] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [reloadKey, setReloadKey] = useState(0)
  const inFlight = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    void jsonRequest<{ lists: CustomerList[] }>("/api/account/lists", { signal: controller.signal })
      .then(({ lists: next }) => {
        if (controller.signal.aborted) return
        setError("")
        setLists(next)
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : (spanish ? "No se pudieron cargar tus listas." : "We couldn't load your lists."))
        }
      })
    return () => controller.abort()
  }, [spanish, customer.id, reloadKey])

  async function refresh() {
    const { lists: next } = await jsonRequest<{ lists: CustomerList[] }>("/api/account/lists")
    setLists(next)
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current) return
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError(spanish ? "Escribe un nombre para tu lista." : "Enter a name for your list.")
      return
    }
    inFlight.current = true
    setBusy(true)
    setError("")
    try {
      await jsonRequest("/api/account/lists", {
        method: "POST",
        body: JSON.stringify({ action: "create", name: trimmed }),
      })
      setName("")
      setNameError("")
      await refresh()
      notify({
        title: spanish ? "Lista creada" : "List created",
        description: spanish ? `«${trimmed}» ya está lista para guardar productos.` : `“${trimmed}” is ready for products.`,
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo crear la lista." : "The list could not be created."))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  const favorites = lists?.find((list) => list.id === "favorites") ?? null
  const custom = lists?.filter((list) => list.id !== "favorites") ?? []

  const retry = () => {
    setError("")
    setReloadKey((value) => value + 1)
  }

  return (
    <div className="grid gap-6">
      <ListsHeader spanish={spanish} />

      {error && lists ? <Alert tone="error">{error}</Alert> : null}

      <ListsContent
        lists={lists}
        favorites={favorites}
        custom={custom}
        locale={locale}
        spanish={spanish}
        name={name}
        nameError={nameError}
        busy={busy}
        error={error}
        onRetry={retry}
        onNameChange={(value) => {
          setName(value)
          if (nameError) setNameError("")
        }}
        onCreate={create}
      />
    </div>
  )
}
