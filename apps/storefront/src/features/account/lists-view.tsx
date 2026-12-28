"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { ListIcon } from "@/components/icons"
import { ArrowRightIcon, HeartIcon, PlusIcon } from "@/components/icons-animated"
import { Alert, Button, EmptyState, SectionTitle, Skeleton, TextField, buttonClass } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"
import { ListCover } from "./account-visuals"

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

  return (
    <div className="grid gap-6">
      <header>
        <h2 className="account-heading">{spanish ? "Mis listas" : "My lists"}</h2>
        <p className="account-lead">
          {spanish
            ? "Guarda antojos en favoritos u organiza listas propias. Son privadas: solo tú puedes verlas."
            : "Save treats to favorites or organize your own lists. They are private: only you can see them."}
        </p>
      </header>

      {error && lists ? <Alert tone="error">{error}</Alert> : null}

      {!lists && error ? (
        <EmptyState
          icon={<HeartIcon className="h-6 w-6" />}
          title={spanish ? "No pudimos cargar tus listas" : "We couldn't load your lists"}
          description={error}
          action={(
            <Button size="sm" onClick={() => { setError(""); setReloadKey((value) => value + 1) }}>
              {spanish ? "Reintentar" : "Try again"}
            </Button>
          )}
        />
      ) : null}

      {!lists && !error ? (
        <div role="status" className="grid gap-5">
          <span className="sr-only">{spanish ? "Cargando listas…" : "Loading lists…"}</span>
          <Skeleton className="h-56 w-full rounded-jovy-lg" />
          <Skeleton className="h-36 w-full" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-60 w-full" />
            <Skeleton className="h-60 w-full" />
          </div>
        </div>
      ) : null}

      {lists ? (
        <>
          {favorites ? (
            <Link
              href={`/${locale}/cuenta/listas/${encodeURIComponent(favorites.id)}`}
              className={`account-list-hero group grid ${
                favorites.items.length
                  ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] lg:items-center lg:gap-6"
                  : ""
              }`}
            >
              <div className="relative min-w-0">
                <span className="account-eyebrow inline-flex items-center gap-1.5">
                  <HeartIcon className="h-4 w-4" />
                  {spanish ? "Favoritos" : "Favorites"}
                </span>
                <h3 className="account-heading-sm mt-2">
                  {spanish ? "Mis favoritos" : "My favorites"}
                </h3>
                <p className="mt-1 text-sm leading-6 text-jovy-ink-soft">
                  {favorites.items.length
                    ? (favorites.items.length === 1
                        ? (spanish ? "1 producto guardado para cuando quieras volver a él." : "1 saved product to come back to.")
                        : (spanish ? `${favorites.items.length} productos guardados para cuando quieras volver a ellos.` : `${favorites.items.length} saved products to come back to.`))
                    : (spanish ? "Todavía no tienes favoritos. Toca el corazón en cualquier producto." : "No favorites yet. Tap the heart on any product.")}
                </p>
                <span className={`${buttonClass("secondary", "sm")} mt-4 w-full justify-center sm:w-fit`}>
                  {spanish ? "Ver mis favoritos" : "View my favorites"}
                  <ArrowRightIcon className="h-4 w-4" />
                </span>
              </div>
              {favorites.items.length ? (
                <div className="relative mt-5 lg:mt-0">
                  <ListCover list={favorites} locale={locale} variant="hero" />
                </div>
              ) : null}
            </Link>
          ) : null}

          <div className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionTitle as="h3">{spanish ? "Listas propias" : "Custom lists"}</SectionTitle>
              <span className="account-count-chip">
                {custom.length}
              </span>
            </div>

            <form
              onSubmit={create}
              noValidate
              aria-labelledby="new-list-heading"
              className="jovy-card p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-jovy-teal-soft text-jovy-teal-deep">
                  <PlusIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 id="new-list-heading" className="text-base font-semibold text-jovy-ink">
                    {spanish ? "Crear una lista nueva" : "Create a new list"}
                  </h3>
                  <p className="mt-0.5 text-sm leading-5 text-jovy-ink-soft">
                    {spanish
                      ? "Agrupa antojos por ocasión, persona o idea. Puedes tener hasta 12 listas privadas."
                      : "Group treats by occasion, person or idea. You can have up to 12 private lists."}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1">
                  <TextField
                    label={spanish ? "Nueva lista" : "New list"}
                    name="new-list"
                    required
                    maxLength={80}
                    placeholder={spanish ? "Cumpleaños, oficina, regalos…" : "Birthday, office, gifts…"}
                    value={name}
                    error={nameError}
                    onChange={(event) => { setName(event.target.value); if (nameError) setNameError("") }}
                  />
                </div>
                <Button type="submit" disabled={busy} className="w-full sm:w-auto">
                  {busy ? (spanish ? "Creando…" : "Creating…") : (spanish ? "Crear lista" : "Create list")}
                </Button>
              </div>
            </form>

            {custom.length ? (
              <ul className="grid gap-4 lg:grid-cols-2">
                {custom.map((list) => {
                  const count = list.items.length
                  return (
                    <li key={list.id} className="min-w-0">
                      <Link
                        href={`/${locale}/cuenta/listas/${encodeURIComponent(list.id)}`}
                        className="account-list-card group p-3"
                      >
                        <ListCover list={list} locale={locale} />
                        <div className="flex flex-1 flex-col px-1 pb-1 pt-3">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="account-heading-sm min-w-0 break-words">{list.name}</h3>
                            <span aria-hidden="true" className="account-list-card__arrow mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full">
                              <ArrowRightIcon className="h-3.5 w-3.5" />
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-jovy-ink-soft">
                            {count} {count === 1 ? (spanish ? "producto" : "product") : (spanish ? "productos" : "products")}
                          </p>
                          <span className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-jovy-teal-deep">
                            {spanish ? "Abrir lista" : "Open list"}
                          </span>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState
                icon={<ListIcon className="h-6 w-6" />}
                title={spanish ? "Crea tu primera lista" : "Create your first list"}
                description={spanish
                  ? "Una lista te ayuda a separar antojos para una ocasión, una persona o una idea."
                  : "A list helps you separate treats for an occasion, a person or an idea."}
                action={<Link href={`/${locale}/catalogo`} className={buttonClass("secondary", "sm")}>{spanish ? "Buscar productos" : "Find products"}</Link>}
              />
            )}
          </div>
        </>
      ) : null}
    </div>
  )
}
