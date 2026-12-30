"use client"

import { useEffect, useRef } from "react"

import { isAvailabilityBlocking } from "@/lib/commerce/cart-availability"
import type { Dictionary, Locale } from "@/lib/i18n"

import { useCommerce } from "./cart-provider"
import { cartErrorMessage } from "./cart-drawer-model"
import {
  CartDrawerBody,
  CartDrawerFooter,
  CartDrawerHeader,
} from "./cart-drawer-parts"
import { useToast } from "./toast-provider"

export function CartDrawer({ locale, dictionary }: { locale: Locale; dictionary: Dictionary }) {
  const { cart, open, setOpen, loading, syncing, syncingItemIds, lineErrors, clearLineError, error, cartChanges, dismissCartChanges, updateItem, stepItem, removeItem } =
    useCommerce()
  const { notify } = useToast()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const copy = dictionary.commerce
  const spanish = locale === "es"

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  const close = () => setOpen(false)
  const hasBlockingAvailability = Boolean(cart?.items.some((item) => isAvailabilityBlocking(item.availability)))
  const checkoutDisabled = syncing || hasBlockingAvailability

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
          description: cartErrorMessage(reason, copy.cartErrorLead),
          tone: "error",
        }),
      )
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cart-drawer-title"
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      className="cart-drawer m-0 ml-auto h-dvh max-h-none w-full max-w-md border-l border-jovy-ink-line bg-jovy-sand p-0 text-stone-900 shadow-2xl backdrop:bg-jovy-ink/55 backdrop:backdrop-blur-sm"
    >
      <div className="flex h-full flex-col">
        <CartDrawerHeader cart={cart} copy={copy} onClose={close} />

        <CartDrawerBody
          cart={cart}
          loading={loading}
          locale={locale}
          copy={copy}
          spanish={spanish}
          syncingItemIds={syncingItemIds}
          lineErrors={lineErrors}
          error={error}
          cartChanges={cartChanges}
          hasBlockingAvailability={hasBlockingAvailability}
          stepItem={stepItem}
          updateItem={updateItem}
          remove={remove}
          clearLineError={clearLineError}
          dismissCartChanges={dismissCartChanges}
          close={close}
        />

        <CartDrawerFooter
          cart={cart}
          locale={locale}
          dictionary={dictionary}
          copy={copy}
          syncing={syncing}
          checkoutDisabled={checkoutDisabled}
          close={close}
        />
      </div>
    </dialog>
  )
}
