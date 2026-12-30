import { ContactDialog } from "./contact-dialog"
import {
  ContactDetailAudit,
  ContactDetailDates,
  ContactDetailFooter,
  ContactDetailMessage,
  ContactDetailNotes,
  ContactDetailSummary,
} from "./contact-detail-dialog-parts"
import { contactName, isContactDeleted, type Contact, type ContactAuditLog } from "./inbox"

type ContactDetailDialogProps = {
  contact: Contact
  audit: ContactAuditLog[]
  notes: string
  loading: boolean
  auditLoading: boolean
  error: string | null
  savingNotes: boolean
  statusBusy: boolean
  deleteBusy: boolean
  restoreBusy: boolean
  canUpdate: boolean
  canDelete: boolean
  canRestore: boolean
  onNotesChange: (value: string) => void
  onSaveNotes: () => void
  onClose: () => void
  onEdit: () => void
  onMarkHandled: () => void
  onMarkPending: () => void
  onDelete: () => void
  onRestore: () => void
}

/**
 * Detalle completo en modal. La fila abre este diálogo en lugar de expandir la
 * tabla; las acciones operativas viven aquí y en la columna Acciones, con las
 * mismas reglas: la papelera solo permite restaurar.
 */
export function ContactDetailDialog({
  contact,
  audit,
  notes,
  loading,
  auditLoading,
  error,
  savingNotes,
  statusBusy,
  deleteBusy,
  restoreBusy,
  canUpdate,
  canDelete,
  canRestore,
  onNotesChange,
  onSaveNotes,
  onClose,
  onEdit,
  onMarkHandled,
  onMarkPending,
  onDelete,
  onRestore,
}: ContactDetailDialogProps) {
  const deleted = isContactDeleted(contact)
  const name = contactName(contact)
  const notesChanged = notes.trim() !== (contact.admin_notes ?? "").trim()
  const busy = statusBusy || deleteBusy || restoreBusy
  const handled = contact.status === "handled"

  return (
    <ContactDialog
      title={`Solicitud de ${name}`}
      titleId="contact-detail-title"
      description="Detalle completo y acciones de seguimiento."
      onClose={onClose}
      width="lg"
      footer={
        <ContactDetailFooter
          deleted={deleted}
          handled={handled}
          busy={busy}
          canUpdate={canUpdate}
          canDelete={canDelete}
          canRestore={canRestore}
          statusBusy={statusBusy}
          deleteBusy={deleteBusy}
          restoreBusy={restoreBusy}
          onClose={onClose}
          onRestore={onRestore}
          onEdit={onEdit}
          onMarkHandled={onMarkHandled}
          onMarkPending={onMarkPending}
          onDelete={onDelete}
        />
      }
    >
      <div className="flex flex-col gap-5">
        <ContactDetailSummary
          contact={contact}
          name={name}
          loading={loading}
          error={error}
        />
        <ContactDetailMessage message={contact.message} />
        <ContactDetailDates contact={contact} />
        <ContactDetailNotes
          adminNotes={contact.admin_notes}
          notes={notes}
          deleted={deleted}
          canUpdate={canUpdate}
          notesChanged={notesChanged}
          savingNotes={savingNotes}
          onNotesChange={onNotesChange}
          onSaveNotes={onSaveNotes}
        />
        <ContactDetailAudit audit={audit} auditLoading={auditLoading} />
      </div>
    </ContactDialog>
  )
}
