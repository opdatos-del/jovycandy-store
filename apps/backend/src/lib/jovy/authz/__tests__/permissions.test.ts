import {
  allowedModules,
  effectivePermissionKeys,
  hasAdminPermissions,
  isGlobalAdmin,
  permissionAllows,
  permissionKey,
  toPermissionSet,
} from "../permissions"

describe("resolución de permisos", () => {
  it("combina roles por unión", () => {
    const allow = toPermissionSet([
      { resource: "jovy_contacts_national", operation: "read" },
      { resource: "jovy_contacts_international", operation: "read" },
    ])
    const deny = new Set<string>()
    expect(permissionAllows(allow, deny, "jovy_contacts_national", "read")).toBe(true)
    expect(permissionAllows(allow, deny, "jovy_contacts_international", "read")).toBe(true)
    expect(permissionAllows(allow, deny, "jovy_contacts_catalogue", "read")).toBe(false)
  })

  it("exige operaciones separadas", () => {
    const allow = toPermissionSet([{ resource: "jovy_logos", operation: "read" }])
    expect(permissionAllows(allow, new Set(), "jovy_logos", "export")).toBe(false)
    expect(permissionAllows(allow, new Set(), "jovy_logos", "delete")).toBe(false)
  })

  it("aplica deny por encima de cualquier concesión", () => {
    const allow = toPermissionSet([{ resource: "*", operation: "*" }])
    const deny = toPermissionSet([{ resource: "jovy_contacts_national", operation: "export" }])
    expect(permissionAllows(allow, deny, "jovy_contacts_national", "export")).toBe(false)
    expect(permissionAllows(allow, deny, "jovy_contacts_national", "read")).toBe(true)
  })

  it("soporta comodines de recurso y operación", () => {
    expect(
      permissionAllows(new Set(["jovy_contacts_national:*"]), new Set(), "jovy_contacts_national", "delete"),
    ).toBe(true)
    expect(
      permissionAllows(new Set(["*:read"]), new Set(), "jovy_dashboard", "read"),
    ).toBe(true)
    expect(permissionKey("jovy_dashboard", "read")).toBe("jovy_dashboard:read")
  })

  it("no anuncia wildcard cuando existe una denegación", () => {
    const allow = toPermissionSet([{ resource: "*", operation: "*" }])
    const deny = toPermissionSet([{ resource: "medusa_users", operation: "manage_settings" }])
    expect(isGlobalAdmin(allow, deny)).toBe(false)
    expect(isGlobalAdmin(allow, new Set())).toBe(true)

    const keys = effectivePermissionKeys(allow, deny)
    expect(keys).not.toContain("*:*")
    expect(keys).not.toContain("medusa_users:manage_settings")
    expect(keys).toContain("medusa_users:read")
    expect(keys).toContain("jovy_contacts_national:export")
  })

  it("mantiene el wildcard solo sin denegaciones", () => {
    const allow = toPermissionSet([{ resource: "*", operation: "*" }])
    expect(effectivePermissionKeys(allow, new Set())).toEqual(["*:*"])
  })

  it("un deny exacto anula un allow exacto", () => {
    const allow = toPermissionSet([{ resource: "medusa_products", operation: "read" }])
    const deny = toPermissionSet([{ resource: "medusa_products", operation: "read" }])
    expect(permissionAllows(allow, deny, "medusa_products", "read")).toBe(false)
  })

  it("exige permisos para cargar el shell del Admin", () => {
    const base = {
      userId: "user_1",
      roles: [] as string[],
      can: () => false,
    }
    expect(hasAdminPermissions({ ...base, permissions: [], wildcard: false })).toBe(false)
    expect(hasAdminPermissions({ ...base, permissions: [], wildcard: true })).toBe(true)
    expect(hasAdminPermissions({ ...base, permissions: ["jovy_dashboard:read"], wildcard: false })).toBe(true)
  })

  it("resume los módulos permitidos con sus operaciones", () => {
    const allow = new Set(["jovy_dashboard:read", "jovy_contacts_national:read"])
    const modules = allowedModules(allow, new Set())
    expect(modules.find((module) => module.key === "jovy_dashboard")).toEqual({
      key: "jovy_dashboard",
      group: "cms",
      label: "Dashboard CMS",
      operations: ["read"],
    })
    expect(modules.some((module) => module.key === "medusa_orders")).toBe(false)
  })
})
