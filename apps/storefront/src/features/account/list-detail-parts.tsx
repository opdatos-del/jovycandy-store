"use client"

import Link from "next/link"
import type { FormEvent, Ref } from "react"

import { ListIcon, LockIcon } from "@/components/icons"
import { ArrowLeftIcon, HeartIcon, PencilIcon, TrashIcon } from "@/components/icons-animated"
import { Button, EmptyState, Skeleton, StatusBadge, TextField, buttonClass } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

import { ListCover } from "./account-visuals"
import {
  listDeleteHeading,
  listDetailCopy,
  listItemPresentation,
  type ListItem,
} from "./list-detail-model"

function ListBackLink({ locale, spanish }: { locale: Locale; spanish: boolean }) {
  const copy = listDetailCopy(spanish)
  return (
    <Link
      href={`/${locale}/cuenta/listas`}
      className="account-back-link"
    >
      <ArrowLeftIcon className="h-4 w-4" />
      {copy.back}
    </Link>
  )
}

export function ListDetailLoading({ spanish }: { spanish: boolean }) {
  const copy = listDetailCopy(spanish)
  return (
    <div role="status" className="grid gap-5">
      <span className="sr-only">{copy.loading}</span>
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

export function ListDetailUnavailable({
  locale,
  spanish,
  error,
}: {
  locale: Locale
  spanish: boolean
  error: string
}) {
  const copy = listDetailCopy(spanish)
  return (
    <div className="grid gap-4">
      <ListBackLink locale={locale} spanish={spanish} />
      <EmptyState
        icon={<ListIcon className="h-6 w-6" />}
        title={copy.unavailableTitle}
        description={error || copy.unavailableDescription}
        action={<Link href={`/${locale}/cuenta/listas`} className={buttonClass("primary", "sm")}>{copy.back}</Link>}
      />
    </div>
  )
}

export function ListDetailHead({
  locale,
  spanish,
  isFavorites,
  renaming,
  confirmingDelete,
  busy,
  deleteButtonRef,
  onToggleRename,
  onRequestDelete,
}: {
  locale: Locale
  spanish: boolean
  isFavorites: boolean
  renaming: boolean
  confirmingDelete: boolean
  busy: boolean
  deleteButtonRef: Ref<HTMLButtonElement>
  onToggleRename: () => void
  onRequestDelete: () => void
}) {
  const copy = listDetailCopy(spanish)
  return (
    <div className="account-page-head flex flex-wrap items-center justify-between gap-3">
      <ListBackLink locale={locale} spanish={spanish} />
      {!isFavorites ? (
        <div className="account-page-head__actions flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="min-h-11"
            aria-expanded={renaming}
            aria-controls={renaming ? "rename-list-panel" : undefined}
            onClick={onToggleRename}
            disabled={busy}
          >
            <PencilIcon className="h-4 w-4" />
            {copy.rename}
          </Button>
          <button
            ref={deleteButtonRef}
            type="button"
            className={`${buttonClass("danger", "sm")} min-h-11`}
            aria-expanded={confirmingDelete}
            aria-controls={confirmingDelete ? "delete-list-panel" : undefined}
            onClick={onRequestDelete}
            disabled={busy}
          >
            <TrashIcon className="h-4 w-4" />
            {copy.deleteList}
          </button>
        </div>
      ) : null}
    </div>
  )
}

export function ListHero({
  list,
  locale,
  spanish,
  title,
  isFavorites,
  total,
}: {
  list: CustomerList
  locale: Locale
  spanish: boolean
  title: string
  isFavorites: boolean
  total: number
}) {
  const copy = listDetailCopy(spanish)
  const countLabel = total === 1 ? copy.productSingular : copy.productPlural
  return (
    <section className="account-list-hero">
      <div className={total ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_12rem] lg:items-center" : "min-w-0"}>
        <div className="min-w-0">
          <span className="account-eyebrow inline-flex items-center gap-1.5">
            {isFavorites ? <HeartIcon className="h-4 w-4" /> : <ListIcon className="h-4 w-4" />}
            {isFavorites ? copy.favorites : copy.privateList}
          </span>
          <h2 className="account-heading mt-1.5 break-words">{title}</h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-jovy-ink-soft">
            <span>{total} {countLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <LockIcon className="h-3.5 w-3.5" />
              {copy.private}
            </span>
          </p>
        </div>
        {total ? (
          <div className="account-list-hero__cover mx-auto w-full max-w-[18rem] lg:mx-0 lg:max-w-none">
            <ListCover list={list} locale={locale} variant="summary" />
          </div>
        ) : null}
      </div>
    </section>
  )
}

export function ListRenameForm({
  spanish,
  name,
  nameError,
  busy,
  onNameChange,
  onSubmit,
  onCancel,
}: {
  spanish: boolean
  name: string
  nameError: string
  busy: boolean
  onNameChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}) {
  const copy = listDetailCopy(spanish)
  return (
    <form
      id="rename-list-panel"
      onSubmit={onSubmit}
      noValidate
      className="jovy-card p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <TextField
            label={copy.newName}
            name="list-name"
            value={name}
            required
            maxLength={80}
            autoFocus
            error={nameError}
            onChange={(event) => onNameChange(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy} className="min-h-11 flex-1 sm:flex-none">
            {busy ? copy.saving : copy.save}
          </Button>
          <Button
            variant="ghost"
            className="min-h-11"
            onClick={onCancel}
            disabled={busy}
          >
            {copy.cancel}
          </Button>
        </div>
      </div>
    </form>
  )
}

export function ListDeletePanel({
  spanish,
  title,
  busy,
  cancelDeleteRef,
  onConfirm,
  onCancel,
}: {
  spanish: boolean
  title: string
  busy: boolean
  cancelDeleteRef: Ref<HTMLButtonElement>
  onConfirm: () => void
  onCancel: () => void
}) {
  const copy = listDetailCopy(spanish)
  return (
    <div
      id="delete-list-panel"
      role="alertdialog"
      aria-labelledby="delete-list-heading"
      aria-describedby="delete-list-description"
      className="jovy-card jovy-card--danger p-4 sm:p-5"
    >
      <h3 id="delete-list-heading" className="text-base font-semibold text-jovy-danger">
        {listDeleteHeading(title, spanish)}
      </h3>
      <p id="delete-list-description" className="mt-1 text-sm leading-6 text-jovy-ink-soft">
        {copy.deleteBody}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`${buttonClass("danger", "sm")} min-h-11 bg-white`}
        >
          {busy ? copy.deleting : copy.confirmDelete}
        </button>
        <button
          ref={cancelDeleteRef}
          type="button"
          onClick={onCancel}
          disabled={busy}
          className={`${buttonClass("secondary", "sm")} min-h-11`}
        >
          {copy.cancel}
        </button>
      </div>
    </div>
  )
}

export function ListEmpty({
  spanish,
  isFavorites,
  locale,
}: {
  spanish: boolean
  isFavorites: boolean
  locale: Locale
}) {
  const copy = listDetailCopy(spanish)
  const description = isFavorites ? copy.emptyFavorites : copy.emptyCustom
  return (
    <EmptyState
      icon={isFavorites ? <HeartIcon className="h-6 w-6" /> : <ListIcon className="h-6 w-6" />}
      title={copy.emptyTitle}
      description={description}
      action={<Link href={`/${locale}/catalogo`} className={buttonClass("primary", "sm")}>{copy.explore}</Link>}
    />
  )
}

function ListProductCard({
  item,
  locale,
  spanish,
  pending,
  onAddToCart,
  onRemoveItem,
}: {
  item: ListItem
  locale: Locale
  spanish: boolean
  pending: boolean
  onAddToCart: (variantId: string, itemId: string) => void
  onRemoveItem: (itemId: string, itemTitle?: string) => void
}) {
  const copy = listDetailCopy(spanish)
  const { id, variant } = item
  const { onSale, priceLabel, originalPriceLabel } = listItemPresentation(item, locale, spanish)
  const available = variant?.available === true
  return (
    <li className={`account-list-product group flex flex-col overflow-hidden ${pending ? "opacity-70" : ""}`}>
      <div className="account-list-product__media">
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
          <span className="account-flag">
            {copy.sale}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {variant ? (
          <>
            <div className="min-w-0">
              <Link
                href={`/${locale}/productos/${encodeURIComponent(variant.product.handle)}`}
                className="account-product-title underline-offset-4 hover:underline"
              >
                {variant.product.title}
              </Link>
              {variant.title ? <p className="mt-0.5 text-xs text-jovy-ink-soft">{variant.title}</p> : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="account-price text-base font-semibold">
                {priceLabel}
                {originalPriceLabel ? (
                  <span className="ml-2 text-xs font-normal text-jovy-ink-soft line-through">
                    {originalPriceLabel}
                  </span>
                ) : null}
              </p>
              <StatusBadge tone={available ? "success" : "danger"}>
                {available ? copy.available : copy.unavailable}
              </StatusBadge>
            </div>
            <div className="mt-auto flex flex-wrap gap-2 border-t border-jovy-ink-line pt-3">
              <Button
                size="sm"
                className="min-h-11 flex-1"
                disabled={!available || pending}
                onClick={() => void onAddToCart(variant.id, id)}
              >
                {pending
                  ? copy.adding
                  : (
                    <>
                      {copy.addToCart}
                      <span className="sr-only"> — {variant.product.title}</span>
                    </>
                  )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11"
                disabled={pending}
                onClick={() => void onRemoveItem(id, variant.product.title)}
              >
                <TrashIcon className="h-4 w-4" />
                {copy.remove}
              </Button>
            </div>
          </>
        ) : (
          <div className="grid flex-1 content-between gap-3">
            <p className="text-sm leading-6 text-jovy-ink-soft">
              {copy.variantUnavailable}
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="min-h-11 justify-self-start"
              disabled={pending}
              onClick={() => void onRemoveItem(id)}
            >
              {copy.removeFromList}
            </Button>
          </div>
        )}
      </div>
    </li>
  )
}

export function ListProductGrid({
  items,
  locale,
  spanish,
  pendingItem,
  onAddToCart,
  onRemoveItem,
}: {
  items: ListItem[]
  locale: Locale
  spanish: boolean
  pendingItem: string | null
  onAddToCart: (variantId: string, itemId: string) => void
  onRemoveItem: (itemId: string, itemTitle?: string) => void
}) {
  return (
    <ul className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <ListProductCard
          key={item.id}
          item={item}
          locale={locale}
          spanish={spanish}
          pending={pendingItem === item.id}
          onAddToCart={onAddToCart}
          onRemoveItem={onRemoveItem}
        />
      ))}
    </ul>
  )
}
