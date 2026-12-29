"use client"

import Link from "next/link"

import { ListIcon } from "@/components/icons"
import { ArrowRightIcon, HeartIcon, PlusIcon } from "@/components/icons-animated"
import { Button, EmptyState, SectionTitle, Skeleton, TextField, buttonClass } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { ListCover } from "./account-visuals"

export function ListsHeader({ spanish }: { spanish: boolean }) {
  return (
    <header>
      <h2 className="account-heading">{spanish ? "Mis listas" : "My lists"}</h2>
      <p className="account-lead">
        {spanish
          ? "Guarda antojos en favoritos u organiza listas propias. Son privadas: solo tú puedes verlas."
          : "Save treats to favorites or organize your own lists. They are private: only you can see them."}
      </p>
    </header>
  )
}

export function ListsLoadState({
  lists,
  error,
  spanish,
  onRetry,
}: {
  lists: CustomerList[] | null
  error: string
  spanish: boolean
  onRetry: () => void
}) {
  if (!lists && error) {
    return (
      <EmptyState
        icon={<HeartIcon className="h-6 w-6" />}
        title={spanish ? "No pudimos cargar tus listas" : "We couldn't load your lists"}
        description={error}
        action={(
          <Button size="sm" onClick={onRetry}>
            {spanish ? "Reintentar" : "Try again"}
          </Button>
        )}
      />
    )
  }
  if (lists || error) return null
  return (
    <div role="status" className="grid gap-5">
      <span className="sr-only">{spanish ? "Cargando listas…" : "Loading lists…"}</span>
      <Skeleton className="h-56 w-full rounded-jovy-lg" />
      <Skeleton className="h-36 w-full" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-60 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    </div>
  )
}

function FavoritesHero({
  favorites,
  locale,
  spanish,
}: {
  favorites: CustomerList | null
  locale: Locale
  spanish: boolean
}) {
  if (!favorites) return null
  const count = favorites.items.length
  return (
    <Link
      href={`/${locale}/cuenta/listas/${encodeURIComponent(favorites.id)}`}
      className={`account-list-hero group grid ${
        count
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
          {count
            ? (count === 1
              ? (spanish ? "1 producto guardado para cuando quieras volver a él." : "1 saved product to come back to.")
              : (spanish ? `${count} productos guardados para cuando quieras volver a ellos.` : `${count} saved products to come back to.`))
            : (spanish ? "Todavía no tienes favoritos. Toca el corazón en cualquier producto." : "No favorites yet. Tap the heart on any product.")}
        </p>
        <span className={`${buttonClass("secondary", "sm")} mt-4 w-full justify-center sm:w-fit`}>
          {spanish ? "Ver mis favoritos" : "View my favorites"}
          <ArrowRightIcon className="h-4 w-4" />
        </span>
      </div>
      {count ? (
        <div className="relative mt-5 lg:mt-0">
          <ListCover list={favorites} locale={locale} variant="hero" />
        </div>
      ) : null}
    </Link>
  )
}

function NewListForm({
  spanish,
  name,
  nameError,
  busy,
  onNameChange,
  onSubmit,
}: {
  spanish: boolean
  name: string
  nameError: string
  busy: boolean
  onNameChange: (value: string) => void
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
}) {
  return (
    <form
      onSubmit={onSubmit}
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
            onChange={(event) => onNameChange(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={busy} className="w-full sm:w-auto">
          {busy ? (spanish ? "Creando…" : "Creating…") : (spanish ? "Crear lista" : "Create list")}
        </Button>
      </div>
    </form>
  )
}

function CustomListCard({
  list,
  locale,
  spanish,
}: {
  list: CustomerList
  locale: Locale
  spanish: boolean
}) {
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
}

export function CustomListsSection({
  lists,
  locale,
  spanish,
  name,
  nameError,
  busy,
  onNameChange,
  onCreate,
}: {
  lists: CustomerList[]
  locale: Locale
  spanish: boolean
  name: string
  nameError: string
  busy: boolean
  onNameChange: (value: string) => void
  onCreate: (event: React.FormEvent<HTMLFormElement>) => void
}) {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle as="h3">{spanish ? "Listas propias" : "Custom lists"}</SectionTitle>
        <span className="account-count-chip">
          {lists.length}
        </span>
      </div>

      <NewListForm
        spanish={spanish}
        name={name}
        nameError={nameError}
        busy={busy}
        onNameChange={onNameChange}
        onSubmit={onCreate}
      />

      {lists.length ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {lists.map((list) => (
            <CustomListCard key={list.id} list={list} locale={locale} spanish={spanish} />
          ))}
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
  )
}

export function ListsContent({
  lists,
  favorites,
  custom,
  locale,
  spanish,
  name,
  nameError,
  busy,
  error,
  onRetry,
  onNameChange,
  onCreate,
}: {
  lists: CustomerList[] | null
  favorites: CustomerList | null
  custom: CustomerList[]
  locale: Locale
  spanish: boolean
  name: string
  nameError: string
  busy: boolean
  error: string
  onRetry: () => void
  onNameChange: (value: string) => void
  onCreate: (event: React.FormEvent<HTMLFormElement>) => void
}) {
  if (!lists) {
    return (
      <ListsLoadState
        lists={lists}
        error={error}
        spanish={spanish}
        onRetry={onRetry}
      />
    )
  }
  return (
    <>
      <FavoritesHero favorites={favorites} locale={locale} spanish={spanish} />
      <CustomListsSection
        lists={custom}
        locale={locale}
        spanish={spanish}
        name={name}
        nameError={nameError}
        busy={busy}
        onNameChange={onNameChange}
        onCreate={onCreate}
      />
    </>
  )
}
