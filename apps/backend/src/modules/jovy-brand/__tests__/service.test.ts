import { MedusaError } from "@medusajs/framework/utils"
import JovyBrandModuleService from "@jovy/modules/jovy-brand/service"

type Logo = { id: string; slug: string; families_linked: boolean }
type FamilyLink = { id: string; logo_id: string; family_id: string }

function createHarness(initialFamilies: FamilyLink[] = []) {
  const families = [...initialFamilies]
  let sequence = 0
  const createdLogos: Record<string, unknown>[] = []
  const updatedLogos: Record<string, unknown>[] = []
  const createdFamilies: Array<Record<string, unknown>> = []
  const deletedFamilies: string[][] = []

  const methods: Record<string, unknown> = {
    listJovyBrandLogos: jest.fn(async () => [{ id: "logo_1", slug: "jovy", families_linked: true }]),
    createJovyBrandLogos: jest.fn(async (data: Record<string, unknown>) => {
      createdLogos.push(data)
      return { id: "logo_new", ...data } as Logo
    }),
    updateJovyBrandLogos: jest.fn(async (data: Record<string, unknown>) => {
      updatedLogos.push(data)
      return { id: String(data.id ?? "logo_1"), ...data } as Logo
    }),
    deleteJovyBrandLogos: jest.fn(async () => undefined),
    listJovyBrandLogoFamilies: jest.fn(async (filters: Record<string, unknown>) =>
      families.filter((row) => filters.logo_id === undefined || row.logo_id === filters.logo_id),
    ),
    createJovyBrandLogoFamilies: jest.fn(async (data: Record<string, unknown> | Record<string, unknown>[]) => {
      const rows = Array.isArray(data) ? data : [data]
      const created = rows.map((row) => ({
        id: `link_${++sequence}`,
        logo_id: String(row.logo_id),
        family_id: String(row.family_id),
      }))
      families.push(...created)
      createdFamilies.push(...rows)
      return created
    }),
    deleteJovyBrandLogoFamilies: jest.fn(async (ids: string | string[]) => {
      const set = new Set(Array.isArray(ids) ? ids : [ids])
      for (let index = families.length - 1; index >= 0; index -= 1) {
        if (set.has(families[index].id)) families.splice(index, 1)
      }
      deletedFamilies.push(Array.isArray(ids) ? ids : [ids])
    }),
  }

  const service = Object.create(JovyBrandModuleService.prototype) as JovyBrandModuleService
  Object.assign(service as unknown as Record<string, unknown>, methods)
  return {
    service,
    methods,
    families,
    createdLogos,
    updatedLogos,
    createdFamilies,
    deletedFamilies,
  }
}

describe("servicio de marca Jovy", () => {
  it("delega lectura, creación, actualización y borrado de logos", async () => {
    const { service, methods, createdLogos, updatedLogos } = createHarness()

    expect(await service.listLogos({ enabled: true }, { take: 10 })).toEqual([
      { id: "logo_1", slug: "jovy", families_linked: true },
    ])
    expect(methods.listJovyBrandLogos).toHaveBeenCalledWith({ enabled: true }, { take: 10 })

    expect(await service.createLogo({ slug: "nuevo" })).toMatchObject({
      id: "logo_new",
      slug: "nuevo",
    })
    expect(createdLogos).toEqual([{ slug: "nuevo" }])

    expect(await service.updateLogo({ id: "logo_1", enabled: false })).toMatchObject({
      id: "logo_1",
      enabled: false,
    })
    expect(updatedLogos).toEqual([{ id: "logo_1", enabled: false }])

    await service.deleteLogo("logo_1")
    expect(methods.deleteJovyBrandLogos).toHaveBeenCalledWith("logo_1")
  })

  it("falla si el módulo no devuelve el logo guardado", async () => {
    const { service } = createHarness()
    ;(service as unknown as Record<string, unknown>).createJovyBrandLogos = jest.fn(async () => [])

    await expect(service.createLogo({ slug: "nuevo" })).rejects.toThrow(MedusaError)
  })

  it("lista vínculos y evita borrados vacíos", async () => {
    const { service, methods, deletedFamilies } = createHarness([
      { id: "link_1", logo_id: "logo_1", family_id: "fam_1" },
    ])

    expect(await service.listLogoFamilies({ logo_id: "logo_1" })).toHaveLength(1)
    await service.deleteLogoFamilies([])
    expect(methods.deleteJovyBrandLogoFamilies).not.toHaveBeenCalled()

    await service.deleteLogoFamilies(["link_1"])
    expect(deletedFamilies).toEqual([["link_1"]])
  })

  it("aplica el diff de familias y marca la relación como vinculada", async () => {
    const { service, families, updatedLogos, deletedFamilies, createdFamilies } = createHarness([
      { id: "link_1", logo_id: "logo_1", family_id: "fam_1" },
      { id: "link_2", logo_id: "logo_1", family_id: "fam_2" },
    ])

    const result = await service.setLogoFamilies("logo_1", ["fam_2", "fam_3", "fam_2"])

    expect(result.map((row) => row.family_id).sort()).toEqual(["fam_2", "fam_3"])
    expect(families).toHaveLength(2)
    expect(deletedFamilies).toEqual([["link_1"]])
    expect(createdFamilies).toEqual([{ logo_id: "logo_1", family_id: "fam_3" }])
    expect(updatedLogos).toEqual([{ id: "logo_1", families_linked: true }])
  })

  it("no reescribe vínculos idénticos pero sigue marcando la relación", async () => {
    const { service, updatedLogos, createdFamilies, deletedFamilies } = createHarness([
      { id: "link_1", logo_id: "logo_1", family_id: "fam_1" },
    ])

    expect(await service.setLogoFamilies("logo_1", ["fam_1"])).toEqual([
      { id: "link_1", logo_id: "logo_1", family_id: "fam_1" },
    ])
    expect(createdFamilies).toEqual([])
    expect(deletedFamilies).toEqual([])
    expect(updatedLogos).toEqual([{ id: "logo_1", families_linked: true }])
  })
})
