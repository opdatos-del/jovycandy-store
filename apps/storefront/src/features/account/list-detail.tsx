"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { ListIcon, LockIcon } from "@/components/icons"
import { ArrowLeftIcon, HeartIcon, PencilIcon, TrashIcon } from "@/components/icons-animated"
import { Alert, Button, EmptyState, Skeleton, StatusBadge, TextField, buttonClass } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"
import { ListCover } from "./account-visuals"

export function AccountListDetail({ locale, listId }: { locale: Locale; listId: string }) {
  const spanish = locale === "es"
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
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo cargar la lista." : "We couldn't load the list."))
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
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo guardar el cambio." : "The change could not be saved."))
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
      notify({ title: spanish ? "Agregado al carrito" : "Added to cart", description: spanish ? "La lista conserva el producto." : "The list keeps the product." })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo agregar al carrito." : "Could not add to cart."))
    } finally {
      setPendingItem(null)
    }
  }

  async function removeItem(itemId: string, itemTitle?: string) {
    setPendingItem(itemId)
    try {
      await mutate({ action: "remove", list_id: listId, item_id: itemId })
      notify({
        title: spanish ? "Quitado de la lista" : "Removed from list",
        description: itemTitle,
        tone: "info",
      })
    } catch {
      // `mutate` ya publicó el error en pantalla.
    } finally {
      setPendingItem(null)
    }
  }

  async function rename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError(spanish ? "Escribe un nombre para la lista." : "Enter a list name.")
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
      notify({ title: spanish ? "Lista renombrada" : "List renamed", description: trimmed })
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
        title: spanish ? "Lista eliminada" : "List deleted",
        description: list?.name ?? (spanish ? "Mis favoritos" : "My favorites"),
      })
      setConfirmingDelete(false)
      router.push(`/${locale}/cuenta/listas`)
      router.refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo eliminar la lista." : "The list could not be deleted."))
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div role="status" className="grid gap-5">
        <span className="sr-only">{spanish ? "Cargando lista…" : "Loading list…"}</span>
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-56 w-full rounded-jovy-lg" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    )
  }

  if (!list) {
    return (
      <div className="grid gap-4">
        <Link
          href={`/${locale}/cuenta/listas`}
          className="inline-flex min-h-10 w-fit items-center gap-2 rounded-full px-2.5 text-sm font-semibold text-jovy-ink-soft transition-colors hover:bg-white hover:text-jovy-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {spanish ? "Volver a mis listas" : "Back to my lists"}
        </Link>
        <EmptyState
          icon={<ListIcon className="h-6 w-6" />}
          title={spanish ? "Lista no disponible" : "List unavailable"}
          description={error || (spanish ? "No encontramos esta lista en tu cuenta." : "We couldn't find this list in your account.")}
          action={<Link href={`/${locale}/cuenta/listas`} className={buttonClass("primary", "sm")}>{spanish ? "Volver a mis listas" : "Back to my lists"}</Link>}
        />
      </div>
    )
  }

  const title = list.name ?? (spanish ? "Mis favoritos" : "My favorites")
  const isFavorites = list.name === null
  const total = list.items.length

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${locale}/cuenta/listas`}
          className="inline-flex min-h-10 items-center gap-2 rounded-full px-2.5 text-sm font-semibold text-jovy-ink-soft transition-colors hover:bg-white hover:text-jovy-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {spanish ? "Volver a mis listas" : "Back to my lists"}
        </Link>
        {!isFavorites ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="min-h-11"
              aria-expanded={renaming}
              aria-controls={renaming ? "rename-list-panel" : undefined}
              onClick={() => { setRenaming((value) => !value); setConfirmingDelete(false); setNameError("") }}
              disabled={busy}
            >
              <PencilIcon className="h-4 w-4" />
              {spanish ? "Renombrar" : "Rename"}
            </Button>
            <button
              ref={deleteButtonRef}
              type="button"
              className={`${buttonClass("danger", "sm")} min-h-11`}
              aria-expanded={confirmingDelete}
              aria-controls={confirmingDelete ? "delete-list-panel" : undefined}
              onClick={() => { setConfirmingDelete(true); setRenaming(false) }}
              disabled={busy}
            >
              <TrashIcon className="h-4 w-4" />
              {spanish ? "Eliminar lista" : "Delete list"}
            </button>
          </div>
        ) : null}
      </div>

      <section className="overflow-hidden jovy-card jovy-card--lg p-5 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-jovy-berry">
              {isFavorites ? <HeartIcon className="h-4 w-4" /> : <ListIcon className="h-4 w-4" />}
              {isFavorites ? (spanish ? "Favoritos" : "Favorites") : (spanish ? "Lista privada" : "Private list")}
            </p>
            <h2 className="mt-1.5 break-words text-2xl font-semibold tracking-tight text-jovy-ink sm:text-3xl">{title}</h2>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-jovy-ink-soft">
              <span>{total} {total === 1 ? (spanish ? "producto" : "product") : (spanish ? "productos" : "products")}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <LockIcon className="h-3.5 w-3.5" />
                {spanish ? "Privada" : "Private"}
              </span>
            </p>
            {!total ? (
              <p className="mt-3 max-w-md text-sm leading-6 text-jovy-ink-soft">
                {isFavorites
                  ? (spanish ? "Abre un producto y toca el corazón para guardarlo aquí." : "Open a product and tap the heart to save it here.")
                  : (spanish ? "Abre un producto y usa «Guardar en lista» para agregarlo aquí." : "Open a product and use “Save to list” to add it here.")}
              </p>
            ) : null}
          </div>
          <div className="mx-auto w-full max-w-[18rem] sm:mx-0 sm:max-w-none">
            <ListCover list={list} locale={locale} variant="summary" />
          </div>
        </div>
      </section>

      {error ? <Alert tone="error">{error}</Alert> : null}

      {renaming ? (
        <form
          id="rename-list-panel"
          onSubmit={(event) => void rename(event)}
          noValidate
          className="jovy-card p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <TextField
                label={spanish ? "Nuevo nombre" : "New name"}
                name="list-name"
                value={name}
                required
                maxLength={80}
                autoFocus
                error={nameError}
                onChange={(event) => { setName(event.target.value); if (nameError) setNameError("") }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy} className="min-h-11 flex-1 sm:flex-none">
                {busy ? (spanish ? "Guardando…" : "Saving…") : (spanish ? "Guardar" : "Save")}
              </Button>
              <Button
                variant="ghost"
                className="min-h-11"
                onClick={() => { setRenaming(false); setName(list.name ?? ""); setNameError("") }}
                disabled={busy}
              >
                {spanish ? "Cancelar" : "Cancel"}
              </Button>
            </div>
          </div>
        </form>
      ) : null}

      {confirmingDelete ? (
        <div
          id="delete-list-panel"
          role="alertdialog"
          aria-labelledby="delete-list-heading"
          aria-describedby="delete-list-description"
          className="jovy-card jovy-card--danger p-4 sm:p-5"
        >
          <h3 id="delete-list-heading" className="text-base font-semibold text-jovy-danger">
            {spanish ? `¿Eliminar «${title}»?` : `Delete “${title}”?`}
          </h3>
          <p id="delete-list-description" className="mt-1 text-sm leading-6 text-jovy-ink-soft">
            {spanish
              ? "Solo se elimina esta lista. Los productos seguirán disponibles en el catálogo."
              : "Only this list is deleted. Products remain available in the catalog."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void removeList()}
              disabled={busy}
              className={`${buttonClass("danger", "sm")} min-h-11 bg-white`}
            >
              {busy ? (spanish ? "Eliminando…" : "Deleting…") : (spanish ? "Sí, eliminar lista" : "Yes, delete list")}
            </button>
            <button
              ref={cancelDeleteRef}
              type="button"
              onClick={() => { setConfirmingDelete(false); deleteButtonRef.current?.focus() }}
              disabled={busy}
              className={`${buttonClass("secondary", "sm")} min-h-11`}
            >
              {spanish ? "Cancelar" : "Cancel"}
            </button>
          </div>
        </div>
      ) : null}

      {!total ? (
        <EmptyState
          icon={isFavorites ? <HeartIcon className="h-6 w-6" /> : <ListIcon className="h-6 w-6" />}
          title={spanish ? "Esta lista está vacía" : "This list is empty"}
          description={isFavorites
            ? (spanish ? "Abre un producto y toca el corazón para guardarlo aquí." : "Open a product and tap the heart to save it here.")
            : (spanish ? "Abre un producto y usa «Guardar en lista» para agregarlo aquí." : "Open a product and use “Save to list” to add it here.")}
          action={<Link href={`/${locale}/catalogo`} className={buttonClass("primary", "sm")}>{spanish ? "Explorar catálogo" : "Explore catalog"}</Link>}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.items.map(({ id, variant }) => {
            const onSale = variant?.originalPrice != null && variant.price != null && variant.originalPrice > variant.price
            const pending = pendingItem === id
            return (
              <li
                key={id}
                className={`group flex flex-col overflow-hidden jovy-card jovy-card--lift ${pending ? "opacity-70" : ""}`}
              >
                <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-jovy-cream p-4">
                  {variant?.thumbnail ? (
                    <Link
                      href={`/${locale}/productos/${encodeURIComponent(variant.product.handle)}`}
                      className="block h-full w-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
                      aria-label={variant.product.title}
                    >
                      <img
                        src={variant.thumbnail}
                        alt={variant.product.title}
                        width={320}
                        height={320}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </Link>
                  ) : (
                    <span aria-hidden="true" className="h-12 w-12 rounded-full bg-jovy-teal/20" />
                  )}
                  {onSale ? (
                    <span className="absolute left-3 top-3 rounded-full bg-jovy-berry px-2.5 py-1 text-[0.6875rem] font-semibold text-white">
                      {spanish ? "Oferta" : "Sale"}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  {variant ? (
                    <>
                      <div className="min-w-0">
                        <Link
                          href={`/${locale}/productos/${encodeURIComponent(variant.product.handle)}`}
                          className="text-base font-semibold leading-5 text-jovy-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
                        >
                          {variant.product.title}
                        </Link>
                        {variant.title ? <p className="mt-0.5 text-xs text-jovy-ink-soft">{variant.title}</p> : null}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-base font-semibold text-jovy-ink">
                          {variant.price !== null && variant.price !== undefined
                            ? formatMoney(variant.price, variant.currencyCode ?? "mxn", locale)
                            : (spanish ? "Precio no disponible" : "Price unavailable")}
                          {onSale && variant.originalPrice != null ? (
                            <span className="ml-2 text-xs font-normal text-jovy-ink-soft line-through">
                              {formatMoney(variant.originalPrice, variant.currencyCode ?? "mxn", locale)}
                            </span>
                          ) : null}
                        </p>
                        <StatusBadge tone={variant.available ? "success" : "danger"}>
                          {variant.available ? (spanish ? "Disponible" : "Available") : (spanish ? "No disponible" : "Unavailable")}
                        </StatusBadge>
                      </div>
                      <div className="mt-auto flex flex-wrap gap-2 border-t border-jovy-ink-line pt-3">
                        <Button
                          size="sm"
                          className="min-h-11 flex-1"
                          disabled={!variant.available || pending}
                          onClick={() => void addToCart(variant.id, id)}
                        >
                          {pending
                            ? (spanish ? "Agregando…" : "Adding…")
                            : (
                              <>
                                {spanish ? "Agregar al carrito" : "Add to cart"}
                                <span className="sr-only"> — {variant.product.title}</span>
                              </>
                            )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="min-h-11"
                          disabled={pending}
                          onClick={() => void removeItem(id, variant.product.title)}
                        >
                          <TrashIcon className="h-4 w-4" />
                          {spanish ? "Quitar" : "Remove"}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="grid flex-1 content-between gap-3">
                      <p className="text-sm leading-6 text-jovy-ink-soft">
                        {spanish ? "Esta presentación ya no está disponible." : "This variant is no longer available."}
                      </p>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="min-h-11 justify-self-start"
                        disabled={pending}
                        onClick={() => void removeItem(id)}
                      >
                        {spanish ? "Quitar de la lista" : "Remove from list"}
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
