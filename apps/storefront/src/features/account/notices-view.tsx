"use client"

import { useEffect, useState } from "react"

import { Alert, Button, LoadingBlock } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { RestockSubscription } from "@/lib/medusa/customer"

import { jsonRequest } from "@/features/commerce/account-request"
import { useToast } from "@/features/commerce/toast-provider"

import { useAccount } from "./account-context"
import { deriveNoticesView, type Feed, type NoticeFilter } from "./notices-view-model"
import {
  MarketingPreferencesCard,
  NoticeFilters,
  NoticeList,
  RestockAlertsCard,
} from "./notices-view-parts"

export function AccountNoticesView({ locale }: { locale: Locale }) {
  const spanish = locale === "es"
  const { customer } = useAccount()
  const { notify } = useToast()
  const [feed, setFeed] = useState<Feed | null>(null)
  const [filter, setFilter] = useState<NoticeFilter>("all")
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

  const { unread, marketingValue, marketingDirty, visible } =
    deriveNoticesView(feed, filter, marketingDraft)

  return (
    <div className="grid gap-5">
      <div className="account-page-head flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="account-heading">{spanish ? "Notificaciones" : "Notifications"}</h2>
          <p className="account-lead">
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
          <NoticeFilters
            spanish={spanish}
            filter={filter}
            total={feed.notices.length}
            unread={unread}
            onChangeFilter={setFilter}
          />
          <NoticeList
            notices={visible}
            filter={filter}
            locale={locale}
            spanish={spanish}
            busy={busy}
            onMarkRead={(id) => void markRead(id)}
          />
          <RestockAlertsCard
            locale={locale}
            spanish={spanish}
            subscriptions={restock}
            busy={busy}
            onCancel={(id) => void cancelRestock(id)}
          />
          <MarketingPreferencesCard
            spanish={spanish}
            marketingValue={marketingValue}
            marketingDirty={marketingDirty}
            marketingNotice={marketingNotice}
            busy={busy}
            onChange={(checked) => {
              setMarketingDraft(checked)
              setMarketingNotice("")
            }}
            onSave={() => void saveMarketing()}
          />
        </>
      ) : null}
    </div>
  )
}
