import {
  ArrowUturnLeft,
  Check,
  Eye,
  InformationCircle,
  PencilSquare,
  Trash,
  XMark,
} from "@medusajs/icons"
import { Badge, Button } from "@medusajs/ui"
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react"
import {
  contactName,
  contactStatusLabel,
  formatDateParts,
  isContactDeleted,
  previewMessage,
  type Contact,
} from "./inbox"

export type BusyAction = "status" | "delete" | "restore" | null

export type ContactOperation = "read" | "update" | "delete" | "restore"

export type CanContact = (contact: Contact, operation: ContactOperation) => boolean

type RowActionProps = {
  label: string
  title: string
  onClick: (event: ReactMouseEvent<HTMLButtonElement>) => void
  busy?: boolean
  disabled?: boolean
  children: ReactNode
}

export function RowAction({
  label,
  title,
  onClick,
  busy,
  disabled,
  children,
}: RowActionProps) {
  return (
    <Button
      type="button"
      size="small"
      variant="transparent"
      aria-label={label}
      title={title}
      isLoading={busy}
      disabled={disabled}
      onClick={onClick}
      className="jovy-icon-button text-ui-fg-subtle hover:text-ui-fg-base focus-visible:ring-ui-border-interactive h-8 w-8 p-0 focus-visible:ring-2 focus-visible:outline-none"
    >
      {children}
    </Button>
  )
}

export function ContactEmptyRow({
  loading,
  error,
  emptyTitle,
  emptyDescription,
  onRetry,
}: {
  loading: boolean
  error: string | null
  emptyTitle: string
  emptyDescription: string
  onRetry: () => void
}) {
  return (
    <tr>
      <td colSpan={6} className="px-3 py-10 text-center">
        {loading ? (
          <p role="status" className="text-ui-fg-subtle">
            Cargando solicitudes…
          </p>
        ) : error ? (
          <div className="flex flex-col items-center gap-2">
            <p role="alert" className="text-ui-fg-error">
              {error}
            </p>
            <Button type="button" size="small" variant="secondary" onClick={onRetry}>
              Reintentar
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <p className="text-ui-fg-base font-medium">{emptyTitle}</p>
            <p className="text-ui-fg-subtle text-sm">{emptyDescription}</p>
          </div>
        )}
      </td>
    </tr>
  )
}

function contactRegion(contact: Contact) {
  return [contact.city, contact.country].filter(Boolean).join(", ") || "—"
}

function rowDateParts(value: string) {
  const parts = formatDateParts(value)
  return { date: parts?.date ?? "—", time: parts?.time ?? "" }
}

function rowClassName(deleted: boolean, handled: boolean, isNew: boolean) {
  return [
    "align-top",
    deleted ? "bg-ui-bg-subtle/60 [&>td]:line-through" : "",
    !deleted && handled ? "bg-ui-bg-subtle/40" : "",
    isNew ? "border-l-ui-tag-green-icon border-l-4" : "",
  ]
    .filter(Boolean)
    .join(" ")
}

function statusBadgeColor(deleted: boolean, handled: boolean) {
  if (deleted) return "red" as const
  return handled ? ("green" as const) : ("orange" as const)
}

type ContactRowActionsProps = {
  contact: Contact
  deleted: boolean
  canRead: boolean
  canUpdate: boolean
  canDelete: boolean
  canRestore: boolean
  busy: boolean
  busyAction: BusyAction
  onShowDetail: (contact: Contact, trigger: HTMLButtonElement) => void
  onEdit: (contact: Contact) => void
  onAudit: (contact: Contact) => void
  onMarkHandled: (contact: Contact) => void
  onMarkPending: (contact: Contact) => void
  onDelete: (contact: Contact) => void
  onRestore: (contact: Contact) => void
}

