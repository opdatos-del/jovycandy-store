"use client"

import { useState } from "react"

import type { Dictionary } from "@/lib/i18n"

import { useCommerce } from "./cart-provider"
import { useToast } from "./toast-provider"

type CouponFormProps = {
  dictionary: Dictionary
  compact?: boolean
}

/**
 * Aplica y retira códigos de promoción. No calcula descuentos: Medusa decide
 * elegibilidad, monto y total; aquí solo se refleja el carrito devuelto.
 */
export function CouponForm({ dictionary, compact = false }: CouponFormProps) {
  const copy = dictionary.commerce
  const { cart, mutating, applyPromotion, removePromotion } = useCommerce()
  const { notify } = useToast()
  const [code, setCode] = useState("")

  const applied = cart?.promotions ?? []

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = code.trim()
    if (!normalized || mutating) return
    try {
      await applyPromotion(normalized)
      setCode("")
      notify({ title: copy.couponApplied, description: normalized.toUpperCase() })
    } catch (reason) {
      notify({
        title: copy.couponError,
        description: reason instanceof Error ? reason.message : copy.couponErrorLead,
        tone: "error",
      })
    }
  }

  const remove = async (value: string) => {
    if (mutating) return
    try {
      await removePromotion(value)
      notify({ title: copy.couponRemoved, description: value })
    } catch (reason) {
      notify({
        title: copy.couponError,
        description: reason instanceof Error ? reason.message : copy.couponErrorLead,
        tone: "error",
      })
    }
  }

  return (
    <div className={compact ? "grid min-w-0 gap-2" : "grid min-w-0 gap-3"}>
      <form onSubmit={submit} className="grid min-w-0 gap-2">
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold text-jovy-ink">
          <span className={compact ? "sr-only" : undefined}>{copy.coupon}</span>
          <span className="flex min-w-0 gap-2">
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder={copy.couponPlaceholder}
              autoComplete="off"
              maxLength={64}
              className="min-h-11 w-full min-w-0 flex-1 rounded-xl border border-jovy-ink-line bg-white px-3 text-base outline-none focus:border-jovy-teal-deep focus:ring-2 focus:ring-jovy-teal-deep/25"
            />
            <button
              type="submit"
              disabled={mutating || !code.trim()}
              className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-jovy-ink px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {copy.applyCoupon}
            </button>
          </span>
        </label>
      </form>

      {applied.length ? (
        <ul className="grid gap-1.5" aria-label={copy.coupon}>
          {applied.map((promotion) => (
            <li
              key={promotion.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-jovy-teal/40 bg-jovy-teal-soft px-3 py-2 text-xs text-jovy-teal-deep"
            >
              <span className="font-semibold tracking-wide">{promotion.code}</span>
              {promotion.isAutomatic ? (
                <span className="text-xs">{copy.discount}</span>
              ) : (
                <button
                  type="button"
                  disabled={mutating}
                  onClick={() => void remove(promotion.code)}
                  className="text-xs font-semibold underline underline-offset-2 disabled:opacity-50"
                >
                  {copy.removeCoupon}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
