"use client"

import Link from "next/link"
import { useEffect } from "react"

import { Alert, Card, EmptyState, Skeleton, buttonClass } from "@/components/ui/primitives"
import { isAvailabilityBlocking } from "@/lib/commerce/cart-availability"
import type { Dictionary, Locale } from "@/lib/i18n"

import { useCommerce } from "./cart-provider"
import { CartChangesNotice } from "./cart-changes-notice"
import { CartLineItem } from "./cart-line-item"
import { CartTotals } from "./cart-totals"
import { useToast } from "./toast-provider"

export function CartPage({ locale, dictionary }: { locale: Locale; dictionary: Dictionary }) {
  const copy = dictionary.commerce
  const { cart, loading, syncing, syncingItemIds, lineErrors, clearLineError, error, cartChanges, dismissCartChanges, refresh, updateItem, stepItem, removeItem } =
    useCommerce()
  const { notify } = useToast()
  const spanish = locale === "es"

  useEffect(() => {
    void refresh()
  }, [refresh])

  if (loading && !cart) {
    return (
      <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        <header className="mb-6 grid gap-2">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="mt-1 h-10 w-48" />
          <Skeleton className="h-4 w-full max-w-xl" />
        </header>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-[430px] w-full" />
        </div>
      </div>
    )
  }

  if (!cart || !cart.items.length) {
    return (
      <div className="mx-auto min-h-[60vh] max-w-6xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl py-10">
          <EmptyState
            title={copy.emptyCart}
            description={copy.emptyCartLead}
            titleAs="h1"
            action={<Link href={`/${locale}/catalogo`} className={buttonClass("primary", "md")}>{copy.continueShopping}</Link>}
          />
        </div>
      </div>
    )
  }

  const remove = (itemId: string) => {
    void removeItem(itemId)
      .then(() =>
        notify({
          title: copy.removedFromCart,
          description: copy.removedFromCartLead,
          tone: "info",
        }),
      )
      .catch((reason) =>
        notify({
          title: copy.cartError,
          description: reason instanceof Error ? reason.message : copy.cartErrorLead,
          tone: "error",
        }),
      )
  }

  const hasBlockingAvailability = cart.items.some((item) => isAvailabilityBlocking(item.availability))
  const checkoutDisabled = syncing || hasBlockingAvailability

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
      <header className="mb-6 grid gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-jovy-berry">
          {dictionary.catalog.catalogBreadcrumb} · JovyCandy
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-jovy-ink sm:text-4xl">{copy.cart}</h1>
        <p className="max-w-2xl text-sm leading-6 text-jovy-ink-soft">{copy.cartLead}</p>
      </header>
      {error ? <Alert tone="error" className="mb-4">{error}</Alert> : null}
      {cartChanges ? <CartChangesNotice locale={locale} changes={cartChanges} onDismiss={dismissCartChanges} /> : null}
      {hasBlockingAvailability ? <Alert tone="warning" className="mb-4">{copy.availabilityCheckoutBlocked}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <section aria-label={copy.cart} className="min-w-0">
          <div className="overflow-hidden rounded-jovy border border-jovy-ink-line bg-white shadow-jovy-card">
            <ul className="divide-y divide-jovy-ink-line px-4 sm:px-5">
              {cart.items.map((item) => (
                <li key={item.id}>
                  <CartLineItem
                    item={item}
                    currencyCode={cart.currencyCode}
                    locale={locale}
                    copy={copy}
                    disabled={false}
                    pending={syncingItemIds.includes(item.id)}
                    onStep={(itemId, delta) => { void stepItem(itemId, delta).catch(() => undefined) }}
                    onRemove={remove}
                    onAdjust={(itemId, quantity) => { void updateItem(itemId, quantity).catch(() => undefined) }}
                  />
                  {lineErrors[item.id] ? (
                    <div className="pb-3 pr-0 sm:pl-24">
                      <p role="alert" className="text-xs font-medium text-jovy-danger">{lineErrors[item.id]}</p>
                      <button type="button" onClick={() => clearLineError(item.id)} className="mt-1 min-h-8 text-xs text-jovy-ink-soft underline">
                        {spanish ? "Descartar" : "Dismiss"}
                      </button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          <Link href={`/${locale}/catalogo`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-jovy-ink underline underline-offset-4">
            <span aria-hidden="true">←</span> {copy.continueShopping}
          </Link>
        </section>

        <aside className="min-w-0">
          <Card className="sticky top-28">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight text-jovy-ink">{copy.orderSummary}</h2>
              <span className="text-xs text-jovy-ink-soft">
                {cart.itemCount} {cart.itemCount === 1 ? copy.item : copy.items}
              </span>
            </div>
            <CartTotals cart={cart} dictionary={dictionary} locale={locale} syncing={syncing} />
            <Link
              href={`/${locale}/checkout`}
              aria-disabled={checkoutDisabled}
              tabIndex={checkoutDisabled ? -1 : undefined}
              onClick={(event) => { if (checkoutDisabled) event.preventDefault() }}
              className={`${buttonClass("primary", "lg")} mt-5 w-full ${checkoutDisabled ? "pointer-events-none opacity-50" : ""}`}
            >
              {syncing ? copy.updatingCart : copy.checkout}
            </Link>
            <p className="mt-3 text-xs leading-5 text-jovy-ink-soft">{copy.secureCheckoutNote}</p>
            <Link href={`/${locale}/catalogo`} className={`${buttonClass("secondary", "md")} mt-3 w-full`}>
              {copy.continueShopping}
            </Link>
            <p className="mt-4 text-xs leading-5 text-jovy-ink-soft">
              {spanish
                ? "El envío y los impuestos se confirman antes de pagar."
                : "Shipping and taxes are confirmed before payment."}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  )
}
