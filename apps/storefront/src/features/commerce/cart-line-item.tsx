"use client"

import Link from "next/link"

import { formatMoney } from "@/lib/commerce/format"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { StoreCartItem } from "@/lib/medusa/store"

type Props = {
  item: StoreCartItem
  currencyCode: string
  locale: Locale
  copy: Dictionary["commerce"]
  disabled?: boolean
  pending?: boolean
  compact?: boolean
  onQuantity: (itemId: string, quantity: number) => void
  onRemove: (itemId: string) => void
  onNavigate?: () => void
}

/**
 * Línea de carrito compartida por la página y el drawer.
 * La cantidad y el total siempre provienen del carrito devuelto por Medusa.
 */
export function CartLineItem({
  item,
  currencyCode,
  locale,
  copy,
  disabled = false,
  pending = false,
  compact = false,
  onQuantity,
  onRemove,
  onNavigate,
}: Props) {
  const productHref = item.productHandle
    ? `/${locale}/productos/${encodeURIComponent(item.productHandle)}`
    : null

  return (
    <article
      className={`grid ${compact ? "grid-cols-[64px_minmax(0,1fr)] gap-3 py-4" : "grid-cols-[80px_minmax(0,1fr)] gap-4 py-5"}`}
      aria-busy={pending}
    >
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

      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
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
            {item.variantTitle ? (
              <p className="mt-0.5 text-xs text-jovy-ink-soft">{item.variantTitle}</p>
            ) : null}
          </div>
          <p className="shrink-0 text-sm font-semibold text-jovy-ink sm:text-base">
            {formatMoney(item.total, currencyCode, locale)}
          </p>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-full border border-jovy-ink-line bg-white">
            <button
              type="button"
              aria-label={`${copy.decrease}: ${item.productTitle}`}
              disabled={disabled || pending || item.quantity <= 1}
              onClick={() => onQuantity(item.id, item.quantity - 1)}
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
              disabled={disabled || pending || item.quantity >= 99}
              onClick={() => onQuantity(item.id, item.quantity + 1)}
              className="grid h-11 w-11 place-items-center rounded-r-full text-lg text-jovy-ink transition hover:bg-jovy-sand disabled:opacity-40"
            >
              +
            </button>
          </div>
          <p className="text-xs text-jovy-ink-soft">
            {formatMoney(item.unitPrice, currencyCode, locale)} {locale === "es" ? "c/u" : "each"}
          </p>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={disabled || pending}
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
      </div>
    </article>
  )
}
