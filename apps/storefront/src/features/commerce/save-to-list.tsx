"use client"

import Link from "next/link"
import { useEffect, useId, useRef, useState } from "react"

import { ChevronDownIcon, ListIcon } from "@/components/icons"
import {
  BookmarkIcon,
  CheckIcon,
  CloseIcon,
  HeartIcon,
  PlusIcon,
} from "@/components/icons-animated"
import { buttonClass, cx } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { jsonRequest } from "./account-request"
import { useToast } from "./toast-provider"

type ListsSummary = { lists: CustomerList[] }

async function requestLists(signal?: AbortSignal): Promise<"guest" | CustomerList[]> {
  const response = await fetch("/api/account/lists?summary=1", { cache: "no-store", signal })
  if (response.status === 401) return "guest"
  if (!response.ok) throw new Error("request-failed")
  const payload = (await response.json()) as ListsSummary
  return payload.lists ?? []
}

/**
 * Acciones de guardado del producto: favorito con un clic y selector de listas
 * desplegable con creación en línea. El estado del corazón se consulta en modo
 * resumen (sin precios ni disponibilidad) para no cargar el catálogo completo.
 */
export function SaveToList({ locale, variantId }: { locale: Locale; variantId: string }) {
  const spanish = locale === "es"
  const { notify } = useToast()
  const rootRef = useRef<HTMLDivElement>(null)
  const createToggleRef = useRef<HTMLButtonElement>(null)
  const restoreCreateFocus = useRef(false)
  const rawId = useId()
  const panelId = `save-to-list-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`

  const [lists, setLists] = useState<CustomerList[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [guest, setGuest] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [panelOpen, setPanelOpen] = useState(false)
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [status, setStatus] = useState("")
  const [actionError, setActionError] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [newListName, setNewListName] = useState("")
  const [createError, setCreateError] = useState("")

  async function retryLoad() {
    setLoading(true)
    setLoadError("")
    try {
      const result = await requestLists()
      if (result === "guest") {
        setGuest(true)
        setLists(null)
        return
      }
      setGuest(false)
      setLists(result)
      setLoadError("")
    } catch (reason) {
      if (reason instanceof Error && reason.name === "AbortError") return
      setLoadError(spanish ? "No se pudieron cargar tus listas." : "We couldn't load your lists.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    void requestLists(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        if (result === "guest") {
          setGuest(true)
          setLists(null)
          return
        }
        setGuest(false)
        setLists(result)
        setLoadError("")
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return
        if (reason instanceof Error && reason.name === "AbortError") return
        setLoadError(spanish ? "No se pudieron cargar tus listas." : "We couldn't load your lists.")
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [spanish, variantId])

  useEffect(() => {
    if (!showCreate && restoreCreateFocus.current) {
      restoreCreateFocus.current = false
      createToggleRef.current?.focus()
    }
  }, [showCreate])

  useEffect(() => {
    if (!panelOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanelOpen(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setPanelOpen(false)
    }
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("pointerdown", onPointerDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown)
    }
  }, [panelOpen])

  async function refreshLists() {
    const result = await requestLists()
    if (result === "guest") {
      setGuest(true)
      setLists(null)
      return
    }
    setGuest(false)
    setLists(result)
    setLoadError("")
  }

  function postList(body: Record<string, string>) {
    return jsonRequest<{ id: string }>("/api/account/lists", { method: "POST", body: JSON.stringify(body) })
  }

  const favorites = lists?.find((list) => list.id === "favorites") ?? null
  const favoriteItem = favorites?.items.find((item) => item.variant?.id === variantId) ?? null
  const inFavorites = Boolean(favoriteItem)
  const customLists = lists?.filter((list) => list.id !== "favorites") ?? []

  function itemInList(list: CustomerList) {
    return list.items.find((item) => item.variant?.id === variantId) ?? null
  }

  function togglePanel() {
    const next = !panelOpen
    setPanelOpen(next)
    if (next) {
      setActionError("")
      if (!lists && !guest && !loading && loadError) retryLoad()
    }
  }

  async function toggleFavorite() {
    if (pendingKey) return
    if (guest) {
      setPanelOpen(true)
      return
    }
    if (!lists) {
      setPanelOpen(true)
      if (loadError) retryLoad()
      return
    }
    setPendingKey("favorite")
    setActionError("")
    setStatus("")
    try {
      if (favoriteItem) {
        await postList({ action: "remove", list_id: "favorites", item_id: favoriteItem.id })
        await refreshLists()
        const message = spanish ? "Quitado de favoritos." : "Removed from favorites."
        setStatus(message)
        notify({ title: message, tone: "info" })
      } else {
        await postList({ action: "add", list_id: "favorites", variant_id: variantId })
        await refreshLists()
        const message = spanish ? "Guardado en favoritos." : "Saved to favorites."
        setStatus(message)
        notify({
          title: message,
          description: spanish ? "Puedes verlo en Mis favoritos." : "You can find it in My favorites.",
        })
      }
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : (spanish ? "No se pudo actualizar favoritos." : "Favorites could not be updated."))
    } finally {
      setPendingKey(null)
    }
  }

  async function toggleList(list: CustomerList) {
    if (pendingKey || guest || !lists) return
    const existing = itemInList(list)
    const listName = list.name ?? (spanish ? "Mis favoritos" : "My favorites")
    setPendingKey(`list:${list.id}`)
    setActionError("")
    setStatus("")
    try {
      if (existing) {
        await postList({ action: "remove", list_id: list.id, item_id: existing.id })
      } else {
        await postList({ action: "add", list_id: list.id, variant_id: variantId })
      }
      await refreshLists()
      setStatus(existing
        ? (spanish ? `Quitado de «${listName}».` : `Removed from “${listName}”.`)
        : (spanish ? `Guardado en «${listName}».` : `Saved to “${listName}”.`))
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : (spanish ? "No se pudo actualizar la lista." : "The list could not be updated."))
    } finally {
      setPendingKey(null)
    }
  }

  async function createList(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pendingKey) return
    const trimmed = newListName.trim()
    if (!trimmed) {
      setCreateError(spanish ? "Escribe un nombre para la lista." : "Enter a name for the list.")
      return
    }
    setPendingKey("create")
    setActionError("")
    setCreateError("")
    setStatus("")
    let createdId: string | null = null
    try {
      const created = await postList({ action: "create", name: trimmed })
      createdId = created.id
      await postList({ action: "add", list_id: created.id, variant_id: variantId })
      await refreshLists()
      setNewListName("")
      restoreCreateFocus.current = true
      setShowCreate(false)
      const message = spanish ? `Guardado en «${trimmed}».` : `Saved to “${trimmed}”.`
      setStatus(message)
      notify({
        title: spanish ? "Lista creada" : "List created",
        description: message,
      })
    } catch (reason) {
      if (createdId) await refreshLists().catch(() => undefined)
      setCreateError(reason instanceof Error ? reason.message : (spanish ? "No se pudo crear la lista." : "The list could not be created."))
    } finally {
      setPendingKey(null)
    }
  }

  function renderListRow(list: CustomerList) {
    const existing = itemInList(list)
    const listName = list.name ?? (spanish ? "Mis favoritos" : "My favorites")
    const isFavorites = list.id === "favorites"
    const rowPending = pendingKey === `list:${list.id}`
    const count = list.items.length
    return (
      <li key={list.id}>
        <button
          type="button"
          aria-pressed={Boolean(existing)}
          disabled={Boolean(pendingKey)}
          onClick={() => void toggleList(list)}
          className={cx(
            "flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70",
            existing
              ? "border-jovy-teal/50 bg-jovy-teal-soft/70"
              : "border-jovy-ink-line bg-white hover:bg-jovy-cream",
          )}
        >
          <span
            aria-hidden="true"
            className={cx(
              "grid h-8 w-8 shrink-0 place-items-center rounded-full",
              isFavorites ? "bg-jovy-danger-soft text-jovy-berry" : existing ? "bg-jovy-teal text-white" : "bg-jovy-cream text-jovy-ink",
            )}
          >
            {rowPending ? (
              <span className="jovy-spinner h-4 w-4" />
            ) : existing ? (
              <CheckIcon className="h-4 w-4" />
            ) : isFavorites ? (
              <HeartIcon className="h-4 w-4" />
            ) : (
              <ListIcon className="h-4 w-4" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-jovy-ink">{listName}</span>
            <span className="block text-xs text-jovy-ink-soft">
              {count} {count === 1 ? (spanish ? "producto" : "product") : (spanish ? "productos" : "products")}
            </span>
          </span>
          <span aria-hidden="true" className={cx("shrink-0 text-xs font-semibold", existing ? "text-jovy-teal-deep" : "text-jovy-ink-soft")}>
            {existing ? (spanish ? "Guardado" : "Saved") : (spanish ? "Agregar" : "Add")}
          </span>
        </button>
      </li>
    )
  }

  return (
    <div ref={rootRef} className="product-save relative mt-3 grid gap-2.5">
      <div className="product-save__actions flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          aria-pressed={inFavorites}
          aria-busy={pendingKey === "favorite"}
          onClick={() => void toggleFavorite()}
          disabled={pendingKey === "favorite"}
          className={cx(
            "product-save__button inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70",
            inFavorites
              ? "border-jovy-berry/30 bg-jovy-danger-soft text-jovy-berry"
              : "border-jovy-ink-line bg-white text-jovy-ink hover:border-jovy-berry/30 hover:bg-jovy-danger-soft/50",
          )}
        >
          <HeartIcon
            className={cx("h-4 w-4", inFavorites && !pendingKey && "jovy-pop")}
            filled={inFavorites}
          />
          <span>
            {pendingKey === "favorite"
              ? (spanish ? "Guardando…" : "Saving…")
              : inFavorites
                ? (spanish ? "En favoritos" : "In favorites")
                : (spanish ? "Guardar en favoritos" : "Save to favorites")}
          </span>
        </button>

        <button
          type="button"
          aria-expanded={panelOpen}
          aria-controls={panelOpen ? panelId : undefined}
          onClick={togglePanel}
          className="product-save__button inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-jovy-ink-line bg-white px-4 text-sm font-semibold text-jovy-ink transition-colors hover:bg-jovy-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
        >
          <BookmarkIcon className="h-4 w-4" />
          <span>{spanish ? "Guardar en lista" : "Save to list"}</span>
          <ChevronDownIcon className={cx("h-3.5 w-3.5 transition-transform", panelOpen && "rotate-180")} />
        </button>
      </div>

      {panelOpen ? (
        <div
          id={panelId}
          className="jovy-animate-in rounded-jovy border border-jovy-ink-line bg-white p-4 shadow-jovy-float"
        >
          {guest ? (
            <div className="grid gap-3">
              <p className="text-sm font-semibold text-jovy-ink">
                {spanish ? "Guarda tus antojos favoritos" : "Save your favorite treats"}
              </p>
              <p className="text-sm leading-6 text-jovy-ink-soft">
                {spanish
                  ? "Inicia sesión para guardar esta presentación en favoritos o en tus listas privadas."
                  : "Sign in to save this variant to favorites or your private lists."}
              </p>
              <Link href={`/${locale}/cuenta`} className={`${buttonClass("primary", "sm")} min-h-11 justify-self-start`}>
                {spanish ? "Inicia sesión" : "Sign in"}
              </Link>
            </div>
          ) : loading && !lists ? (
            <div role="status" className="flex items-center gap-2 py-1 text-sm text-jovy-ink-soft">
              <span className="jovy-spinner" aria-hidden="true" />
              {spanish ? "Cargando tus listas…" : "Loading your lists…"}
            </div>
          ) : loadError && !lists ? (
            <div className="grid gap-3">
              <p role="alert" className="text-sm font-medium text-jovy-danger">{loadError}</p>
              <button type="button" onClick={retryLoad} className={`${buttonClass("secondary", "sm")} min-h-11 justify-self-start`}>
                {spanish ? "Reintentar" : "Try again"}
              </button>
            </div>
          ) : lists ? (
            <div className="grid gap-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-jovy-ink-soft">
                  {spanish ? "Tus listas" : "Your lists"}
                </p>
                <button
                  type="button"
                  aria-label={spanish ? "Cerrar selector de listas" : "Close list picker"}
                  onClick={() => setPanelOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-full text-jovy-ink-soft transition-colors hover:bg-jovy-cream hover:text-jovy-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>

              <ul className="grid gap-1.5">
                {favorites ? renderListRow(favorites) : null}
                {customLists.map(renderListRow)}
              </ul>
              {!customLists.length ? (
                <p className="text-xs leading-5 text-jovy-ink-soft">
                  {spanish
                    ? "Aún no tienes listas propias. Crea una para separar antojos por ocasión."
                    : "You don't have custom lists yet. Create one to organize treats by occasion."}
                </p>
              ) : null}

              {showCreate ? (
                <form onSubmit={createList} noValidate className="grid gap-2 rounded-xl border border-jovy-ink-line bg-jovy-sand p-3">
                  <label htmlFor={`${panelId}-new`} className="text-xs font-semibold text-jovy-ink">
                    {spanish ? "Nombre de la nueva lista" : "New list name"}
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id={`${panelId}-new`}
                      name="new-list"
                      value={newListName}
                      required
                      maxLength={80}
                      autoFocus
                      autoComplete="off"
                      placeholder={spanish ? "Cumpleaños, oficina, regalos…" : "Birthday, office, gifts…"}
                      aria-invalid={createError ? true : undefined}
                      aria-describedby={createError ? `${panelId}-new-error` : undefined}
                      onChange={(event) => { setNewListName(event.target.value); if (createError) setCreateError("") }}
                      className={cx(
                        "min-h-11 min-w-0 flex-1 rounded-xl border bg-white px-3 text-base text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-jovy-teal-deep focus:ring-2 focus:ring-jovy-teal-deep/25",
                        createError ? "border-jovy-danger" : "border-jovy-ink-line",
                      )}
                    />
                    <button
                      type="submit"
                      disabled={pendingKey === "create"}
                      className={`${buttonClass("primary", "sm")} min-h-11`}
                    >
                      {pendingKey === "create"
                        ? (spanish ? "Creando…" : "Creating…")
                        : (spanish ? "Crear y guardar" : "Create and save")}
                    </button>
                  </div>
                  {createError ? (
                    <p id={`${panelId}-new-error`} role="alert" className="text-xs font-medium text-jovy-danger">
                      {createError}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { restoreCreateFocus.current = true; setShowCreate(false); setCreateError(""); setNewListName("") }}
                      disabled={pendingKey === "create"}
                      className="min-h-10 text-xs font-semibold text-jovy-ink-soft underline underline-offset-4 disabled:opacity-50"
                    >
                      {spanish ? "Cancelar" : "Cancel"}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  ref={createToggleRef}
                  type="button"
                  onClick={() => { setShowCreate(true); setCreateError("") }}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-dashed border-jovy-ink-line px-4 text-sm font-semibold text-jovy-ink transition-colors hover:border-jovy-teal hover:bg-jovy-teal-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
                >
                  <PlusIcon className="h-4 w-4" />
                  {spanish ? "Crear nueva lista" : "Create new list"}
                </button>
              )}

              {actionError ? <p role="alert" className="text-sm font-medium text-jovy-danger">{actionError}</p> : null}
              {status ? <p role="status" className="text-sm font-medium text-jovy-teal-deep">{status}</p> : null}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-jovy-ink-line pt-3">
                <Link
                  href={`/${locale}/cuenta/listas`}
                  className="inline-flex min-h-10 items-center text-sm font-semibold text-jovy-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
                >
                  {spanish ? "Ver mis listas" : "View my lists"}
                </Link>
                <span className="text-xs text-jovy-ink-soft">
                  {spanish ? "Solo tú puedes ver tus listas." : "Only you can see your lists."}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {actionError && !panelOpen ? (
        <p role="alert" className="text-xs font-medium text-jovy-danger">{actionError}</p>
      ) : null}
      {status && !panelOpen ? (
        <p role="status" className="text-xs font-medium text-jovy-teal-deep">{status}</p>
      ) : null}
    </div>
  )
}
