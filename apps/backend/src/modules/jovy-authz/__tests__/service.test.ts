import type { Context } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { SYSTEM_ROLE_TEMPLATES } from "@jovy/lib/jovy/authz/catalog"
import JovyAuthzModuleService from "@jovy/modules/jovy-authz/service"

type RoleRow = {
  id: string
  code: string
  name: string
  description: string | null
  is_system: boolean
}

type PolicyRow = { id: string; role_id: string; resource: string; operation: string }
type AssignmentRow = { id: string; user_id: string; role_id: string }
type UserPolicyRow = {
  id: string
  user_id: string
  resource: string
  operation: string
  effect: "allow" | "deny"
}
type AuditRow = {
  actor_id: string | null
  action: string
  target_type: string
  target_id: string
  metadata: Record<string, unknown> | null
}

function matches(row: object, filters: Record<string, unknown>) {
  const record = row as Record<string, unknown>
  return Object.entries(filters).every(([key, value]) =>
    Array.isArray(value) ? value.includes(record[key]) : record[key] === value,
  )
}

function listBy<T extends object>(rows: T[], filters: Record<string, unknown> = {}) {
  return rows.filter((row) => matches(row, filters))
}

function createHarness() {
  const store = {
    roles: [] as RoleRow[],
    policies: [] as PolicyRow[],
    assignments: [] as AssignmentRow[],
    userPolicies: [] as UserPolicyRow[],
    audits: [] as AuditRow[],
  }
  let sequence = 0
  const nextId = (prefix: string) => `${prefix}_${++sequence}`

  const asRows = <T extends object>(data: T | T[]) => (Array.isArray(data) ? data : [data])
  const asIdSet = (ids: string | string[]) => new Set(Array.isArray(ids) ? ids : [ids])

  const methods: Record<string, (...args: never[]) => unknown> = {
    listJovyAuthzRoles: ((filters: Record<string, unknown> = {}) =>
      listBy(store.roles, filters)) as never,
    createJovyAuthzRoles: ((data: Omit<RoleRow, "id">) => {
      const role = { id: nextId("role"), ...data }
      store.roles.push(role)
      return role
    }) as never,
    retrieveJovyAuthzRole: ((id: string) => {
      const role = store.roles.find((item) => item.id === id)
      if (!role) throw new MedusaError(MedusaError.Types.NOT_FOUND, "role not found")
      return role
    }) as never,
    updateJovyAuthzRoles: ((data: Partial<RoleRow> & { id: string }) => {
      const role = store.roles.find((item) => item.id === data.id)
      if (!role) throw new MedusaError(MedusaError.Types.NOT_FOUND, "role not found")
      Object.assign(role, data)
      return role
    }) as never,
    deleteJovyAuthzRoles: ((id: string) => {
      store.roles = store.roles.filter((item) => item.id !== id)
    }) as never,
    listJovyAuthzPolicies: ((filters: Record<string, unknown> = {}) =>
      listBy(store.policies, filters)) as never,
    createJovyAuthzPolicies: ((data: Omit<PolicyRow, "id"> | Array<Omit<PolicyRow, "id">>) => {
      const created = asRows(data).map((row) => ({ id: nextId("pol"), ...row }))
      store.policies.push(...created)
      return created
    }) as never,
    deleteJovyAuthzPolicies: ((ids: string | string[]) => {
      const set = asIdSet(ids)
      store.policies = store.policies.filter((item) => !set.has(item.id))
    }) as never,
    listJovyAuthzAssignments: ((filters: Record<string, unknown> = {}) =>
      listBy(store.assignments, filters)) as never,
    createJovyAuthzAssignments: ((
      data: Omit<AssignmentRow, "id"> | Array<Omit<AssignmentRow, "id">>,
    ) => {
      const created = asRows(data).map((row) => ({ id: nextId("asg"), ...row }))
      store.assignments.push(...created)
      return created
    }) as never,
    deleteJovyAuthzAssignments: ((ids: string | string[]) => {
      const set = asIdSet(ids)
      store.assignments = store.assignments.filter((item) => !set.has(item.id))
    }) as never,
    listJovyAuthzUserPolicies: ((filters: Record<string, unknown> = {}) =>
      listBy(store.userPolicies, filters)) as never,
    createJovyAuthzUserPolicies: ((
      data: Omit<UserPolicyRow, "id"> | Array<Omit<UserPolicyRow, "id">>,
    ) => {
      const created = asRows(data).map((row) => ({ id: nextId("usp"), ...row }))
      store.userPolicies.push(...created)
      return created
    }) as never,
    deleteJovyAuthzUserPolicies: ((ids: string | string[]) => {
      const set = asIdSet(ids)
      store.userPolicies = store.userPolicies.filter((item) => !set.has(item.id))
    }) as never,
    createJovyAuthzAuditLogs: ((data: Omit<AuditRow, "id">) => {
      store.audits.push({ ...data })
      return data
    }) as never,
  }

  const service = Object.create(JovyAuthzModuleService.prototype) as JovyAuthzModuleService
  Object.assign(service as unknown as Record<string, unknown>, methods)
  const context = {
    manager: { id: "manager" },
    transactionManager: { id: "tx" },
  } as unknown as Context

  return { service, store, context }
}

