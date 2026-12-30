"use client"

import { useEffect, useId, useRef, useState, type FormEvent } from "react"

import {
  BookmarkIcon,
  HeartIcon,
} from "@/components/icons-animated"
import { cx } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { jsonRequest } from "./account-request"
import {
  itemInList,
  listDisplayName,
  removedListMessage,
  requestLists,
  savedListMessage,
  saveListErrorText,
  saveListState,
  saveToListCopy,
} from "./save-to-list-model"
import { SaveListPanel } from "./save-to-list-parts"
import { useToast } from "./toast-provider"

/**
 * Acciones de guardado del producto: favorito con un clic y selector de listas
 * desplegable con creación en línea. El estado del corazón se consulta en modo
 * resumen (sin precios ni disponibilidad) para no cargar el catálogo completo.
 */
export function SaveToList({ locale, variantId }: { locale: Locale; variantId: string }) {
  const spanish = locale === "es"
  const copy = saveToListCopy(spanish)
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
      setLoadError(saveListErrorText(reason, spanish, "lists"))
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
        setLoadError(saveListErrorText(reason, spanish, "lists"))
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

  const { favorites, favoriteItem, inFavorites, customLists, savedToCustomList } = saveListState(lists, variantId)
  const favoriteLabel = inFavorites ? copy.removeFavorites : copy.saveFavorites
  const listLabel = copy.saveToList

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
        const message = copy.removedFavorites
        setStatus(message)
        notify({ title: message, tone: "info" })
      } else {
        await postList({ action: "add", list_id: "favorites", variant_id: variantId })
        await refreshLists()
        const message = copy.savedFavorites
        setStatus(message)
        notify({
          title: message,
          description: copy.savedFavoritesHint,
        })
      }
    } catch (reason) {
      const message = saveListErrorText(reason, spanish, "favorite")
      setActionError(message)
      notify({ title: message, tone: "error" })
    } finally {
      setPendingKey(null)
    }
  }

  async function toggleList(list: CustomerList) {
    if (pendingKey || guest || !lists) return
    const existing = itemInList(list, variantId)
    const listName = listDisplayName(list, copy)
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
      setStatus(existing ? removedListMessage(listName, spanish) : savedListMessage(listName, spanish))
    } catch (reason) {
      setActionError(saveListErrorText(reason, spanish, "list"))
    } finally {
      setPendingKey(null)
    }
  }

  async function createList(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pendingKey) return
    const trimmed = newListName.trim()
    if (!trimmed) {
      setCreateError(copy.nameRequired)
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
      const message = savedListMessage(trimmed, spanish)
      setStatus(message)
      notify({
        title: copy.listCreated,
        description: message,
      })
    } catch (reason) {
      if (createdId) await refreshLists().catch(() => undefined)
      setCreateError(saveListErrorText(reason, spanish, "create"))
    } finally {
      setPendingKey(null)
    }
  }

  return (
    <div ref={rootRef} className="product-save">
      <div
        className="product-save__actions"
        role="group"
        aria-label={copy.groupLabel}
      >
        <button
          type="button"
          aria-pressed={inFavorites}
          aria-busy={pendingKey === "favorite"}
          aria-label={favoriteLabel}
          title={favoriteLabel}
          onClick={() => void toggleFavorite()}
          disabled={pendingKey === "favorite"}
          className="product-save__icon-button"
        >
          {pendingKey === "favorite" ? (
            <span className="jovy-spinner" aria-hidden="true" />
          ) : (
            <HeartIcon
              className={cx("product-save__icon", inFavorites && "jovy-pop")}
              filled={inFavorites}
            />
          )}
        </button>

        <button
          type="button"
          aria-expanded={panelOpen}
          aria-controls={panelOpen ? panelId : undefined}
          aria-label={listLabel}
          title={listLabel}
          onClick={togglePanel}
          className={cx(
            "product-save__icon-button",
            savedToCustomList && "is-saved",
          )}
        >
          <BookmarkIcon className="product-save__icon" filled={savedToCustomList} />
        </button>
      </div>

      <SaveListPanel
        open={panelOpen}
        panelId={panelId}
        locale={locale}
        copy={copy}
        lists={lists}
        loading={loading}
        guest={guest}
        loadError={loadError}
        variantId={variantId}
        favorites={favorites}
        customLists={customLists}
        pendingKey={pendingKey}
        actionError={actionError}
        status={status}
        showCreate={showCreate}
        newListName={newListName}
        createError={createError}
        createToggleRef={createToggleRef}
        onRetry={() => void retryLoad()}
        onToggleList={(list) => void toggleList(list)}
        onClose={() => setPanelOpen(false)}
        onNameChange={(value) => { setNewListName(value); if (createError) setCreateError("") }}
        onCreateSubmit={(event) => void createList(event)}
        onOpenCreate={() => { setShowCreate(true); setCreateError("") }}
        onCancelCreate={() => { restoreCreateFocus.current = true; setShowCreate(false); setCreateError(""); setNewListName("") }}
      />
    </div>
  )
}
