import { Badge, Button, Container, Heading, Input, Text } from "@medusajs/ui"

import type { CatalogResource } from "../role-editor-model"
import type { AccessCatalog, AccessRole } from "../types"

export function RoleEditorEmpty() {
  return (
    <Container className="p-6" data-testid="access-role-editor">
      <Heading level="h2" className="text-base">
        Permisos del rol
      </Heading>
      <Text size="small" className="text-ui-fg-subtle mt-2">
        Selecciona un rol de la lista para revisar y ajustar sus permisos.
      </Text>
    </Container>
  )
}

function RoleOperationToggle({
  label,
  checked,
  editable,
  locked,
  onToggle,
}: {
  label: string
  checked: boolean
  editable: boolean
  locked: boolean
  onToggle: () => void
}) {
  return (
    <label
      className={[
        "flex cursor-pointer items-center gap-1.5 rounded-full border px-2 py-1 text-xs",
        checked
          ? "border-ui-border-interactive bg-ui-bg-highlight text-ui-fg-base"
          : "border-ui-border-base text-ui-fg-subtle",
        locked ? "cursor-default" : "",
      ].join(" ")}
    >
      <input
        type="checkbox"
        className="accent-ui-bg-interactive"
        checked={checked}
        onChange={onToggle}
        disabled={!editable}
      />
      {label}
    </label>
  )
}

export function RoleResourceCard({
  resource,
  operations,
  selected,
  locked,
  editable,
  onSetResource,
  onToggleOperation,
}: {
  resource: CatalogResource
  operations: AccessCatalog["operations"]
  selected: Set<string>
  locked: boolean
  editable: boolean
  onSetResource: (resource: string, on: boolean) => void
  onToggleOperation: (key: string) => void
}) {
  const total = resource.operations.length
  const count = locked
    ? total
    : resource.operations.filter((operation) => selected.has(`${resource.key}:${operation}`)).length
  const all = count === total
  return (
    <div
      role="group"
      aria-label={resource.label}
      className={[
        "rounded-md border p-3",
        count > 0 ? "border-ui-border-base bg-ui-bg-base" : "border-ui-border-base bg-ui-bg-subtle/40",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-ui-fg-base text-sm font-medium">{resource.label}</span>
        {editable && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="text-ui-fg-interactive text-xs underline"
              onClick={() => onSetResource(resource.key, !all)}
            >
              {all ? "Limpiar" : "Todo"}
            </button>
          </div>
        )}
      </div>
      <Text size="xsmall" className="text-ui-fg-subtle">
        {resource.description}
      </Text>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {resource.operations.map((operation) => {
          const checked = locked || selected.has(`${resource.key}:${operation}`)
          const label = operations.find((item) => item.key === operation)?.label ?? operation
          return (
            <RoleOperationToggle
              key={operation}
              label={label}
              checked={checked}
              editable={editable}
              locked={locked}
              onToggle={() => onToggleOperation(`${resource.key}:${operation}`)}
            />
          )
        })}
      </div>
    </div>
  )
}

function RoleEditorQuickActions({
  query,
  onQueryChange,
  onPreset,
}: {
  query: string
  onQueryChange: (value: string) => void
  onPreset: (operations: string[] | "all") => void
}) {
  return (
    <div className="border-ui-border-base bg-ui-bg-subtle mt-4 flex flex-wrap items-center gap-2 rounded-md border p-3">
      <Text size="xsmall" weight="plus" className="text-ui-fg-subtle mr-1">
        Acciones rápidas
      </Text>
      <Button type="button" size="small" variant="secondary" onClick={() => onPreset(["read"])}>
        Solo lectura
      </Button>
      <Button type="button" size="small" variant="secondary" onClick={() => onPreset("all")}>
        Todo
      </Button>
      <Button type="button" size="small" variant="secondary" onClick={() => onPreset([])}>
        Limpiar
      </Button>
      <span className="flex-1" />
      <Input
        className="w-full sm:w-64"
        aria-label="Buscar recursos"
        placeholder="Buscar recurso…"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
    </div>
  )
}

function RoleEditorIdentity({
  role,
  drifted,
  dirty,
}: {
  role: AccessRole
  drifted: boolean
  dirty: boolean
}) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <Heading level="h2" className="text-base">
          {role.name}
        </Heading>
        <Badge color={role.is_system ? "grey" : "blue"}>
          {role.is_system ? "Sistema" : "Personalizado"}
        </Badge>
        {drifted && <Badge color="orange">Plantilla modificada</Badge>}
        {dirty && <Badge color="orange">Cambios sin guardar</Badge>}
      </div>
      <Text size="small" className="text-ui-fg-subtle mt-1">
        {role.description || role.code}
      </Text>
      <Text size="xsmall" className="text-ui-fg-muted mt-1 font-mono">
        {role.code}
      </Text>
    </div>
  )
}

