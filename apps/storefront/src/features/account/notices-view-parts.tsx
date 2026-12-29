"use client"

import Link from "next/link"

import { BellIcon, PackageIcon } from "@/components/icons-animated"
import { Button, Card, EmptyState, StatusBadge, ToggleSwitch } from "@/components/ui/primitives"
import { orderDate } from "@/lib/commerce/order-status"
import type { Locale } from "@/lib/i18n"
import type { CustomerNotice, RestockSubscription } from "@/lib/medusa/customer"

import { AccountSectionHeading } from "./account-visuals"
import { noticePresentation, type NoticeFilter } from "./notices-view-model"

export function NoticeFilters({
  spanish,
  filter,
  total,
  unread,
  onChangeFilter,
}: {
  spanish: boolean
  filter: NoticeFilter
  total: number
  unread: number
  onChangeFilter: (filter: NoticeFilter) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant={filter === "all" ? "primary" : "secondary"} size="sm" onClick={() => onChangeFilter("all")}>
        {spanish ? "Todos" : "All"} ({total})
      </Button>
      <Button variant={filter === "unread" ? "primary" : "secondary"} size="sm" onClick={() => onChangeFilter("unread")}>
        {spanish ? "Sin leer" : "Unread"} ({unread})
      </Button>
    </div>
  )
}

function NoticeItem({
  notice,
  locale,
  spanish,
  busy,
  onMarkRead,
}: {
  notice: CustomerNotice
  locale: Locale
  spanish: boolean
  busy: boolean
  onMarkRead: (id: string) => void
}) {
  const presentation = noticePresentation(notice, spanish)
  return (
    <li>
      <Card className={`p-4 ${notice.read_at ? "" : "jovy-card--highlight"}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span aria-hidden="true" className={`mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full ${presentation.iconClass}`}>
              {presentation.icon}
            </span>
            <div>
              <p className="text-sm font-semibold text-jovy-ink">
                {presentation.title}
              </p>
              {presentation.isRestock && notice.product_title ? (
                <p className="text-sm text-jovy-ink">
                  {notice.product_title}{notice.variant_title ? ` · ${notice.variant_title}` : ""}
                </p>
              ) : null}
              <p className="mt-0.5 text-xs text-jovy-ink-soft">
                {orderDate(notice.created_at, locale) ?? ""}
              </p>
            </div>
          </div>
          <StatusBadge tone={presentation.readTone}>
            {presentation.readLabel}
          </StatusBadge>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-jovy-ink-line pt-3">
          {presentation.isRestock && notice.product_handle ? (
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
            <button type="button" disabled={busy} onClick={() => onMarkRead(notice.id)} className="text-sm font-medium text-jovy-ink-soft underline underline-offset-4 disabled:opacity-50">
              {spanish ? "Marcar como leída" : "Mark as read"}
            </button>
          ) : null}
        </div>
      </Card>
    </li>
  )
}

export function NoticeList({
  notices,
  filter,
  locale,
  spanish,
  busy,
  onMarkRead,
}: {
  notices: CustomerNotice[]
  filter: NoticeFilter
  locale: Locale
  spanish: boolean
  busy: boolean
  onMarkRead: (id: string) => void
}) {
  if (!notices.length) {
    return (
      <EmptyState
        icon={<BellIcon className="h-6 w-6" />}
        title={filter === "unread"
          ? (spanish ? "No tienes avisos sin leer" : "No unread notices")
          : (spanish ? "Todavía no hay avisos" : "No notices yet")}
        description={spanish
          ? "Cuando confirmes o canceles un pedido, el aviso aparecerá aquí."
          : "When you confirm or cancel an order, the notice will appear here."}
      />
    )
  }
  return (
    <ul className="grid gap-3">
      {notices.map((notice) => (
        <NoticeItem
          key={notice.id}
          notice={notice}
          locale={locale}
          spanish={spanish}
          busy={busy}
          onMarkRead={onMarkRead}
        />
      ))}
    </ul>
  )
}

export function RestockAlertsCard({
  locale,
  spanish,
  subscriptions,
  busy,
  onCancel,
}: {
  locale: Locale
  spanish: boolean
  subscriptions: RestockSubscription[]
  busy: boolean
  onCancel: (id: string) => void
}) {
  return (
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
      {subscriptions.length ? (
        <ul className="mt-3 grid gap-2">
          {subscriptions.map((subscription) => (
            <li key={subscription.id} className="account-restock-row">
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
                onClick={() => onCancel(subscription.id)}
                className="account-danger-link disabled:opacity-50"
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
  )
}

export function MarketingPreferencesCard({
  spanish,
  marketingValue,
  marketingDirty,
  marketingNotice,
  busy,
  onChange,
  onSave,
}: {
  spanish: boolean
  marketingValue: boolean
  marketingDirty: boolean
  marketingNotice: string
  busy: boolean
  onChange: (checked: boolean) => void
  onSave: () => void
}) {
  return (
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
        onChange={onChange}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" className="min-h-11 w-full sm:w-auto" disabled={!marketingDirty || busy} onClick={onSave}>
          {busy ? (spanish ? "Guardando…" : "Saving…") : (spanish ? "Guardar preferencia" : "Save preference")}
        </Button>
        {marketingNotice ? <p role="status" className="text-sm font-medium text-jovy-teal-deep">{marketingNotice}</p> : null}
        {marketingDirty && !busy ? <p role="status" className="text-xs text-jovy-ink-soft">{spanish ? "Tienes un cambio sin guardar." : "You have an unsaved change."}</p> : null}
      </div>
    </Card>
  )
}
