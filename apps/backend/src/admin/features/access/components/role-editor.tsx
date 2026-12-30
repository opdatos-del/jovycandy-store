import { Container, Text, usePrompt } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"

import {
  filterCatalogResources,
  groupCatalogResources,
  policiesFromSelection,
  policyKey,
  roleDrifted,
  samePolicySet,
} from "../role-editor-model"
import type { AccessCatalog, AccessRole, Policy } from "../types"

import {
  RoleEditorEmpty,
  RoleEditorFooter,
  RoleEditorHeader,
  RoleResourceCard,
} from "./role-editor-parts"

type Props = {
  catalog: AccessCatalog
  role: AccessRole | null
  saving: boolean
  canManage: boolean
  canRestore: boolean
  onSave: (role: AccessRole, policies: Policy[]) => Promise<void>
  onRestore: (role: AccessRole) => Promise<void>
  onDelete: (role: AccessRole) => Promise<void>
}

/** Editor de la matriz recurso × operación con presets y estado de cambios. */
export function RoleEditor({ catalog, role, saving, canManage, canRestore, onSave, onRestore, onDelete }: Props) {
  const prompt = usePrompt()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [initial, setInitial] = useState<Set<string>>(new Set())
  const [query, setQuery] = useState("")

  useEffect(() => {
    const next = new Set((role?.policies ?? []).map(policyKey))
    setSelected(next)
    setInitial(new Set(next))
    setQuery("")
  }, [role])

  const locked = role?.is_system === true
  const editable = !locked && canManage
  const template = role ? catalog.roles?.find((item) => item.code === role.code) : undefined
  const drifted = role ? roleDrifted(role, template) : false
  const dirty = useMemo(() => !samePolicySet(selected, initial), [selected, initial])
  const filteredResources = useMemo(
    () => filterCatalogResources(catalog.resources, query),
    [catalog.resources, query],
  )
  const groupedResources = useMemo(
    () => groupCatalogResources(catalog.groups, filteredResources),
    [catalog.groups, filteredResources],
  )

  if (!role) {
    return <RoleEditorEmpty />
  }

  const setResource = (resource: string, on: boolean) => {
    if (!editable) return
    const item = catalog.resources.find((entry) => entry.key === resource)
    if (!item) return
    setSelected((current) => {
      const next = new Set(current)
      for (const operation of item.operations) {
        const key = `${resource}:${operation}`
        if (on) next.add(key)
        else next.delete(key)
      }
      return next
    })
  }

  const toggleOperation = (key: string) => {
    if (!editable) return
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const applyPreset = (operations: string[] | "all") => {
    if (!editable) return
    setSelected(() => {
      const next = new Set<string>()
      for (const resource of catalog.resources) {
        for (const operation of resource.operations) {
          if (operations === "all" || operations.includes(operation)) {
            next.add(`${resource.key}:${operation}`)
          }
        }
      }
      return next
    })
  }

  const discard = () => setSelected(new Set(initial))
  const save = () => void onSave(role, policiesFromSelection(selected))

  const restore = async () => {
    const confirmed = await prompt({
      title: "Restaurar plantilla",
      description: `Se reemplazarán los permisos de ${role.name} por los de su plantilla. Esta acción queda auditada.`,
      confirmText: "Restaurar",
      cancelText: "Cancelar",
      variant: "danger",
    })
    if (confirmed) await onRestore(role)
  }

  return (
    <Container className="p-0" data-testid="access-role-editor">
      <RoleEditorHeader
        role={role}
        drifted={drifted}
        dirty={dirty}
        saving={saving}
        canManage={canManage}
        canRestore={canRestore}
        editable={editable}
        query={query}
        onQueryChange={setQuery}
        onPreset={applyPreset}
        onSave={save}
        onDiscard={discard}
        onDelete={onDelete}
        onRestore={restore}
      />

      <div className="p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Text size="small" className="text-ui-fg-subtle">
            {locked ? "Acceso global" : `${selected.size} permisos seleccionados`}
          </Text>
          {!locked && canManage && (
            <Text size="xsmall" className="text-ui-fg-muted">
              Los cambios se aplican solo al guardar.
            </Text>
          )}
        </div>

        {filteredResources.length === 0 ? (
          <Text size="small" role="status" className="text-ui-fg-subtle">
            No hay recursos que coincidan con la búsqueda.
          </Text>
        ) : (
          <div className="grid gap-5">
            {groupedResources.map((group) => (
              <section key={group.key} className="grid gap-2">
                <Text size="xsmall" weight="plus" className="text-ui-fg-subtle uppercase tracking-wide">
                  {group.label}
                </Text>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {group.resources.map((resource) => (
                    <RoleResourceCard
                      key={resource.key}
                      resource={resource}
                      operations={catalog.operations}
                      selected={selected}
                      locked={locked}
                      editable={editable}
                      onSetResource={setResource}
                      onToggleOperation={toggleOperation}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        <RoleEditorFooter
          dirty={dirty}
          locked={locked}
          canManage={canManage}
          editable={editable}
          saving={saving}
          onDiscard={discard}
          onSave={save}
        />
      </div>
    </Container>
  )
}
