import { AUTHZ_RESOURCES, SYSTEM_ROLE_TEMPLATES } from "../catalog"

function roleKeys(code: string) {
  const role = SYSTEM_ROLE_TEMPLATES.find((template) => template.code === code)
  return new Set((role?.policies ?? []).map((policy) => `${policy.resource}:${policy.operation}`))
}

describe("recurso jovy_ratings", () => {
  it("declara solo lectura y eliminación en el grupo comercio", () => {
    const resource = AUTHZ_RESOURCES.find((item) => item.key === "jovy_ratings")
    expect(resource).toMatchObject({ group: "commerce" })
    expect(resource?.operations).toEqual(["read", "delete"])
  })

  it("asigna read/delete al admin y solo read al resto de roles CMS y productos", () => {
    expect(roleKeys("superadmin").has("*:*")).toBe(true)

    const admin = roleKeys("cms_admin")
    expect(admin.has("jovy_ratings:read")).toBe(true)
    expect(admin.has("jovy_ratings:delete")).toBe(true)

    for (const code of ["cms_editor", "cms_viewer", "product_manager", "product_viewer"]) {
      const keys = roleKeys(code)
      expect(keys.has("jovy_ratings:read")).toBe(true)
      expect(keys.has("jovy_ratings:delete")).toBe(false)
    }
  })
})
