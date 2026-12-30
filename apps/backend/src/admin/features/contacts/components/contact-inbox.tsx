import { Container, toast, usePrompt } from "@medusajs/ui"
import { useEffect, useRef, useState } from "react"
import { useContactAudit } from "../hooks/use-contact-audit"
import { useContactDetail } from "../hooks/use-contact-detail"
import { useContactExport } from "../hooks/use-contact-export"
import { useContactMutations } from "../hooks/use-contact-mutations"
import { useContactQuery } from "../hooks/use-contact-query"
import { ContactAuditDialog } from "./contact-audit-dialog"
import { useJovyPermissions } from "@admin/shared/hooks/use-jovy-permissions"
import { ContactDetailDialog } from "./contact-detail-dialog"
import { ContactEditDialog } from "./contact-edit-dialog"
import { ContactInboxFilters } from "./contact-inbox-filters"
import {
  ContactInboxHeader,
  ContactInboxNewNotice,
  ContactInboxPagination,
} from "./contact-inbox-parts"
import { ContactTable } from "./contact-table"
import {
  CONTACT_PAGE_SIZE,
  CONTACT_POLL_INTERVAL_MS,
  contactEmptyState,
  contactName,
  inboxCounts,
  inboxTabCounts,
  normalizeContactLimit,
  type Contact,
  type ContactDraft,
  type ContactPageSize,
  type ContactStatus,
  type ContactStatusFilter,
  type ContactType,
} from "./inbox"

function canExportAllResources(permissions: ReturnType<typeof useJovyPermissions>) {
  const resources = Object.values(permissions.contact_resources)
  return resources.length > 0 && resources.every((resource) => permissions.can(resource, "export"))
}

function hasActiveFilters(search: string, dateFrom: string, dateTo: string) {
  return Boolean(search || dateFrom || dateTo)
}

type InboxBusy = { id: string; action: "status" | "delete" | "restore" } | null

function resolveTableBusy(busy: InboxBusy) {
  return { id: busy?.id ?? null, action: busy?.action ?? null }
}

function resolveDetailBusy(busy: InboxBusy, detail: Contact | null) {
  const active = Boolean(detail && busy && busy.id === detail.id)
  return {
    status: active && busy?.action === "status",
    delete: active && busy?.action === "delete",
    restore: active && busy?.action === "restore",
  }
}

type ContactInboxProps = {
  title: string
  description?: string
  /** Fixed inboxes keep the type on the server side; the consolidated view omits it. */
  contactType?: ContactType
}

/**
 * Bandeja compartida por las cuatro rutas laterales y la vista consolidada.
 * Replica la tabla histórica (seis columnas, scroll horizontal, pestañas con
 * contadores reales), añade paginación numerada, exportación por bandeja y
 * actualización periódica pausada cuando la pestaña está oculta.
 */
