"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { Button, Card, EmptyState, LoadingBlock, SectionTitle, TextField, buttonClass } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"

import { useAccount } from "./account-context"

export function AccountListsView({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const { customer } = useAccount()
  const [lists, setLists] = useState<CustomerList[] | null>(null)
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const inFlight = useRef(false)

  const load = () => jsonRequest<{ lists: CustomerList[] }>("/api/account/lists").then(({ lists }) => setLists(lists))

  useEffect(() => {
    const controller = new AbortController()
    void jsonRequest<{ lists: CustomerList[] }>("/api/account/lists", { signal: controller.signal })
      .then(({ lists }) => { if (!controller.signal.aborted) setLists(lists) })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : (spanish ? "No se pudieron cargar tus listas." : "We couldn't load your lists."))
      })
    return () => controller.abort()
  }, [spanish, customer.id])

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError("")
    try {
      await jsonRequest("/api/account/lists", {
        method: "POST",
        body: JSON.stringify({ action: "create", name: name.trim() }),
      })
      setName("")
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo crear la lista." : "The list could not be created."))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  const favorites = lists?.find((list) => list.id === "favorites") ?? null
  const custom = lists?.filter((list) => list.id !== "favorites") ?? []

  return (
    <div className="grid gap-5">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight text-jovy-ink">{spanish ? "Mis listas" : "My lists"}</h2>
        <p className="mt-1 text-sm leading-6 text-jovy-ink-soft">
          {spanish
            ? "Guarda antojos en favoritos u organiza listas propias. Son privadas: solo tú puedes verlas."
            : "Save treats to favorites or organize your own lists. They are private: only you can see them."}
        </p>
      </header>

      {error ? <EmptyState title={spanish ? "No pudimos cargar tus listas" : "We couldn't load your lists"} description={error} /> : null}
      {!lists && !error ? <LoadingBlock label={spanish ? "Cargando listas…" : "Loading lists…"} /> : null}

      {lists ? (
        <>
          {favorites ? (
            <Link href={`/${locale}/cuenta/listas/${encodeURIComponent(favorites.id)}`} className="block">
              <Card className="transition hover:border-jovy-ink/30">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-jovy-berry">{spanish ? "Favoritos" : "Favorites"}</p>
                    <SectionTitle className="mt-1">{spanish ? "Mis favoritos" : "My favorites"}</SectionTitle>
                    <p className="mt-1 text-sm text-jovy-ink-soft">
                      {favorites.items.length
                        ? (favorites.items.length === 1
                            ? (spanish ? "1 producto guardado" : "1 saved product")
                            : (spanish ? `${favorites.items.length} productos guardados` : `${favorites.items.length} saved products`))
                        : (spanish ? "Aún no guardas favoritos." : "No favorites saved yet.")}
                    </p>
                  </div>
                  <span aria-hidden="true" className="text-xl text-jovy-ink-soft">→</span>
                </div>
                <ListPreview list={favorites} />
              </Card>
            </Link>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <SectionTitle>{spanish ? "Listas propias" : "Custom lists"}</SectionTitle>
            <span className="text-sm text-jovy-ink-soft">{custom.length}</span>
          </div>

          <form onSubmit={create} className="flex flex-wrap items-end gap-3 rounded-jovy border border-jovy-ink-line bg-white p-4">
            <div className="min-w-52 flex-1">
              <TextField label={spanish ? "Nueva lista" : "New list"} name="new-list" maxLength={80} required
                placeholder={spanish ? "Cumpleaños, oficina, regalos…" : "Birthday, office, gifts…"}
                value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <Button type="submit" disabled={busy || !name.trim()}>{busy ? (spanish ? "Creando…" : "Creating…") : (spanish ? "Crear lista" : "Create list")}</Button>
          </form>

          {custom.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {custom.map((list) => (
                <li key={list.id}>
                  <Link href={`/${locale}/cuenta/listas/${encodeURIComponent(list.id)}`} className="block h-full">
                    <Card className="h-full transition hover:border-jovy-ink/30">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <SectionTitle as="h3" className="truncate">{list.name}</SectionTitle>
                          <p className="mt-1 text-sm text-jovy-ink-soft">
                            {list.items.length} {list.items.length === 1 ? (spanish ? "producto" : "product") : (spanish ? "productos" : "products")}
                          </p>
                        </div>
                        <span aria-hidden="true" className="text-jovy-ink-soft">→</span>
                      </div>
                      <ListPreview list={list} />
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={spanish ? "Crea tu primera lista" : "Create your first list"}
              description={spanish
                ? "Una lista te ayuda a separar antojos para una ocasión, una persona o una idea."
                : "A list helps you separate treats for an occasion, a person or an idea."}
              action={<Link href={`/${locale}/catalogo`} className={buttonClass("secondary", "sm")}>{spanish ? "Buscar productos" : "Find products"}</Link>}
            />
          )}
        </>
      ) : null}
    </div>
  )
}

export function ListPreview({ list }: { list: CustomerList }) {
  const thumbs = list.items.flatMap((item) => item.variant?.thumbnail ? [item.variant.thumbnail] : []).slice(0, 4)
  if (!thumbs.length) return null
  return (
    <div className="mt-3 flex gap-2" aria-hidden="true">
      {thumbs.map((src, index) => (
        <span key={`${src}-${index}`} className="grid h-12 w-12 place-items-center overflow-hidden rounded-xl border border-jovy-ink-line bg-jovy-sand">
          <img src={src} alt="" width={48} height={48} loading="lazy" className="h-full w-full object-contain p-1" />
        </span>
      ))}
    </div>
  )
}
