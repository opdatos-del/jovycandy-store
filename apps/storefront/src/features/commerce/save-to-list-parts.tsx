"use client"

import Link from "next/link"
import type { FormEvent, Ref } from "react"

import { ListIcon } from "@/components/icons"
import {
  CheckIcon,
  CloseIcon,
  HeartIcon,
  PlusIcon,
} from "@/components/icons-animated"
import { buttonClass, cx } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import {
  itemInList,
  listDisplayName,
  type SaveToListCopy,
} from "./save-to-list-model"

export function SaveListRow({
  list,
  variantId,
  copy,
  pendingKey,
  onToggle,
}: {
  list: CustomerList
  variantId: string
  copy: SaveToListCopy
  pendingKey: string | null
  onToggle: (list: CustomerList) => void
}) {
  const existing = itemInList(list, variantId)
  const listName = listDisplayName(list, copy)
  const isFavorites = list.id === "favorites"
  const rowPending = pendingKey === `list:${list.id}`
  const count = list.items.length
  return (
    <li>
      <button
        type="button"
        aria-pressed={Boolean(existing)}
        disabled={Boolean(pendingKey)}
        onClick={() => void onToggle(list)}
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
            {count} {count === 1 ? copy.product : copy.products}
          </span>
        </span>
        <span aria-hidden="true" className={cx("shrink-0 text-xs font-semibold", existing ? "text-jovy-teal-deep" : "text-jovy-ink-soft")}>
          {existing ? copy.saved : copy.add}
        </span>
      </button>
    </li>
  )
}

export function SaveListGuest({ locale, copy }: { locale: Locale; copy: SaveToListCopy }) {
  return (
    <div className="grid gap-3">
      <p className="text-sm font-semibold text-jovy-ink">
        {copy.guestTitle}
      </p>
      <p className="text-sm leading-6 text-jovy-ink-soft">
        {copy.guestDescription}
      </p>
      <Link href={`/${locale}/cuenta`} className={`${buttonClass("primary", "sm")} min-h-11 justify-self-start`}>
        {copy.signIn}
      </Link>
    </div>
  )
}

export function SaveListLoading({ copy }: { copy: SaveToListCopy }) {
  return (
    <div role="status" className="flex items-center gap-2 py-1 text-sm text-jovy-ink-soft">
      <span className="jovy-spinner" aria-hidden="true" />
      {copy.loadingLists}
    </div>
  )
}

export function SaveListLoadError({
  copy,
  loadError,
  onRetry,
}: {
  copy: SaveToListCopy
  loadError: string
  onRetry: () => void
}) {
  return (
    <div className="grid gap-3">
      <p role="alert" className="text-sm font-medium text-jovy-danger">{loadError}</p>
      <button type="button" onClick={onRetry} className={`${buttonClass("secondary", "sm")} min-h-11 justify-self-start`}>
        {copy.retry}
      </button>
    </div>
  )
}

