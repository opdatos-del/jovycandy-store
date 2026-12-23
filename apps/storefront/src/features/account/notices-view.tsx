"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { BellIcon, PackageIcon } from "@/components/icons-animated"
import { Alert, Button, Card, EmptyState, LoadingBlock, StatusBadge, ToggleSwitch } from "@/components/ui/primitives"
import { orderDate } from "@/lib/commerce/order-status"
import type { Locale } from "@/lib/i18n"
import type { CustomerNotice, RestockSubscription } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"
import { AccountSectionHeading } from "./account-visuals"

type Feed = { notices: CustomerNotice[]; marketingEmail: boolean }

export function AccountNoticesView({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const { customer } = useAccount()
  const { notify } = useToast()
  const [feed, setFeed] = useState<Feed | null>(null)
  const [filter, setFilter] = useState<"all" | "unread">("all")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [restock, setRestock] = useState<RestockSubscription[]>([])
  const [marketingDraft, setMarketingDraft] = useState<boolean | null>(null)
  const [marketingNotice, setMarketingNotice] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    void jsonRequest<Feed>("/api/account/notices", { signal: controller.signal })
      .then((value) => { if (!controller.signal.aborted) setFeed(value) })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : (spanish ? "No se pudieron cargar los avisos." : "We couldn't load the notices."))
      })
    void jsonRequest<{ subscriptions: RestockSubscription[] }>("/api/account/restock-subscriptions", { signal: controller.signal })
      .then((value) => { if (!controller.signal.aborted) setRestock(value.subscriptions ?? []) })
      .catch(() => undefined)
    return () => controller.abort()
  }, [spanish, customer.id])

  async function cancelRestock(id: string) {
    setBusy(true)
    try {
      await jsonRequest("/api/account/restock-subscriptions", {
        method: "POST",
        body: JSON.stringify({ action: "cancel", id }),
      })
      setRestock((current) => current.filter((item) => item.id !== id))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo cancelar el aviso." : "The alert could not be canceled."))
    } finally {
      setBusy(false)
    }
  }

  async function markRead(id: string) {
    setBusy(true)
    try {
      await jsonRequest("/api/account/notices", { method: "POST", body: JSON.stringify({ id }) })
      setFeed(await jsonRequest<Feed>("/api/account/notices"))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo marcar como leído." : "Could not mark as read."))
    } finally {
      setBusy(false)
    }
  }

  async function markAllRead() {
    const unread = feed?.notices.filter((notice) => !notice.read_at) ?? []
    if (!unread.length) return
    setBusy(true)
    try {
      for (const notice of unread) {
        await jsonRequest("/api/account/notices", { method: "POST", body: JSON.stringify({ id: notice.id }) })
      }
      setFeed(await jsonRequest<Feed>("/api/account/notices"))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudieron marcar los avisos." : "The notices could not be marked."))
    } finally {
      setBusy(false)
    }
  }

  async function saveMarketing() {
    if (!feed || busy) return
    const enabled = marketingDraft ?? feed.marketingEmail
    setBusy(true)
    setError("")
    setMarketingNotice("")
    try {
      const result = await jsonRequest<{ marketingEmail: boolean }>("/api/account/notices", {
        method: "POST",
        body: JSON.stringify({ action: "set_marketing_email", enabled }),
      })
      setFeed((current) => current ? { ...current, marketingEmail: result.marketingEmail } : current)
      setMarketingDraft(null)
      setMarketingNotice(spanish ? "Preferencia guardada." : "Preference saved.")
      notify({ title: spanish ? "Preferencias guardadas" : "Preferences saved" })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (spanish ? "No se pudo guardar la preferencia." : "The preference could not be saved."))
    } finally {
      setBusy(false)
    }
  }

  const unread = feed?.notices.filter((notice) => !notice.read_at).length ?? 0
  const marketingValue = marketingDraft ?? feed?.marketingEmail ?? false
  const marketingDirty = Boolean(feed && marketingDraft !== null && marketingDraft !== feed.marketingEmail)
  const visible = feed?.notices.filter((notice) => filter === "all" || !notice.read_at) ?? []

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-jovy-ink">{spanish ? "Notificaciones" : "Notifications"}</h2>
          <p className="mt-1 text-sm leading-6 text-jovy-ink-soft">
            {spanish ? "Novedades reales de tus pedidos. Nada de avisos simulados." : "Real updates about your orders. No simulated notices."}
          </p>
        </div>
        {unread ? (
          <Button variant="secondary" size="sm" onClick={() => void markAllRead()} disabled={busy}>
            {spanish ? "Marcar todo como leído" : "Mark all as read"}
          </Button>
        ) : null}
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {!feed && !error ? <LoadingBlock label={spanish ? "Cargando avisos…" : "Loading notices…"} /> : null}

      {feed ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant={filter === "all" ? "primary" : "secondary"} size="sm" onClick={() => setFilter("all")}>
              {spanish ? "Todos" : "All"} ({feed.notices.length})
            </Button>
            <Button variant={filter === "unread" ? "primary" : "secondary"} size="sm" onClick={() => setFilter("unread")}>
              {spanish ? "Sin leer" : "Unread"} ({unread})
            </Button>
          </div>

          {!visible.length ? (
            <EmptyState
              icon={<BellIcon className="h-6 w-6" />}
              title={filter === "unread"
                ? (spanish ? "No tienes avisos sin leer" : "No unread notices")
                : (spanish ? "Todavía no hay avisos" : "No notices yet")}
              description={spanish
                ? "Cuando confirmes o canceles un pedido, el aviso aparecerá aquí."
                : "When you confirm or cancel an order, the notice will appear here."}
            />
          ) : (
            <ul className="grid gap-3">
              {visible.map((notice) => {
                const restock = notice.kind === "restock_available"
                const placed = notice.kind === "order_placed"
                return (
                  <li key={notice.id}>
                    <Card className={`p-4 ${notice.read_at ? "" : "jovy-card--highlight"}`}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span aria-hidden="true" className={`mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full ${restock ? "bg-jovy-teal-soft text-jovy-teal-deep" : placed ? "bg-jovy-teal-soft text-jovy-teal-deep" : "bg-jovy-danger-soft text-jovy-danger"}`}>
                            {restock ? "↺" : placed ? "✓" : "×"}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-jovy-ink">
                              {restock
                                ? (spanish ? "Volvió a estar disponible" : "Back in stock")
                                : placed
                                  ? (spanish ? "Pedido confirmado" : "Order confirmed")
                                  : (spanish ? "Pedido cancelado" : "Order canceled")}
                            </p>
                            {restock && notice.product_title ? (
                              <p className="text-sm text-jovy-ink">
                                {notice.product_title}{notice.variant_title ? ` · ${notice.variant_title}` : ""}
                              </p>
                            ) : null}
                            <p className="mt-0.5 text-xs text-jovy-ink-soft">
                              {orderDate(notice.created_at, locale) ?? ""}
                            </p>
                          </div>
                        </div>
                        <StatusBadge tone={notice.read_at ? "neutral" : "info"}>
                          {notice.read_at ? (spanish ? "Leída" : "Read") : (spanish ? "Sin leer" : "Unread")}
                        </StatusBadge>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-jovy-ink-line pt-3">
                        {restock && notice.product_handle ? (
                          <Link href={`/${locale}/productos/${encodeURIComponent(notice.product_handle)}`} className="text-sm font-semibold text-jovy-ink underline underline-offset-4">
                            {spanish ? "Ver producto" : "View product"}
                          </Link>
                        ) : null}
                        {notice.order_id ? (
                          <Link href={`/${locale}/cuenta/pedidos/${encodeURIComponent(notice.order_id)}`} className="text-sm font-semibold text-jovy-ink underline underline-offset-4">
                            {spanish ? "Ver pedido" : "View order"}
                          </Link>
                        ) : null}
                        {!notice.read_at ? (
                          <button type="button" disabled={busy} onClick={() => void markRead(notice.id)} className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4 disabled:opacity-50">
                            {spanish ? "Marcar como leída" : "Mark as read"}
                          </button>
                        ) : null}
                      </div>
                    </Card>
                  </li>
                )
              })}
            </ul>
          )}

          <Card>
            <AccountSectionHeading
              icon={<PackageIcon className="h-5 w-5" />}
              title={spanish ? "Avisos de reposición" : "Restock alerts"}
            />
            <p className="mt-2 text-sm leading-6 text-jovy-ink-soft">
              {spanish
                ? "Te avisamos aquí, dentro de tu cuenta, cuando una presentación agotada vuelva a estar disponible. No reservamos stock."
                : "We notify you here, inside your account, when an out-of-stock option is available again. We do not reserve stock."}
            </p>
            {restock.length ? (
              <ul className="mt-3 grid gap-2">
                {restock.map((subscription) => (
                  <li key={subscription.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-jovy-ink-line bg-jovy-sand/50 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-jovy-ink">
                        {subscription.product_title ?? (spanish ? "Presentación agotada" : "Out-of-stock option")}
                        {subscription.variant_title ? ` · ${subscription.variant_title}` : ""}
                      </p>
                      {subscription.product_handle ? (
                        <Link href={`/${locale}/productos/${encodeURIComponent(subscription.product_handle)}`} className="mt-0.5 inline-flex min-h-8 items-center text-xs font-medium text-jovy-ink-soft underline underline-offset-4">
                          {spanish ? "Ver producto" : "View product"}
                        </Link>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void cancelRestock(subscription.id)}
                      className="min-h-9 text-xs font-semibold text-jovy-danger underline underline-offset-4 disabled:opacity-50"
                    >
                      {spanish ? "Cancelar aviso" : "Cancel alert"}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-jovy-ink-soft">
                {spanish ? "No tienes avisos de reposición activos." : "You have no active restock alerts."}
              </p>
            )}
          </Card>

          <Card className="grid content-start gap-4">
            <AccountSectionHeading
              icon={<BellIcon className="h-5 w-5" />}
              title={spanish ? "Preferencias de comunicación" : "Communication preferences"}
              description={spanish
                ? "Los avisos de pedidos siempre aparecen en tu cuenta. El correo promocional es opcional."
                : "Order notices always appear in your account. Promotional email is optional."}
            />
            <ToggleSwitch
              label={spanish ? "Quiero recibir promociones por correo cuando estén disponibles." : "Email me promotions when available."}
              description={spanish ? "Podrás desactivarlo cuando quieras." : "You can turn it off anytime."}
              checked={marketingValue}
              disabled={busy}
              onChange={(checked) => { setMarketingDraft(checked); setMarketingNotice("") }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" className="min-h-11" disabled={!marketingDirty || busy} onClick={() => void saveMarketing()}>
                {busy ? (spanish ? "Guardando…" : "Saving…") : (spanish ? "Guardar preferencia" : "Save preference")}
              </Button>
              {marketingNotice ? <p role="status" className="text-sm font-medium text-jovy-teal-deep">{marketingNotice}</p> : null}
              {marketingDirty && !busy ? <p role="status" className="text-xs text-jovy-ink-soft">{spanish ? "Tienes un cambio sin guardar." : "You have an unsaved change."}</p> : null}
            </div>
          </Card>
        </>
      ) : null}
    </div>
  )
}