function DeletedRowActions({
  contact,
  canRead,
  canRestore,
  restoreBusy,
  busy,
  onShowDetail,
  onAudit,
  onRestore,
}: {
  contact: Contact
  canRead: boolean
  canRestore: boolean
  restoreBusy: boolean
  busy: boolean
  onShowDetail: ContactRowActionsProps["onShowDetail"]
  onAudit: ContactRowActionsProps["onAudit"]
  onRestore: ContactRowActionsProps["onRestore"]
}) {
  const name = contactName(contact)
  return (
    <>
      {canRead && (
        <RowAction
          label="Ver más"
          title={`Ver detalle de ${name}`}
          onClick={(event) => onShowDetail(contact, event.currentTarget)}
        >
          <Eye />
        </RowAction>
      )}
      {canRead && (
        <RowAction
          label="Auditoría"
          title={`Ver auditoría de ${name}`}
          onClick={() => onAudit(contact)}
        >
          <InformationCircle />
        </RowAction>
      )}
      {canRestore && (
        <RowAction
          label="Restaurar"
          title={`Restaurar ${name}`}
          onClick={() => onRestore(contact)}
          busy={restoreBusy}
          disabled={busy}
        >
          <ArrowUturnLeft />
        </RowAction>
      )}
    </>
  )
}

function ActiveRowActions({
  contact,
  handled,
  canRead,
  canUpdate,
  canDelete,
  busy,
  statusBusy,
  deleteBusy,
  onShowDetail,
  onEdit,
  onAudit,
  onMarkHandled,
  onMarkPending,
  onDelete,
}: {
  contact: Contact
  handled: boolean
  canRead: boolean
  canUpdate: boolean
  canDelete: boolean
  busy: boolean
  statusBusy: boolean
  deleteBusy: boolean
  onShowDetail: ContactRowActionsProps["onShowDetail"]
  onEdit: ContactRowActionsProps["onEdit"]
  onAudit: ContactRowActionsProps["onAudit"]
  onMarkHandled: ContactRowActionsProps["onMarkHandled"]
  onMarkPending: ContactRowActionsProps["onMarkPending"]
  onDelete: ContactRowActionsProps["onDelete"]
}) {
  const name = contactName(contact)
  return (
    <>
      {canUpdate && (
        <RowAction
          label={handled ? "Marcar pendiente" : "Marcar atendido"}
          title={handled ? `Volver pendiente: ${name}` : `Marcar atendido: ${name}`}
          onClick={() => (handled ? onMarkPending(contact) : onMarkHandled(contact))}
          busy={statusBusy}
          disabled={busy}
        >
          {handled ? <XMark /> : <Check />}
        </RowAction>
      )}
      {canRead && (
        <RowAction
          label="Ver más"
          title={`Ver detalle de ${name}`}
          onClick={(event) => onShowDetail(contact, event.currentTarget)}
        >
          <Eye />
        </RowAction>
      )}
      {canUpdate && (
        <RowAction
          label="Editar"
          title={`Editar ${name}`}
          onClick={() => onEdit(contact)}
          disabled={busy}
        >
          <PencilSquare />
        </RowAction>
      )}
      {canRead && (
        <RowAction
          label="Auditoría"
          title={`Ver auditoría de ${name}`}
          onClick={() => onAudit(contact)}
        >
          <InformationCircle />
        </RowAction>
      )}
      {canDelete && (
        <RowAction
          label="Eliminar"
          title={`Enviar a papelera: ${name}`}
          onClick={() => onDelete(contact)}
          busy={deleteBusy}
          disabled={busy}
        >
          <Trash />
        </RowAction>
      )}
    </>
  )
}