export function ContactInbox({ title, description, contactType }: ContactInboxProps) {
  const prompt = usePrompt()
  const [statusFilter, setStatusFilter] = useState<ContactStatusFilter>("pending")
  const [typeFilter, setTypeFilter] = useState<ContactType | "">("")
  const [searchDraft, setSearchDraft] = useState("")
  const [search, setSearch] = useState("")
  const [dateFromDraft, setDateFromDraft] = useState("")
  const [dateToDraft, setDateToDraft] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [queryVersion, setQueryVersion] = useState(0)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<ContactPageSize>(CONTACT_PAGE_SIZE)

  const [filterError, setFilterError] = useState<string | null>(null)
  const [editTarget, setEditTarget] = useState<Contact | null>(null)

  const lastTriggerRef = useRef<HTMLElement | null>(null)

  const listType = contactType ?? (typeFilter || undefined)
  const exportType = listType ?? null

  const {
    contacts,
    total,
    loading,
    refreshing,
    listError,
    counts,
    countsError,
    newIds,
    setNewIds,
    reload,
    loadCounts,
  } = useContactQuery({
    listType,
    statusFilter,
    search,
    dateFrom,
    dateTo,
    limit,
    page,
    queryVersion,
  })

  const {
    actionError,
    setActionError,
    notice,
    setNotice,
    busy,
    savingEdit,
    setStatus,
    remove,
    restore,
    saveEdit,
  } = useContactMutations({ reload, loadCounts, setNewIds })

  const {
    detail,
    audit: detailAudit,
    loading: detailLoading,
    error: detailError,
    notes,
    setNotes,
    savingNotes,
    open: openDetail,
    close: closeDetail,
    sync: syncDetail,
    saveNotes,
  } = useContactDetail({
    onSaved: (message) => {
      setNotice(message)
      toast.success(message)
    },
  })

  const audit = useContactAudit()
  const permissions = useJovyPermissions()
  const canExportCurrent = listType ? permissions.canContact(listType, "export") : false
  const canExportAll = canExportAllResources(permissions)

  const { exportingFormat, exportingAll, runExport, runExportAll } = useContactExport({
    exportType,
    typeFilter,
    statusFilter,
    search,
    dateFrom,
    dateTo,
    onStart: () => setActionError(null),
    onNotice: setNotice,
    onError: (message) => {
      setActionError(message)
      toast.error(message)
    },
  })

  const totalPages = Math.max(1, Math.ceil(total / limit))

  useEffect(() => {
    if (page <= totalPages) return
    setPage(totalPages)
  }, [page, totalPages])

  // El sondeo se pausa con la pestaña oculta y se limpia al desmontar. Al volver
  // a estar visible se refresca una vez, sin esperar al siguiente intervalo.
  useEffect(() => {
    const refreshSilently = () => {
      void reload({ silent: true })
      void loadCounts(true)
    }
    const interval = window.setInterval(() => {
      if (document.visibilityState === "hidden") return
      refreshSilently()
    }, CONTACT_POLL_INTERVAL_MS)

    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshSilently()
    }
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [loadCounts, reload])

  const tabCounts = inboxTabCounts(inboxCounts(counts, listType))

  const refresh = () => {
    setNotice(null)
    void reload({ silent: true, manual: true, force: true })
    void loadCounts(true)
  }

  const applyFilters = () => {
    if (dateFromDraft && dateToDraft && dateFromDraft > dateToDraft) {
      setFilterError("La fecha Desde debe ser anterior o igual a Hasta.")
      return
    }
    setFilterError(null)
    setNotice(null)
    setSearch(searchDraft.trim())
    setDateFrom(dateFromDraft)
    setDateTo(dateToDraft)
    setPage(1)
    setQueryVersion((version) => version + 1)
  }

  const resetFilters = () => {
    setFilterError(null)
    setNotice(null)
    setSearchDraft("")
    setDateFromDraft("")
    setDateToDraft("")
    setSearch("")
    setDateFrom("")
    setDateTo("")
    setPage(1)
    setQueryVersion((version) => version + 1)
  }

  const changeStatus = (value: ContactStatusFilter) => {
    setStatusFilter(value)
    setPage(1)
    setFilterError(null)
    setNotice(null)
  }

  const changeType = (value: ContactType | "") => {
    setTypeFilter(value)
    setPage(1)
    setNotice(null)
  }

  const changeLimit = (value: ContactPageSize) => {
    setLimit(normalizeContactLimit(value))
    setPage(1)
    setNotice(null)
  }

  const changePage = (next: number) => {
    setPage(Math.min(Math.max(1, next), totalPages))
    setNotice(null)
  }

  const showDetail = async (contact: Contact, trigger?: HTMLButtonElement) => {
    if (trigger) lastTriggerRef.current = trigger
    await openDetail(contact)
  }

  const closeEdit = () => {
    setEditTarget(null)
    requestAnimationFrame(() => {
      if (lastTriggerRef.current?.isConnected) lastTriggerRef.current.focus()
    })
  }

  const editFromDetail = () => {
    if (!detail) return
    setEditTarget(detail)
    closeDetail()
  }

  const saveEditAndClose = async (draft: ContactDraft) => {
    const id = editTarget?.id
    if (!id) return "No hay una solicitud seleccionada."
    const error = await saveEdit(id, draft)
    if (!error) closeEdit()
    return error
  }

  const markStatus = async (contact: Contact, status: ContactStatus) => {
    const updated = await setStatus(contact, status)
    if (updated) syncDetail(updated)
  }

  const deleteContact = async (contact: Contact) => {
    const confirmed = await prompt({
      title: "Eliminar solicitud",
      description: `La solicitud de ${contactName(contact)} se moverá a la papelera. Podrás restaurarla desde la pestaña Papelera.`,
      confirmText: "Eliminar",
      cancelText: "Cancelar",
    })
    if (!confirmed) return

    const removed = await remove(contact)
    if (removed && detail?.id === contact.id) closeDetail()
  }

  const restoreContact = async (contact: Contact) => {
    const confirmed = await prompt({
      title: "Restaurar solicitud",
      description: `La solicitud de ${contactName(contact)} volverá a su bandeja con el estado que tenía antes de eliminarse.`,
      confirmText: "Restaurar",
      cancelText: "Cancelar",
    })
    if (!confirmed) return

    const restored = await restore(contact)
    if (restored && detail?.id === contact.id) closeDetail()
  }

  const filtersActive = hasActiveFilters(search, dateFrom, dateTo)
  const emptyState = contactEmptyState(statusFilter, filtersActive)
  const tableBusy = resolveTableBusy(busy)
  const detailBusy = resolveDetailBusy(busy, detail)

  return (
    <div className="flex flex-col gap-y-4" data-jovy-quality data-testid="jovy-contact-inbox">
      <ContactInboxHeader
        title={title}
        description={description}
        contactType={contactType}
        canExportCurrent={canExportCurrent}
        canExportAll={canExportAll}
        exportType={exportType}
        exportingFormat={exportingFormat}
        exportingAll={exportingAll}
        refreshing={refreshing}
        loading={loading}
        actionError={actionError}
        listError={listError}
        countsError={countsError}
        notice={notice}
        onRefresh={refresh}
        onExport={(format) => void runExport(format)}
        onExportAll={() => void runExportAll()}
        onRetryCounts={() => void loadCounts()}
      />

      <Container className="p-4 sm:p-6">
        <ContactInboxFilters
          contactType={contactType}
          typeFilter={typeFilter}
          onTypeFilterChange={changeType}
          statusFilter={statusFilter}
          tabCounts={tabCounts}
          onStatusChange={changeStatus}
          searchDraft={searchDraft}
          onSearchDraftChange={setSearchDraft}
          dateFromDraft={dateFromDraft}
          onDateFromChange={setDateFromDraft}
          dateToDraft={dateToDraft}
          onDateToChange={setDateToDraft}
          limit={limit}
          onLimitChange={changeLimit}
          filterError={filterError}
          onSubmit={applyFilters}
          onReset={resetFilters}
        />
      </Container>

      <Container className="p-4 sm:p-6">
        {newIds.size > 0 && (
          <ContactInboxNewNotice
            count={newIds.size}
            onDismiss={() => setNewIds(new Set())}
          />
        )}

        <p className="text-ui-fg-subtle mb-2 text-xs sm:hidden">
          Desliza horizontalmente para ver todas las columnas.
        </p>

        <ContactTable
          contacts={contacts}
          loading={loading}
          error={listError}
          emptyTitle={emptyState.title}
          emptyDescription={emptyState.description}
          tableLabel={`Solicitudes de ${title}`}
          newIds={newIds}
          busyId={tableBusy.id}
          busyAction={tableBusy.action}
          can={(contact, operation) => permissions.canContact(contact.contact_type, operation)}
          onRetry={() => void reload()}
          onShowDetail={(contact, trigger) => void showDetail(contact, trigger)}
          onEdit={(contact) => setEditTarget(contact)}
          onAudit={(contact) => void audit.open(contact)}
          onMarkHandled={(contact) => void markStatus(contact, "handled")}
          onMarkPending={(contact) => void markStatus(contact, "pending")}
          onDelete={(contact) => void deleteContact(contact)}
          onRestore={(contact) => void restoreContact(contact)}
        />

        <ContactInboxPagination
          total={total}
          page={page}
          totalPages={totalPages}
          onChange={changePage}
        />
      </Container>

      {detail && (
        <ContactDetailDialog
          contact={detail}
          audit={detailAudit}
          notes={notes}
          loading={detailLoading}
          auditLoading={detailLoading}
          error={detailError}
          savingNotes={savingNotes}
          statusBusy={detailBusy.status}
          deleteBusy={detailBusy.delete}
          restoreBusy={detailBusy.restore}
          canUpdate={permissions.canContact(detail.contact_type, "update")}
          canDelete={permissions.canContact(detail.contact_type, "delete")}
          canRestore={permissions.canContact(detail.contact_type, "restore")}
          onNotesChange={setNotes}
          onSaveNotes={() => void saveNotes()}
          onClose={closeDetail}
          onEdit={editFromDetail}
          onMarkHandled={() => void markStatus(detail, "handled")}
          onMarkPending={() => void markStatus(detail, "pending")}
          onDelete={() => void deleteContact(detail)}
          onRestore={() => void restoreContact(detail)}
        />
      )}

      {editTarget && (
        <ContactEditDialog
          key={editTarget.id}
          contact={editTarget}
          saving={savingEdit}
          onClose={closeEdit}
          onSave={saveEditAndClose}
        />
      )}

      {audit.target && (
        <ContactAuditDialog
          contact={audit.target}
          audit={audit.logs}
          loading={audit.loading}
          error={audit.error}
          onClose={audit.close}
        />
      )}
    </div>
  )
}
