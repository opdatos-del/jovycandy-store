"use client"

import Link from "next/link"

import { StatusBadge } from "@/components/ui/primitives"
import { formatMoney } from "@/lib/commerce/format"
import { visibleVariantTitle } from "@/lib/commerce/variant-label"
import type { Locale } from "@/lib/i18n"
import type { StoreCartItem } from "@/lib/medusa/store"

import { CartAlternatives } from "./cart-alternatives"
import type { CommerceCopy } from "./cart-line-item-model"
import { RestockButton } from "./restock-button"

export function LineItemMedia({ item, compact }: { item: StoreCartItem; compact: boolean }) {
  return (
    <div className={`grid aspect-square place-items-center overflow-hidden rounded-xl border border-jovy-ink-line bg-jovy-sand ${compact ? "" : "sm:h-20 sm:w-20"}`}>
      {item.thumbnail ? (
        <img
          src={item.thumbnail}
          alt=""
          width={compact ? 64 : 80}
          height={compact ? 64 : 80}
          loading="lazy"
          className="h-full w-full object-contain p-1.5"
        />
      ) : (
        <span aria-hidden="true" className="h-6 w-6 rounded-full bg-jovy-teal/20" />
      )}
    </div>
  )
}

export function LineItemTitle({
  item,
  productHref,
  onNavigate,
}: {
  item: StoreCartItem
  productHref: string | null
  onNavigate?: () => void
}) {
  const variantTitle = visibleVariantTitle(item.variantTitle)
  return (
    <>
      {productHref ? (
        <Link
          href={productHref}
          onClick={onNavigate}
          className="block text-sm font-semibold leading-5 text-jovy-ink underline-offset-4 hover:underline sm:text-base"
        >
          {item.productTitle}
        </Link>
      ) : (
        <p className="text-sm font-semibold leading-5 text-jovy-ink sm:text-base">{item.productTitle}</p>
      )}
      {variantTitle ? (
        <p className="mt-0.5 text-xs text-jovy-ink-soft">{variantTitle}</p>
      ) : null}
    </>
  )
}

export function LineItemAvailability({
  item,
  locale,
  copy,
  limited,
  availableQuantity,
  stockMessage,
  onAdjust,
}: {
  item: StoreCartItem
  locale: Locale
  copy: CommerceCopy
  limited: boolean
  availableQuantity: number | null
  stockMessage: string | null
  onAdjust?: (itemId: string, quantity: number) => void
}) {
  const availability = item.availability
  if (item.provisional) {
    return (
      <div className="mt-1.5">
        <StatusBadge tone="info">{copy.updatingCart}</StatusBadge>
      </div>
    )
  }
  if (!limited && !stockMessage && availability.status !== "backorder_allowed") {
    return null
  }
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-2">
      {limited ? (
        <>
          <StatusBadge tone="warning">{availableQuantity === 1 ? copy.limitedStockOne : copy.limitedStock.replace("{{count}}", String(availableQuantity))}</StatusBadge>
          {onAdjust ? (
            <button
              type="button"
              onClick={() => onAdjust(item.id, availableQuantity ?? 1)}
              className="min-h-9 text-xs font-semibold text-jovy-ink underline underline-offset-4"
            >
              {copy.adjustToAvailable.replace("{{count}}", String(availableQuantity))}
            </button>
          ) : null}
        </>
      ) : availability.status === "out_of_stock" || availability.status === "unavailable" ? (
        <>
          <StatusBadge tone="danger">{stockMessage}</StatusBadge>
          {availability.status === "out_of_stock" ? (
            <CartAlternatives locale={locale} productHandle={item.productHandle} />
          ) : null}
        </>
      ) : availability.status === "not_checked" ? (
        <StatusBadge tone="neutral">{stockMessage}</StatusBadge>
      ) : (
        <StatusBadge tone="info">{copy.backorder}</StatusBadge>
      )}
    </div>
  )
}

export function LineItemPrice({
  item,
  currencyCode,
  locale,
  copy,
  pending,
}: {
  item: StoreCartItem
  currencyCode: string
  locale: Locale
  copy: CommerceCopy
  pending: boolean
}) {
  return (
    <div className="shrink-0 text-right">
      <p className="text-sm font-semibold text-jovy-ink sm:text-base">
        {formatMoney(item.total, currencyCode, locale)}
      </p>
      {pending ? <p className="mt-0.5 text-[0.68rem] text-jovy-ink-soft" role="status">{copy.updatingCart}</p> : null}
    </div>
  )
}

export function LineItemQuantity({
  item,
  currencyCode,
  locale,
  copy,
  locked,
  onStep,
}: {
  item: StoreCartItem
  currencyCode: string
  locale: Locale
  copy: CommerceCopy
  locked: boolean
  onStep: (itemId: string, delta: number) => void
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex items-center rounded-full border border-jovy-ink-line bg-white">
        <button
          type="button"
          aria-label={`${copy.decrease}: ${item.productTitle}`}
          disabled={locked || item.quantity <= 1}
          onClick={() => onStep(item.id, -1)}
          className="grid h-11 w-11 place-items-center rounded-l-full text-lg text-jovy-ink transition hover:bg-jovy-sand disabled:opacity-40"
        >
          −
        </button>
        <span aria-live="polite" aria-atomic="true" className="min-w-8 text-center text-sm font-semibold text-jovy-ink">
          {item.quantity}
        </span>
        <button
          type="button"
          aria-label={`${copy.increase}: ${item.productTitle}`}
          disabled={locked || item.quantity >= 99}
          onClick={() => onStep(item.id, 1)}
          className="grid h-11 w-11 place-items-center rounded-r-full text-lg text-jovy-ink transition hover:bg-jovy-sand disabled:opacity-40"
        >
          +
        </button>
      </div>
      <p className="text-xs text-jovy-ink-soft">
        {formatMoney(item.unitPrice, currencyCode, locale)} {locale === "es" ? "c/u" : "each"}
      </p>
    </div>
  )
}

export function LineItemFooter({
  item,
  currencyCode,
  locale,
  copy,
  pending,
  locked,
  onRemove,
}: {
  item: StoreCartItem
  currencyCode: string
  locale: Locale
  copy: CommerceCopy
  pending: boolean
  locked: boolean
  onRemove: (itemId: string) => void
}) {
  return (
    <>
      <div className="mt-2 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={locked}
          onClick={() => onRemove(item.id)}
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-jovy-danger underline underline-offset-4 disabled:opacity-40"
        >
          {pending ? <span className="jovy-spinner" aria-hidden="true" /> : null}
          {copy.remove}
        </button>
        {item.discountTotal ? (
          <span className="text-xs font-medium text-jovy-teal-deep">
            -{formatMoney(item.discountTotal, currencyCode, locale)}
          </span>
        ) : null}
      </div>
      {!item.provisional && item.availability.status === "out_of_stock" && item.variantId ? (
        <div className="mt-1">
          <RestockButton locale={locale} variantId={item.variantId} compact />
        </div>
      ) : null}
    </>
  )
}
