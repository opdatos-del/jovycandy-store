import { ArrowDownTray, ArrowPath } from "@medusajs/icons"
import { Button, Container, Heading, Text } from "@medusajs/ui"
import {
  CONTACT_TYPE_LABELS,
  paginationItems,
  type ContactExportFormat,
  type ContactType,
} from "./inbox"

type ContactInboxHeaderProps = {
  title: string
  description?: string
  contactType?: ContactType
  canExportCurrent: boolean
  canExportAll: boolean
  exportType: ContactType | null
  exportingFormat: ContactExportFormat | null
  exportingAll: boolean
  refreshing: boolean
  loading: boolean
  actionError: string | null
  listError: string | null
  countsError: string | null
  notice: string | null
  onRefresh: () => void
  onExport: (format: ContactExportFormat) => void
  onExportAll: () => void
  onRetryCounts: () => void
}

export function ContactInboxHeader({
  title,
  description,
  contactType,
  canExportCurrent,
  canExportAll,
  exportType,
  exportingFormat,
  exportingAll,
  refreshing,
  loading,
  actionError,
  listError,
  countsError,
  notice,
  onRefresh,
  onExport,
  onExportAll,
  onRetryCounts,
}: ContactInboxHeaderProps) {
  return (
    <Container className="p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Heading level="h1" className="jovy-title">{title}</Heading>
          {description && (
            <Text size="small" className="text-ui-fg-subtle mt-1">
              {description}
            </Text>
          )}
          <Text size="xsmall" className="text-ui-fg-subtle mt-2">
            {contactType
              ? `Bandeja fija: ${CONTACT_TYPE_LABELS[contactType]}. Las solicitudes de otras bandejas no se consultan.`
              : "Vista consolidada de las cuatro bandejas. Exporta un libro Excel con una hoja por bandeja o filtra por tipo."}
          </Text>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={onRefresh}
            isLoading={refreshing}
            disabled={loading}
          >
            <ArrowPath /> Actualizar
          </Button>
          {exportType
            ? canExportCurrent && (
                <>
                  <Button
                    type="button"
                    size="small"
                    variant="secondary"
                    onClick={() => onExport("csv")}
                    isLoading={exportingFormat === "csv"}
                    disabled={exportingFormat !== null || exportingAll}
                  >
                    <ArrowDownTray /> Exportar CSV
                  </Button>
                  <Button
                    type="button"
                    size="small"
                    variant="secondary"
                    onClick={() => onExport("xlsx")}
                    isLoading={exportingFormat === "xlsx"}
                    disabled={exportingFormat !== null || exportingAll}
                  >
                    <ArrowDownTray /> Exportar Excel
                  </Button>
                </>
              )
            : canExportAll && (
                <Button
                  type="button"
                  size="small"
                  variant="secondary"
                  onClick={onExportAll}
                  isLoading={exportingAll}
                  disabled={exportingAll || exportingFormat !== null}
                >
                  <ArrowDownTray /> Exportar todo (Excel)
                </Button>
              )}
        </div>
      </div>

      {actionError && (
        <p role="alert" className="text-ui-fg-error mt-3 text-sm">
          {actionError}
        </p>
      )}
      {listError && (
        <p role="alert" className="text-ui-fg-error mt-3 text-sm">
          {listError}
        </p>
      )}
      {countsError && (
        <p role="status" className="text-ui-fg-subtle mt-3 text-sm">
          {countsError}{" "}
          <Button type="button" size="small" variant="transparent" onClick={onRetryCounts}>
            Reintentar contadores
          </Button>
        </p>
      )}
      {notice && (
        <p role="status" className="text-ui-fg-subtle mt-3 text-sm">
          {notice}
        </p>
      )}
    </Container>
  )
}

export function ContactInboxNewNotice({
  count,
  onDismiss,
}: {
  count: number
  onDismiss: () => void
}) {
  return (
    <div
      role="status"
      className="border-ui-border-base bg-ui-bg-subtle mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
    >
      <span className="text-ui-fg-base">
        {count} {count === 1 ? "solicitud nueva detectada" : "solicitudes nuevas detectadas"}
      </span>
      <Button type="button" size="small" variant="secondary" onClick={onDismiss}>
        Descartar aviso
      </Button>
    </div>
  )
}

type ContactInboxPaginationProps = {
  total: number
  page: number
  totalPages: number
  onChange: (next: number) => void
}

export function ContactInboxPagination({
  total,
  page,
  totalPages,
  onChange,
}: ContactInboxPaginationProps) {
  if (total <= 0) return null

  return (
    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <Text size="small" className="text-ui-fg-subtle">
        {total} {total === 1 ? "solicitud" : "solicitudes"} · Página {page} de {totalPages}
      </Text>
      <nav aria-label="Paginación de solicitudes" className="flex flex-wrap items-center gap-1">
        <Button
          type="button"
          size="small"
          variant="secondary"
          aria-label="Página anterior"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Anterior
        </Button>
        {paginationItems(page, totalPages).map((item, index) =>
          item === "ellipsis" ? (
            <span key={`ellipsis-${index}`} aria-hidden className="text-ui-fg-subtle px-1">
              …
            </span>
          ) : (
            <Button
              key={item}
              type="button"
              size="small"
              variant={item === page ? "primary" : "secondary"}
              aria-label={`Página ${item}`}
              aria-current={item === page ? "page" : undefined}
              onClick={() => onChange(item)}
            >
              {item}
            </Button>
          ),
        )}
        <Button
          type="button"
          size="small"
          variant="secondary"
          aria-label="Página siguiente"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Siguiente
        </Button>
      </nav>
    </div>
  )
}
