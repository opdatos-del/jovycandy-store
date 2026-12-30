import type { AccessCatalog, AccessRole, Policy } from "./types"

export type CatalogResource = AccessCatalog["resources"][number]

export const policyKey = (policy: Policy) => `${policy.resource}:${policy.operation}`

export function samePolicySet(a: Set<string>, b: Set<string>) {
  if (a.size !== b.size) return false
  for (const value of a) if (!b.has(value)) return false
  return true
}

export function roleDrifted(
  role: AccessRole,
  template: AccessCatalog["roles"][number] | undefined,
) {
  if (role.is_system !== true || !template) return false
  return !samePolicySet(
    new Set((role.policies ?? []).map(policyKey)),
    new Set(template.policies.map(policyKey)),
  )
}

export function filterCatalogResources(
  resources: AccessCatalog["resources"],
  query: string,
) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return resources
  return resources.filter(
    (resource) =>
      resource.label.toLowerCase().includes(normalized) ||
      resource.key.toLowerCase().includes(normalized) ||
      resource.description.toLowerCase().includes(normalized),
  )
}

export function groupCatalogResources(
  groups: AccessCatalog["groups"],
  resources: AccessCatalog["resources"],
) {
  const usableGroups = groups?.length ? groups : [{ key: "all", label: "Recursos" }]
  const known = new Set(usableGroups.map((group) => group.key))
  const result = usableGroups.map((group) => ({
    ...group,
    resources: resources.filter((resource) => resource.group === group.key),
  }))
  const other = resources.filter((resource) => !known.has(resource.group))
  if (other.length) result.push({ key: "other", label: "Otros", resources: other })
  return result.filter((group) => group.resources.length > 0)
}

export function policiesFromSelection(selected: Set<string>): Policy[] {
  return [...selected].map((key) => {
    const [resource, operation] = key.split(":")
    return { resource, operation }
  })
}