function RoleEditorActions({
  role,
  drifted,
  dirty,
  saving,
  canManage,
  canRestore,
  editable,
  onSave,
  onDiscard,
  onDelete,
  onRestore,
}: {
  role: AccessRole
  drifted: boolean
  dirty: boolean
  saving: boolean
  canManage: boolean
  canRestore: boolean
  editable: boolean
  onSave: () => void
  onDiscard: () => void
  onDelete: (role: AccessRole) => Promise<void>
  onRestore: (role: AccessRole) => Promise<void>
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {role.is_system && canRestore && (
        <Button
          type="button"
          size="small"
          variant="secondary"
          onClick={() => void onRestore(role)}
          disabled={saving || !drifted}
        >
          Restaurar plantilla
        </Button>
      )}
      {!role.is_system && canManage && (
        <Button
          type="button"
          size="small"
          variant="danger"
          onClick={() => void onDelete(role)}
          disabled={saving}
        >
          Eliminar rol
        </Button>
      )}
      {dirty && editable && (
        <Button type="button" size="small" variant="secondary" onClick={onDiscard} disabled={saving}>
          Descartar
        </Button>
      )}
      <Button
        type="button"
        size="small"
        onClick={onSave}
        isLoading={saving}
        disabled={!editable || !dirty}
      >
        Guardar permisos
      </Button>
    </div>
  )
}

export function RoleEditorHeader({
  role,
  drifted,
  dirty,
  saving,
  canManage,
  canRestore,
  editable,
  query,
  onQueryChange,
  onPreset,
  onSave,
  onDiscard,
  onDelete,
  onRestore,
}: {
  role: AccessRole
  drifted: boolean
  dirty: boolean
  saving: boolean
  canManage: boolean
  canRestore: boolean
  editable: boolean
  query: string
  onQueryChange: (value: string) => void
  onPreset: (operations: string[] | "all") => void
  onSave: () => void
  onDiscard: () => void
  onDelete: (role: AccessRole) => Promise<void>
  onRestore: (role: AccessRole) => Promise<void>
}) {
  const locked = role.is_system === true
  return (
    <div className="border-ui-border-base border-b p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <RoleEditorIdentity role={role} drifted={drifted} dirty={dirty} />
        <RoleEditorActions
          role={role}
          drifted={drifted}
          dirty={dirty}
          saving={saving}
          canManage={canManage}
          canRestore={canRestore}
          editable={editable}
          onSave={onSave}
          onDiscard={onDiscard}
          onDelete={onDelete}
          onRestore={onRestore}
        />
      </div>

      {locked ? (
        <Text size="small" role="status" className="text-ui-fg-subtle mt-4">
          {role.code === "superadmin"
            ? "El rol Superadministrador conserva el comodín *:* y no se edita desde esta pantalla."
            : "Los roles del sistema son inmutables. Si sus permisos se desviaron de la plantilla, usa “Restaurar plantilla”."}
        </Text>
      ) : !canManage ? (
        <Text size="small" role="status" className="text-ui-fg-subtle mt-4">
          Tu usuario puede consultar los permisos, pero no modificarlos.
        </Text>
      ) : (
        <RoleEditorQuickActions
          query={query}
          onQueryChange={onQueryChange}
          onPreset={onPreset}
        />
      )}
    </div>
  )
}

export function RoleEditorFooter({
  dirty,
  locked,
  canManage,
  editable,
  saving,
  onDiscard,
  onSave,
}: {
  dirty: boolean
  locked: boolean
  canManage: boolean
  editable: boolean
  saving: boolean
  onDiscard: () => void
  onSave: () => void
}) {
  return (
    <div className="border-ui-border-base mt-4 flex flex-wrap items-center justify-between gap-2 border-t py-3">
      <Text size="small" className="text-ui-fg-subtle">
        {locked
          ? "Rol global protegido"
          : !canManage
            ? "Solo lectura"
            : dirty
              ? "Hay cambios sin guardar"
              : "Sin cambios"}
      </Text>
      <div className="flex flex-wrap gap-2">
        {dirty && (
          <Button type="button" size="small" variant="secondary" onClick={onDiscard} disabled={saving}>
            Descartar
          </Button>
        )}
        <Button
          type="button"
          size="small"
          onClick={onSave}
          isLoading={saving}
          disabled={!editable || !dirty}
        >
          Guardar permisos
        </Button>
      </div>
    </div>
  )
}