export function SaveListCreateForm({
  panelId,
  copy,
  name,
  error,
  pending,
  onNameChange,
  onSubmit,
  onCancel,
}: {
  panelId: string
  copy: SaveToListCopy
  name: string
  error: string
  pending: boolean
  onNameChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-2 rounded-xl border border-jovy-ink-line bg-jovy-sand p-3">
      <label htmlFor={`${panelId}-new`} className="text-xs font-semibold text-jovy-ink">
        {copy.newListLabel}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={`${panelId}-new`}
          name="new-list"
          value={name}
          required
          maxLength={80}
          autoFocus
          autoComplete="off"
          placeholder={copy.newListPlaceholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${panelId}-new-error` : undefined}
          onChange={(event) => onNameChange(event.target.value)}
          className={cx(
            "min-h-11 min-w-0 flex-1 rounded-xl border bg-white px-3 text-base text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-jovy-teal-deep focus:ring-2 focus:ring-jovy-teal-deep/25",
            error ? "border-jovy-danger" : "border-jovy-ink-line",
          )}
        />
        <button
          type="submit"
          disabled={pending}
          className={`${buttonClass("primary", "sm")} min-h-11`}
        >
          {pending ? copy.creating : copy.createAndSave}
        </button>
      </div>
      {error ? (
        <p id={`${panelId}-new-error`} role="alert" className="text-xs font-medium text-jovy-danger">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="min-h-10 text-xs font-semibold text-jovy-ink-soft underline underline-offset-4 disabled:opacity-50"
        >
          {copy.cancel}
        </button>
      </div>
    </form>
  )
}

export function SaveListCreateToggle({
  copy,
  toggleRef,
  onOpen,
}: {
  copy: SaveToListCopy
  toggleRef: Ref<HTMLButtonElement>
  onOpen: () => void
}) {
  return (
    <button
      ref={toggleRef}
      type="button"
      onClick={onOpen}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-dashed border-jovy-ink-line px-4 text-sm font-semibold text-jovy-ink transition-colors hover:border-jovy-teal hover:bg-jovy-teal-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
    >
      <PlusIcon className="h-4 w-4" />
      {copy.createNewList}
    </button>
  )
}

export function SaveListContent({
  panelId,
  locale,
  copy,
  variantId,
  favorites,
  customLists,
  pendingKey,
  actionError,
  status,
  showCreate,
  newListName,
  createError,
  createToggleRef,
  onToggleList,
  onClose,
  onNameChange,
  onCreateSubmit,
  onOpenCreate,
  onCancelCreate,
}: {
  panelId: string
  locale: Locale
  copy: SaveToListCopy
  variantId: string
  favorites: CustomerList | null
  customLists: CustomerList[]
  pendingKey: string | null
  actionError: string
  status: string
  showCreate: boolean
  newListName: string
  createError: string
  createToggleRef: Ref<HTMLButtonElement>
  onToggleList: (list: CustomerList) => void
  onClose: () => void
  onNameChange: (value: string) => void
  onCreateSubmit: (event: FormEvent<HTMLFormElement>) => void
  onOpenCreate: () => void
  onCancelCreate: () => void
}) {
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-jovy-ink-soft">
          {copy.yourLists}
        </p>
        <button
          type="button"
          aria-label={copy.closePicker}
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-full text-jovy-ink-soft transition-colors hover:bg-jovy-cream hover:text-jovy-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      <ul className="grid gap-1.5">
        {favorites ? (
          <SaveListRow key={favorites.id} list={favorites} variantId={variantId} copy={copy} pendingKey={pendingKey} onToggle={onToggleList} />
        ) : null}
        {customLists.map((list) => (
          <SaveListRow key={list.id} list={list} variantId={variantId} copy={copy} pendingKey={pendingKey} onToggle={onToggleList} />
        ))}
      </ul>
      {!customLists.length ? (
        <p className="text-xs leading-5 text-jovy-ink-soft">
          {copy.emptyCustom}
        </p>
      ) : null}

      {showCreate ? (
        <SaveListCreateForm
          panelId={panelId}
          copy={copy}
          name={newListName}
          error={createError}
          pending={pendingKey === "create"}
          onNameChange={onNameChange}
          onSubmit={onCreateSubmit}
          onCancel={onCancelCreate}
        />
      ) : (
        <SaveListCreateToggle copy={copy} toggleRef={createToggleRef} onOpen={onOpenCreate} />
      )}

      {actionError ? <p role="alert" className="text-sm font-medium text-jovy-danger">{actionError}</p> : null}
      {status ? <p role="status" className="text-sm font-medium text-jovy-teal-deep">{status}</p> : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-jovy-ink-line pt-3">
        <Link
          href={`/${locale}/cuenta/listas`}
          className="inline-flex min-h-10 items-center text-sm font-semibold text-jovy-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-offset-2"
        >
          {copy.viewLists}
        </Link>
        <span className="text-xs text-jovy-ink-soft">
          {copy.privacyNote}
        </span>
      </div>
    </div>
  )
}

export function SaveListPanel({
  open,
  panelId,
  locale,
  copy,
  lists,
  loading,
  guest,
  loadError,
  variantId,
  favorites,
  customLists,
  pendingKey,
  actionError,
  status,
  showCreate,
  newListName,
  createError,
  createToggleRef,
  onRetry,
  onToggleList,
  onClose,
  onNameChange,
  onCreateSubmit,
  onOpenCreate,
  onCancelCreate,
}: {
  open: boolean
  panelId: string
  locale: Locale
  copy: SaveToListCopy
  lists: CustomerList[] | null
  loading: boolean
  guest: boolean
  loadError: string
  variantId: string
  favorites: CustomerList | null
  customLists: CustomerList[]
  pendingKey: string | null
  actionError: string
  status: string
  showCreate: boolean
  newListName: string
  createError: string
  createToggleRef: Ref<HTMLButtonElement>
  onRetry: () => void
  onToggleList: (list: CustomerList) => void
  onClose: () => void
  onNameChange: (value: string) => void
  onCreateSubmit: (event: FormEvent<HTMLFormElement>) => void
  onOpenCreate: () => void
  onCancelCreate: () => void
}) {
  if (!open) return null
  return (
    <div
      id={panelId}
      className="product-save__panel jovy-animate-in rounded-jovy border border-jovy-ink-line bg-white p-4 shadow-jovy-float"
    >
      {guest ? (
        <SaveListGuest locale={locale} copy={copy} />
      ) : loading && !lists ? (
        <SaveListLoading copy={copy} />
      ) : loadError && !lists ? (
        <SaveListLoadError copy={copy} loadError={loadError} onRetry={onRetry} />
      ) : lists ? (
        <SaveListContent
          panelId={panelId}
          locale={locale}
          copy={copy}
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
          onToggleList={onToggleList}
          onClose={onClose}
          onNameChange={onNameChange}
          onCreateSubmit={onCreateSubmit}
          onOpenCreate={onOpenCreate}
          onCancelCreate={onCancelCreate}
        />
      ) : null}
    </div>
  )
}