function ContactRowActions({
  contact,
  deleted,
  canRead,
  canUpdate,
  canDelete,
  canRestore,
  busy,
  busyAction,
  onShowDetail,
  onEdit,
  onAudit,
  onMarkHandled,
  onMarkPending,
  onDelete,
  onRestore,
}: ContactRowActionsProps) {
  const handled = contact.status === "handled"
  const statusBusy = busy && busyAction === "status"
  const deleteBusy = busy && busyAction === "delete"
  const restoreBusy = busy && busyAction === "restore"

  return (
    <div className="flex flex-wrap items-center justify-end gap-0.5">
      {deleted ? (
        <DeletedRowActions
          contact={contact}
          canRead={canRead}
          canRestore={canRestore}
          restoreBusy={restoreBusy}
          busy={busy}
          onShowDetail={onShowDetail}
          onAudit={onAudit}
          onRestore={onRestore}
        />
      ) : (
        <ActiveRowActions
          contact={contact}
          handled={handled}
          canRead={canRead}
          canUpdate={canUpdate}
          canDelete={canDelete}
          busy={busy}
          statusBusy={statusBusy}
          deleteBusy={deleteBusy}
          onShowDetail={onShowDetail}
          onEdit={onEdit}
          onAudit={onAudit}
          onMarkHandled={onMarkHandled}
          onMarkPending={onMarkPending}
          onDelete={onDelete}
        />
      )}
    </div>
  )
}

type ContactRowProps = Omit<
  ContactRowActionsProps,
  "deleted" | "canRead" | "canUpdate" | "canDelete" | "canRestore" | "busy"
> & {
  newIds: ReadonlySet<string>
  busyId: string | null
  can: CanContact
}

export function ContactRow({
  contact,
  newIds,
  busyId,
  busyAction,
  can,
  onShowDetail,
  onEdit,
  onAudit,
  onMarkHandled,
  onMarkPending,
  onDelete,
  onRestore,
}: ContactRowProps) {
  const deleted = isContactDeleted(contact)
  const isNew = newIds.has(contact.id)
  const date = rowDateParts(contact.created_at)
  const busy = busyId === contact.id
  const canUpdate = can(contact, "update")
  const canDelete = can(contact, "delete")
  const canRestore = can(contact, "restore")
  const canRead = can(contact, "read")
  const handled = contact.status === "handled"

  return (
    <tr
      data-testid={`contact-row-${contact.id}`}
      className={rowClassName(deleted, handled, isNew)}
    >
      <td className="py-3 pr-3 whitespace-nowrap">
        <div className="flex items-start gap-2">
          <div>
            <p className="text-ui-fg-base font-semibold">{date.date}</p>
            <p className="text-ui-fg-subtle text-xs">{date.time}</p>
          </div>
          {isNew && (
            <span
              className="bg-ui-tag-green-icon mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full"
              aria-label="Solicitud nueva"
              title="Solicitud nueva"
            />
          )}
        </div>
      </td>
      <td className="py-3 pr-3">
        <p className="text-ui-fg-base font-medium break-words">{contactName(contact)}</p>
        <Badge color={statusBadgeColor(deleted, handled)} size="xsmall" className="mt-1">
          {contactStatusLabel(contact)}
        </Badge>
      </td>
      <td className="py-3 pr-3">
        <p className="text-ui-fg-base break-words">{contact.email}</p>
        <p className="text-ui-fg-subtle text-xs break-words">{contact.phone || "—"}</p>
      </td>
      <td className="py-3 pr-3">
        <p className="text-ui-fg-base break-words">{contactRegion(contact)}</p>
        <p className="text-ui-fg-subtle text-xs">
          {contact.postal_code ? `CP ${contact.postal_code}` : "Sin CP"}
        </p>
      </td>
      <td className="py-3 pr-3">
        <p className="text-ui-fg-base break-words whitespace-normal">
          {previewMessage(contact.message)}
        </p>
        {contact.message.length > 100 && (
          <p className="text-ui-fg-subtle mt-1 text-xs">Ver detalle para el mensaje completo.</p>
        )}
      </td>
      <td className="py-3 no-underline">
        <ContactRowActions
          contact={contact}
          deleted={deleted}
          canRead={canRead}
          canUpdate={canUpdate}
          canDelete={canDelete}
          canRestore={canRestore}
          busy={busy}
          busyAction={busyAction}
          onShowDetail={onShowDetail}
          onEdit={onEdit}
          onAudit={onAudit}
          onMarkHandled={onMarkHandled}
          onMarkPending={onMarkPending}
          onDelete={onDelete}
          onRestore={onRestore}
        />
      </td>
    </tr>
  )
}
