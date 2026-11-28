"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { Button, EmptyState, LoadingBlock, StatusBadge, TextField, buttonClass } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useCommerce } from "@/features/commerce/cart-provider"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"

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

  async function removeItem(itemId: string) {
    setPendingItem(itemId)
    try {
      await mutate({ action: "remove", list_id: listId, item_id: itemId })
    } catch {
      // `mutate` ya publicó el error en pantalla.
    } finally {
      setPendingItem(null)
    }
  }

  async function rename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) return
    try {
      await mutate({ action: "rename", list_id: listId, name: name.trim() })
      setRenaming(false)
    } catch {
      // El error queda visible junto a la lista.
    }
  }

  async function removeList() {
    if (!window.confirm(spanish ? "¿Eliminar esta lista? Los productos no se eliminarán del catálogo." : "Delete this list? Products will not be removed from the catalog.")) return
    setBusy(true)
    try {
      await jsonRequest("/api/account/lists", { method: "POST", body: JSON.stringify({ action: "delete", list_id: listId }) })
      router.push(`/${locale}/cuenta/listas`)
      router.refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo eliminar la lista." : "The list could not be deleted."))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LoadingBlock label={spanish ? "Cargando lista…" : "Loading list…"} />

  if (!list) {
    return (
      <EmptyState
        title={spanish ? "Lista no disponible" : "List unavailable"}
        description={error || (spanish ? "No encontramos esta lista en tu cuenta." : "We couldn't find this list in your account.")}
        action={<Link href={`/${locale}/cuenta/listas`} className={buttonClass("primary", "sm")}>{spanish ? "Volver a mis listas" : "Back to my lists"}</Link>}
      />
    )
  }

  const title = list.name ?? (spanish ? "Mis favoritos" : "My favorites")
  const isFavorites = list.name === null

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={`/${locale}/cuenta/listas`} className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4">
            {spanish ? "← Volver a mis listas" : "← Back to my lists"}
          </Link>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-jovy-ink">{title}</h2>
          <p className="mt-1 text-sm text-jovy-ink-soft">
            {list.items.length} {list.items.length === 1 ? (spanish ? "producto" : "product") : (spanish ? "productos" : "products")}
            {" · "}{spanish ? "Privada" : "Private"}
          </p>
        </div>
        {!isFavorites ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setRenaming((value) => !value)} disabled={busy}>
              {spanish ? "Renombrar" : "Rename"}
            </Button>
            <Button variant="danger" size="sm" onClick={() => void removeList()} disabled={busy}>
              {spanish ? "Eliminar lista" : "Delete list"}
            </Button>
          </div>
        ) : null}
      </div>

      {renaming ? (
        <form onSubmit={(event) => void rename(event)} className="flex flex-wrap items-end gap-3 rounded-jovy border border-jovy-ink-line bg-white p-4">
          <div className="min-w-52 flex-1">
            <TextField label={spanish ? "Nuevo nombre" : "New name"} name="list-name" value={name} maxLength={80} required
              onChange={(event) => setName(event.target.value)} />
          </div>
          <Button type="submit" disabled={busy || !name.trim()}>{spanish ? "Guardar" : "Save"}</Button>
          <Button variant="ghost" onClick={() => { setRenaming(false); setName(list.name ?? "") }}>{spanish ? "Cancelar" : "Cancel"}</Button>
        </form>
      ) : null}

      {error ? <p role="alert" className="rounded-xl border border-jovy-danger/30 bg-jovy-danger-soft px-4 py-3 text-sm text-jovy-danger">{error}</p> : null}

      {!list.items.length ? (
        <EmptyState
          title={spanish ? "Esta lista está vacía" : "This list is empty"}
          description={spanish
            ? "Abre un producto y usa «Guardar en lista» para agregarlo aquí."
            : "Open a product and use “Save to list” to add it here."}
          action={<Link href={`/${locale}/catalogo`} className={buttonClass("primary", "sm")}>{spanish ? "Explorar catálogo" : "Explore catalog"}</Link>}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.items.map(({ id, variant }) => (
            <li key={id} className="grid content-start gap-3 rounded-jovy border border-jovy-ink-line bg-white p-4 shadow-jovy-card">
              <div className="grid h-40 place-items-center overflow-hidden rounded-xl bg-jovy-sand">
                {variant?.thumbnail ? (
                  <img src={variant.thumbnail} alt={variant.product.title} width={160} height={160} loading="lazy" className="h-full w-full object-contain p-2" />
                ) : (
                  <span aria-hidden="true" className="h-10 w-10 rounded-full bg-jovy-teal/20" />
                )}
              </div>
              {variant ? (
                <>
                  <div className="min-w-0">
                    <Link href={`/${locale}/productos/${encodeURIComponent(variant.product.handle)}`} className="block text-sm font-semibold leading-5 text-jovy-ink underline-offset-4 hover:underline">
                      {variant.product.title}
                    </Link>
                    {variant.title ? <p className="mt-0.5 text-xs text-jovy-ink-soft">{variant.title}</p> : null}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-base font-semibold text-jovy-ink">
                      {variant.price !== null && variant.price !== undefined
                        ? formatMoney(variant.price, variant.currencyCode ?? "mxn", locale)
                        : (spanish ? "Precio no disponible" : "Price unavailable")}
                      {variant.originalPrice && variant.price !== null && variant.price !== undefined && variant.originalPrice > variant.price ? (
                        <span className="ml-2 text-xs font-normal text-jovy-ink-soft line-through">
                          {formatMoney(variant.originalPrice, variant.currencyCode ?? "mxn", locale)}
                        </span>
                      ) : null}
                    </p>
                    <StatusBadge tone={variant.available ? "success" : "danger"}>
                      {variant.available ? (spanish ? "Disponible" : "Available") : (spanish ? "No disponible" : "Unavailable")}
                    </StatusBadge>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t border-jovy-ink-line pt-3">
                    <Button size="sm" disabled={!variant.available || pendingItem === id} onClick={() => void addToCart(variant.id, id)}>
                      {pendingItem === id ? (spanish ? "Agregando…" : "Adding…") : (spanish ? "Agregar al carrito" : "Add to cart")}
                    </Button>
                    <Button variant="ghost" size="sm" disabled={pendingItem === id} onClick={() => void removeItem(id)}>
                      {spanish ? "Quitar" : "Remove"}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="grid gap-3">
                  <p className="text-sm text-jovy-ink-soft">{spanish ? "Esta presentación ya no está disponible." : "This variant is no longer available."}</p>
                  <Button variant="secondary" size="sm" disabled={pendingItem === id} onClick={() => void removeItem(id)}>
                    {spanish ? "Quitar de la lista" : "Remove from list"}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