function lastAudit(store: { audits: AuditRow[] }) {
  return store.audits[store.audits.length - 1]
}

describe("servicio de autorización Jovy", () => {
  it("siembra los roles del sistema una sola vez", async () => {
    const { service, store, context } = createHarness()

    await service.ensureSystemRoles(context)
    const firstRoleCount = store.roles.length
    const firstPolicyCount = store.policies.length
    await service.ensureSystemRoles(context)

    expect(store.roles).toHaveLength(firstRoleCount)
    expect(store.policies).toHaveLength(firstPolicyCount)
    expect(firstRoleCount).toBe(SYSTEM_ROLE_TEMPLATES.length)
    expect(
      firstPolicyCount,
    ).toBe(SYSTEM_ROLE_TEMPLATES.reduce((total, role) => total + role.policies.length, 0))
  })

  it("tolera que otro proceso cree el rol durante la siembra", async () => {
    const { service, store, context } = createHarness()
    const originalCreate = store.roles
    let failedOnce = false
    const serviceRecord = service as unknown as Record<string, (...args: never[]) => unknown>
    serviceRecord.createJovyAuthzRoles = ((data: Omit<RoleRow, "id">) => {
      if (!failedOnce) {
        failedOnce = true
        originalCreate.push({ id: "role_concurrent", ...data })
        throw new Error("duplicate")
      }
      const role = { id: `role_${originalCreate.length + 1}`, ...data }
      originalCreate.push(role)
      return role
    }) as never

    await service.ensureSystemRoles(context)

    expect(store.roles.filter((role) => role.code === SYSTEM_ROLE_TEMPLATES[0].code)).toHaveLength(1)
  })

  it("crea roles personalizados validando código y políticas", async () => {
    const { service, store, context } = createHarness()

    await expect(
      service.createCustomRole(
        { code: "Mal Codigo", name: "Rol", policies: [] },
        "actor_1",
        context,
      ),
    ).rejects.toThrow(MedusaError)

    await expect(
      service.createCustomRole(
        { code: "rol_validado", name: "Rol", policies: [{ resource: "desconocido", operation: "read" }] },
        "actor_1",
        context,
      ),
    ).rejects.toThrow(/Recurso desconocido/)

    await expect(
      service.createCustomRole(
        { code: "rol_validado", name: "Rol", policies: [{ resource: "jovy_dashboard", operation: "delete" }] },
        "actor_1",
        context,
      ),
    ).rejects.toThrow(/Operación no válida/)

    const role = await service.createCustomRole(
      {
        code: "rol_valido",
        name: "  Rol válido  ",
        description: "  descripción  ",
        policies: [{ resource: "jovy_dashboard", operation: "read" }],
      },
      "actor_1",
      context,
    )

    expect(role.name).toBe("Rol válido")
    expect(role.description).toBe("descripción")
    expect(role.is_system).toBe(false)
    expect(store.policies.filter((policy) => policy.role_id === role.id)).toHaveLength(1)
    expect(lastAudit(store)).toMatchObject({
      actor_id: "actor_1",
      action: "role_create",
      target_id: role.id,
    })

    await expect(
      service.createCustomRole(
        { code: "rol_valido", name: "Duplicado", policies: [] },
        null,
        context,
      ),
    ).rejects.toThrow(/ya existe/)
  })

  it("actualiza metadatos y registra auditoría", async () => {
    const { service, store, context } = createHarness()
    const role = await service.createCustomRole(
      { code: "rol_meta", name: "Antes", description: "vigente", policies: [] },
      null,
      context,
    )

    await service.updateRoleMeta(
      role.id,
      { name: "  Después  ", description: "   " },
      "actor_2",
      context,
    )

    expect(store.roles.find((item) => item.id === role.id)).toMatchObject({
      name: "Después",
      description: null,
    })
    expect(lastAudit(store)).toMatchObject({
      action: "role_update",
      actor_id: "actor_2",
      metadata: { code: "rol_meta", fields: ["name", "description"] },
    })
  })

  it("reemplaza políticas, deduplica y protege roles del sistema", async () => {
    const { service, store, context } = createHarness()
    const role = await service.createCustomRole(
      {
        code: "rol_politicas",
        name: "Políticas",
        policies: [{ resource: "jovy_dashboard", operation: "read" }],
      },
      null,
      context,
    )

    await service.replaceRolePolicies(
      role.id,
      [
        { resource: "jovy_dashboard", operation: "read" },
        { resource: "jovy_dashboard", operation: "read" },
        { resource: "jovy_launches", operation: "read" },
      ],
      "actor_3",
      context,
    )

    const saved = store.policies.filter((policy) => policy.role_id === role.id)
    expect(saved).toHaveLength(2)
    expect(lastAudit(store)).toMatchObject({
      action: "policies_replace",
      metadata: {
        code: "rol_politicas",
        policies: ["jovy_dashboard:read", "jovy_launches:read"],
      },
    })

    await service.ensureSystemRoles(context)
    const system = store.roles.find((item) => item.code === "cms_viewer")
    expect(system).toBeDefined()
    await expect(
      service.replaceRolePolicies(system!.id, [], null, context),
    ).rejects.toThrow(/no se editan/)
  })

  it("restaura plantillas y permite el comodín solo a superadmin", async () => {
    const { service, store, context } = createHarness()
    await service.ensureSystemRoles(context)
    const superadmin = store.roles.find((role) => role.code === "superadmin")!
    const viewer = store.roles.find((role) => role.code === "cms_viewer")!
    store.policies = store.policies.filter((policy) => policy.role_id !== superadmin.id)

    await service.restoreSystemRoleTemplate(superadmin.id, "actor_4", context)
    expect(
      store.policies.some(
        (policy) =>
          policy.role_id === superadmin.id &&
          policy.resource === "*" &&
          policy.operation === "*",
      ),
    ).toBe(true)
    expect(lastAudit(store)).toMatchObject({ action: "role_restore" })

    const custom = await service.createCustomRole(
      { code: "rol_custom", name: "Custom", policies: [] },
      null,
      context,
    )
    await expect(
      service.restoreSystemRoleTemplate(custom.id, null, context),
    ).rejects.toThrow(/Solo los roles del sistema/)

    store.roles.push({
      id: "role_huerfano",
      code: "sin_plantilla",
      name: "Sin plantilla",
      description: null,
      is_system: true,
    })
    await expect(
      service.restoreSystemRoleTemplate("role_huerfano", null, context),
    ).rejects.toThrow(/No hay plantilla/)
    expect(viewer.is_system).toBe(true)
  })

  it("elimina roles personalizados solo si están libres", async () => {
    const { service, store, context } = createHarness()
    await service.ensureSystemRoles(context)
    const system = store.roles.find((role) => role.code === "cms_viewer")!
    await expect(service.deleteCustomRole(system.id, null, context)).rejects.toThrow(
      /no se eliminan/,
    )

    const role = await service.createCustomRole(
      {
        code: "rol_borrar",
        name: "Borrar",
        policies: [{ resource: "jovy_dashboard", operation: "read" }],
      },
      null,
      context,
    )
    await service.replaceUserAccess("user_assigned", [role.id], [], null, context)
    await expect(service.deleteCustomRole(role.id, null, context)).rejects.toThrow(
      /usuarios asignados/,
    )

    await service.replaceUserAccess("user_assigned", [], [], null, context)
    await service.deleteCustomRole(role.id, "actor_5", context)

    expect(store.roles.some((item) => item.id === role.id)).toBe(false)
    expect(store.policies.some((item) => item.role_id === role.id)).toBe(false)
    expect(lastAudit(store)).toMatchObject({
      action: "role_delete",
      actor_id: "actor_5",
    })
  })

  it("expone accesos directos y resuelve permisos efectivos", async () => {
    const { service, context, store } = createHarness()
    const role = await service.createCustomRole(
      {
        code: "rol_efectivo",
        name: "Efectivo",
        policies: [
          { resource: "jovy_dashboard", operation: "read" },
          { resource: "jovy_launches", operation: "read" },
        ],
      },
      null,
      context,
    )
    await service.replaceUserAccess(
      "user_1",
      [role.id],
      [
        { resource: "jovy_dashboard", operation: "read", effect: "deny" },
        { resource: "jovy_catalogue", operation: "read", effect: "allow" },
      ],
      null,
      context,
    )

    const access = await service.getUserAccess("user_1")
    expect(access.role_ids).toEqual([role.id])
    expect(access.policies).toEqual([
      { resource: "jovy_dashboard", operation: "read", effect: "deny" },
      { resource: "jovy_catalogue", operation: "read", effect: "allow" },
    ])

    const effective = await service.resolveEffectivePermissions("user_1")
    expect(effective.roles).toEqual(["rol_efectivo"])
    expect(effective.allow.has("jovy_launches:read")).toBe(true)
    expect(effective.allow.has("jovy_catalogue:read")).toBe(true)
    expect(effective.deny.has("jovy_dashboard:read")).toBe(true)
    expect(lastAudit(store)).toMatchObject({
      action: "user_access_replace",
      metadata: {
        role_ids: [role.id],
        policies: ["jovy_dashboard:read:deny", "jovy_catalogue:read:allow"],
      },
    })
  })

  it("conserva políticas directas cuando no se envían y las borra con arreglo vacío", async () => {
    const { service, store, context } = createHarness()
    const role = await service.createCustomRole(
      { code: "rol_conservar", name: "Conservar", policies: [] },
      null,
      context,
    )
    const deny = {
      resource: "jovy_contacts_national",
      operation: "export",
      effect: "deny" as const,
    }

    await service.replaceUserAccess("user_keep", [role.id], [deny], null, context)
    await service.replaceUserAccess("user_keep", [role.id], undefined, null, context)
    expect(store.userPolicies.filter((policy) => policy.user_id === "user_keep")).toHaveLength(1)
    expect(lastAudit(store)).toMatchObject({
      metadata: { policies_preserved: true, role_ids: [role.id] },
    })

    await service.replaceUserAccess("user_keep", [role.id], [], null, context)
    expect(store.userPolicies.filter((policy) => policy.user_id === "user_keep")).toHaveLength(0)
  })

  it("valida roles y protege al último superadministrador", async () => {
    const { service, store, context } = createHarness()
    await expect(
      service.replaceUserAccess("user_x", ["rol_inexistente"], [], null, context),
    ).rejects.toThrow(/no existe/)
    await expect(
      service.replaceUserAccess(
        "user_x",
        [],
        [{ resource: "desconocido", operation: "read", effect: "allow" }],
        null,
        context,
      ),
    ).rejects.toThrow(/Recurso desconocido/)

    await service.ensureSystemRoles(context)
    const superadmin = store.roles.find((role) => role.code === "superadmin")!
    await service.replaceUserAccess("user_a", [superadmin.id], [], null, context)
    await expect(
      service.replaceUserAccess("user_a", [], [], null, context),
    ).rejects.toThrow(/último Superadministrador/)

    await service.replaceUserAccess("user_b", [superadmin.id], [], null, context)
    await service.replaceUserAccess("user_a", [], [], null, context)
    expect(store.assignments.some((item) => item.user_id === "user_a")).toBe(false)
    expect(store.assignments.some((item) => item.user_id === "user_b")).toBe(true)
  })

  it("bootstrap exige rol, es idempotente y respeta el modo", async () => {
    const { service, store, context } = createHarness()
    await expect(
      service.assignBootstrapSuperadmin({ userId: "user_boot", mode: "bootstrap" }, context),
    ).rejects.toThrow(/No existe el rol superadmin/)

    await service.ensureSystemRoles(context)
    expect(
      await service.assignBootstrapSuperadmin({ userId: "user_boot", mode: "bootstrap" }, context),
    ).toBe("created")
    expect(lastAudit(store)).toMatchObject({
      action: "bootstrap",
      target_id: "user_boot",
      metadata: { role: "superadmin", mode: "bootstrap" },
    })

    const auditCount = store.audits.length
    expect(
      await service.assignBootstrapSuperadmin({ userId: "user_boot", mode: "bootstrap" }, context),
    ).toBe("already")
    expect(store.audits).toHaveLength(auditCount)

    await expect(
      service.assignBootstrapSuperadmin({ userId: "user_other", mode: "bootstrap" }, context),
    ).rejects.toThrow(/ya tiene un Superadministrador/)
    expect(
      await service.assignBootstrapSuperadmin({ userId: "user_other", mode: "recovery" }, context),
    ).toBe("created")
  })

  it("lista roles con sus políticas agrupadas", async () => {
    const { service, store, context } = createHarness()
    await service.ensureSystemRoles(context)
    const role = await service.createCustomRole(
      {
        code: "rol_listado",
        name: "Listado",
        policies: [{ resource: "jovy_dashboard", operation: "read" }],
      },
      null,
      context,
    )

    const roles = await service.listRolesWithPolicies()
    const listed = roles.find((item) => item.id === role.id)
    expect(listed).toMatchObject({
      code: "rol_listado",
      description: null,
      is_system: false,
      policies: [{ resource: "jovy_dashboard", operation: "read" }],
    })
    expect(roles.find((item) => item.code === "superadmin")?.policies).toEqual([
      { resource: "*", operation: "*" },
    ])
  })
})
