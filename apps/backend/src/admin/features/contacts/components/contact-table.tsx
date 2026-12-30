import {
  ContactEmptyRow,
  ContactRow,
  type BusyAction,
  type CanContact,
} from "./contact-table-parts"
import type { Contact } from "./inbox"

type ContactTableProps = {
  contacts: Contact[]
  loading: boolean
  error: string | null
  emptyTitle: string
  emptyDescription: string
  tableLabel: string
  newIds: ReadonlySet<string>
  busyId: string | null
  busyAction: BusyAction
  can: CanContact
  onRetry: () => void
  onShowDetail: (contact: Contact, trigger: HTMLButtonElement) => void
  onEdit: (contact: Contact) => void
  onAudit: (contact: Contact) => void
  onMarkHandled: (contact: Contact) => void
  onMarkPending: (contact: Contact) => void
  onDelete: (contact: Contact) => void
  onRestore: (contact: Contact) => void
}

/**
 * Tabla compartida por las cuatro bandejas y la vista consolidada. Conserva
 * todas las columnas históricas y desplaza en horizontal en pantallas
 * estrechas en lugar de convertirlas en tarjetas.
 */
export function ContactTable({
  contacts,
  loading,
  error,
  emptyTitle,
  emptyDescription,
  tableLabel,
  newIds,
  busyId,
  busyAction,
  can,
  onRetry,
  onShowDetail,
  onEdit,
  onAudit,
  onMarkHandled,
  onMarkPending,
  onDelete,
  onRestore,
}: ContactTableProps) {
  return (
    <div
      className="jovy-scroll overflow-x-auto"
      data-testid="contacts-table-scroll"
      role="region"
      tabIndex={0}
      aria-label="Tabla de solicitudes, desplazable horizontalmente"
    >
      <table
        className="w-full min-w-[1100px] table-fixed text-left text-sm"
        aria-label={tableLabel}
        aria-busy={loading}
      >
        <colgroup>
          <col style={{ width: 140 }} />
          <col style={{ width: 190 }} />
          <col style={{ width: 220 }} />
          <col style={{ width: 160 }} />
          <col />
          <col style={{ width: 190 }} />
        </colgroup>
        <thead className="text-ui-fg-subtle">
          <tr className="border-ui-border-base border-b">
            <th scope="col" className="py-2 pr-3 font-medium">
              Fecha
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Cliente
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Contacto
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Ubicación
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Mensaje
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody className="divide-ui-border-base divide-y">
          {contacts.length === 0 ? (
            <ContactEmptyRow
              loading={loading}
              error={error}
              emptyTitle={emptyTitle}
              emptyDescription={emptyDescription}
              onRetry={onRetry}
            />
          ) : (
            contacts.map((contact) => (
              <ContactRow
                key={contact.id}
                contact={contact}
                newIds={newIds}
                busyId={busyId}
                busyAction={busyAction}
                can={can}
                onShowDetail={onShowDetail}
                onEdit={onEdit}
                onAudit={onAudit}
                onMarkHandled={onMarkHandled}
                onMarkPending={onMarkPending}
                onDelete={onDelete}
                onRestore={onRestore}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
