"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"

import { Alert } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"
import {
  listDetailCopy,
  listDetailErrorText,
} from "./list-detail-model"
import {
  ListDeletePanel,
  ListDetailHead,
  ListDetailLoading,
  ListDetailUnavailable,
  ListEmpty,
  ListHero,
  ListProductGrid,
  ListRenameForm,
} from "./list-detail-parts"

export function AccountListDetail({ locale, listId }: { locale: Locale; listId: string }) {
  const spanish = locale === "es"
  const copy = listDetailCopy(spanish)
  const router = useRouter()
  const { customer } = useAccount()
  const { addItem, refresh } = useCommerce()
  const { notify } = useToast()
  const [list, setList] = useState<CustomerList | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [pendingItem, setPendingItem] = useState<string | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState("")
  const [nameError, setNameError] = useState("")
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const cancelDeleteRef = useRef<HTMLButtonElement>(null)
  const deleteButtonRef = useRef<HTMLButtonElement>(null)

  const load = async () => {
    const { lists } = await jsonRequest<{ lists: CustomerList[] }>("/api/account/lists")
    const found = lists.find((entry) => entry.id === listId) ?? null
    setList(found)
    if (found) setName(found.name ?? "")
    return found
  }

  useEffect(() => {
    const controller = new AbortController()
    void jsonRequest<{ lists: CustomerList[] }>("/api/account/lists", { signal: controller.signal })
      .then(({ lists }) => {
        if (controller.signal.aborted) return
        const found = lists.find((entry) => entry.id === listId) ?? null
        setList(found)
        if (found) setName(found.name ?? "")
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(listDetailErrorText(reason, spanish, "load"))
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [listId, spanish, customer.id])

  useEffect(() => {
    if (confirmingDelete) cancelDeleteRef.current?.focus()
  }, [confirmingDelete])

  async function mutate(body: Record<string, string>) {
    setBusy(true)
    setError("")
    try {
      await jsonRequest("/api/account/lists", { method: "POST", body: JSON.stringify(body) })
      await load()
      await refresh()
    } catch (reason) {
      setError(listDetailErrorText(reason, spanish, "save"))
      throw reason
    } finally {
      setBusy(false)
    }
  }

  async function addToCart(variantId: string, itemId: string) {
    setPendingItem(itemId)
    setError("")
    try {
      await addItem(variantId, 1)
      notify({ title: copy.addedTitle, description: copy.addedDescription })
    } catch (reason) {
      setError(listDetailErrorText(reason, spanish, "add"))
    } finally {
      setPendingItem(null)
    }
  }

  async function removeItem(itemId: string, itemTitle?: string) {
    setPendingItem(itemId)
    try {
      await mutate({ action: "remove", list_id: listId, item_id: itemId })
      notify({
        title: copy.removedTitle,
        description: itemTitle,
        tone: "info",
      })
    } catch {
      // `mutate` ya publicó el error en pantalla.
    } finally {
      setPendingItem(null)
    }
  }

  async function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError(copy.nameRequired)
      return
    }
    if (!list || trimmed === list.name) {
      setRenaming(false)
      setNameError("")
      return
    }
    try {
      await mutate({ action: "rename", list_id: listId, name: trimmed })
      setRenaming(false)
      setNameError("")
      notify({ title: copy.renamedTitle, description: trimmed })
    } catch {
      // El error queda visible junto a la lista.
    }
  }

  async function removeList() {
    setBusy(true)
    setError("")
    try {
      await jsonRequest("/api/account/lists", { method: "POST", body: JSON.stringify({ action: "delete", list_id: listId }) })
      notify({
        title: copy.deletedTitle,
        description: list?.name ?? copy.defaultName,
      })
      setConfirmingDelete(false)
      router.push(`/${locale}/cuenta/listas`)
      router.refresh()
    } catch (reason) {
      setError(listDetailErrorText(reason, spanish, "delete"))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <ListDetailLoading spanish={spanish} />

  if (!list) {
    return <ListDetailUnavailable locale={locale} spanish={spanish} error={error} />
  }

  const title = list.name ?? copy.defaultName
  const isFavorites = list.name === null
  const total = list.items.length

  return (
    <div className="grid gap-5">
      <ListDetailHead
        locale={locale}
        spanish={spanish}
        isFavorites={isFavorites}
        renaming={renaming}
        confirmingDelete={confirmingDelete}
        busy={busy}
        deleteButtonRef={deleteButtonRef}
        onToggleRename={() => { setRenaming((value) => !value); setConfirmingDelete(false); setNameError("") }}
        onRequestDelete={() => { setConfirmingDelete(true); setRenaming(false) }}
      />

      <ListHero
        list={list}
        locale={locale}
        spanish={spanish}
        title={title}
        isFavorites={isFavorites}
        total={total}
      />

      {error ? <Alert tone="error">{error}</Alert> : null}

      {renaming ? (
        <ListRenameForm
          spanish={spanish}
          name={name}
          nameError={nameError}
          busy={busy}
          onNameChange={(value) => { setName(value); if (nameError) setNameError("") }}
          onSubmit={(event) => void rename(event)}
          onCancel={() => { setRenaming(false); setName(list.name ?? ""); setNameError("") }}
        />
      ) : null}

      {confirmingDelete ? (
        <ListDeletePanel
          spanish={spanish}
          title={title}
          busy={busy}
          cancelDeleteRef={cancelDeleteRef}
          onConfirm={() => void removeList()}
          onCancel={() => { setConfirmingDelete(false); deleteButtonRef.current?.focus() }}
        />
      ) : null}

      {!total ? (
        <ListEmpty spanish={spanish} isFavorites={isFavorites} locale={locale} />
      ) : (
        <ListProductGrid
          items={list.items}
          locale={locale}
          spanish={spanish}
          pendingItem={pendingItem}
          onAddToCart={(variantId, itemId) => void addToCart(variantId, itemId)}
          onRemoveItem={(itemId, itemTitle) => void removeItem(itemId, itemTitle)}
        />
      )}
    </div>
  )
}
