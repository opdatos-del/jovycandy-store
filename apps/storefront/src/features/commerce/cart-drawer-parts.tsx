"use client"

import Link from "next/link"

import { Alert, EmptyState, buttonClass } from "@/components/ui/primitives"
import type { CartCommercialChanges } from "@/lib/commerce/cart-snapshot"
import type { Dictionary, Locale } from "@/lib/i18n"
import type { StoreCart } from "@/lib/medusa/store"

import { CartChangesNotice } from "./cart-changes-notice"
import { CartLineItem } from "./cart-line-item"
import type { CommerceCopy } from "./cart-line-item-model"
import { cartDrawerTitle } from "./cart-drawer-model"
import { CartTotals } from "./cart-totals"

export function CartDrawerHeader({
  cart,
  copy,
  onClose,
}: {
  cart: StoreCart | null
  copy: CommerceCopy
  onClose: () => void
}) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-jovy-ink-line px-5 py-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-jovy-berry">{copy.cart}</p>
        <h2 id="cart-drawer-title" className="mt-1 text-2xl font-semibold tracking-tight text-jovy-ink">
          {cartDrawerTitle(cart, copy)}
        </h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={copy.closeCart}
        className="grid h-11 w-11 place-items-center rounded-full border border-jovy-ink-line bg-white text-jovy-ink transition hover:bg-jovy-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </header>
  )
}

export function CartDrawerBody({
  cart,
  loading,
  locale,
  copy,
  spanish,
  syncingItemIds,
  lineErrors,
  error,
  cartChanges,
  hasBlockingAvailability,
  stepItem,
  updateItem,
  remove,
  clearLineError,
  dismissCartChanges,
  close,
}: {
  cart: StoreCart | null
  loading: boolean
  locale: Locale
  copy: CommerceCopy
  spanish: boolean
  syncingItemIds: string[]
  lineErrors: Record<string, string>
  error: string | null
  cartChanges: CartCommercialChanges | null
  hasBlockingAvailability: boolean
  stepItem: (itemId: string, delta: number) => Promise<unknown>
  updateItem: (itemId: string, quantity: number) => Promise<unknown>
  remove: (itemId: string) => void
  clearLineError: (itemId: string) => void
  dismissCartChanges: () => void
  close: () => void
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5">
      {loading ? (
        <p role="status" className="py-10 text-center text-sm text-jovy-ink-soft">{copy.loading}</p>
      ) : !cart || !cart.items.length ? (
        <div className="py-10">
          <EmptyState
            title={copy.emptyCart}
            description={copy.emptyCartLead}
            action={<Link href={`/${locale}/catalogo`} onClick={close} className={buttonClass("primary", "md")}>{copy.continueShopping}</Link>}
          />
        </div>
      ) : (
        <ul className="divide-y divide-jovy-ink-line">
          {cart.items.map((item) => (
            <li key={item.id}>
              <CartLineItem
                item={item}
                currencyCode={cart.currencyCode}
                locale={locale}
                copy={copy}
                compact
                disabled={false}
                pending={syncingItemIds.includes(item.id)}
                onStep={(itemId, delta) => { void stepItem(itemId, delta).catch(() => undefined) }}
                onRemove={remove}
                onAdjust={(itemId, quantity) => { void updateItem(itemId, quantity).catch(() => undefined) }}
                onNavigate={close}
              />
              {lineErrors[item.id] ? (
                <div className="pb-3 pl-20">
                  <p role="alert" className="text-xs font-medium text-jovy-danger">{lineErrors[item.id]}</p>
                  <button type="button" onClick={() => clearLineError(item.id)} className="mt-1 min-h-8 text-xs text-jovy-ink-soft underline">
                    {spanish ? "Descartar" : "Dismiss"}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {error ? <Alert tone="error" className="mb-4">{error}</Alert> : null}
      {cartChanges ? <CartChangesNotice locale={locale} changes={cartChanges} onDismiss={dismissCartChanges} /> : null}
      {hasBlockingAvailability ? <Alert tone="warning" className="mb-4">{copy.availabilityCheckoutBlocked}</Alert> : null}
    </div>
  )
}

export function CartDrawerFooter({
  cart,
  locale,
  dictionary,
  copy,
  syncing,
  checkoutDisabled,
  close,
}: {
  cart: StoreCart | null
  locale: Locale
  dictionary: Dictionary
  copy: CommerceCopy
  syncing: boolean
  checkoutDisabled: boolean
  close: () => void
}) {
  if (!cart?.items.length) return null
  return (
    <footer className="border-t border-jovy-ink-line bg-jovy-sand px-5 py-4">
      <CartTotals cart={cart} dictionary={dictionary} locale={locale} disabled={syncing} syncing={syncing} />
      <div className="mt-4 grid gap-2">
        <Link
          href={`/${locale}/checkout`}
          onClick={(event) => { if (checkoutDisabled) event.preventDefault(); else close() }}
          aria-disabled={checkoutDisabled}
          tabIndex={checkoutDisabled ? -1 : undefined}
          className={`${buttonClass("primary", "md")} ${checkoutDisabled ? "pointer-events-none opacity-50" : ""}`}
        >
          {syncing ? copy.updatingCart : copy.checkout}
        </Link>
        <Link href={`/${locale}/carrito`} onClick={close} className={buttonClass("secondary", "md")}>
          {copy.viewCart}
        </Link>
      </div>
      <p className="mt-3 text-xs leading-5 text-jovy-ink-soft">{copy.secureCheckoutNote}</p>
    </footer>
  )
}
