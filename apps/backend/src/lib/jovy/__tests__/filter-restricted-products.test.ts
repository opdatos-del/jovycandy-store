import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { filterRestrictedProducts } from "../../../api/middlewares/filter-restricted-products"
import { JOVY_CATALOGUE_MODULE } from "../../../modules/jovy-catalogue"

describe("filtro de productos restringidos", () => {
  const setup = (id?: unknown) => {
    const graph = jest.fn().mockImplementation(async ({ entity }: { entity: string }) => {
      if (entity === "store") return { data: [{ metadata: { jovy_sales_channel_id: "sc_jovy" } }] }
      if (entity === "sales_channel") return { data: [{ id: "sc_jovy", is_disabled: false }] }
      return { data: [{ id: "blocked" }] }
    })
    const catalogue = {
      listCatalogueCategories: jest.fn().mockResolvedValue([
        { active: true, coming_soon: true, medusa_category_id: "cat_restricted" },
      ]),
    }
    const filters: Record<string, unknown> = id === undefined ? {} : { id }
    const req = {
      filterableFields: filters,
      publishable_key_context: { sales_channel_ids: ["sc_jovy"] },
      scope: {
        resolve: (key: string) => {
          if (key === JOVY_CATALOGUE_MODULE) return catalogue
          if (key === ContainerRegistrationKeys.QUERY) return { graph }
          throw new Error("unexpected dependency")
        },
      },
    }
    const next = jest.fn()
    return { req, filters, graph, catalogue, next }
  }

  it("limita la consulta de bloqueados a los IDs solicitados", async () => {
    const { req, filters, graph, next } = setup(["blocked", "allowed"])
    await filterRestrictedProducts(req as never, {} as never, next)
    expect(graph).toHaveBeenCalledWith(expect.objectContaining({
      filters: { id: ["blocked", "allowed"], categories: { id: ["cat_restricted"] } },
    }))
    expect(filters.id).toEqual(["allowed"])
    expect(next).toHaveBeenCalledWith()
  })

  it("no convierte una selección vacía en una consulta global", async () => {
    const { req, filters, graph, next } = setup([])
    await filterRestrictedProducts(req as never, {} as never, next)
    expect(graph.mock.calls.some(([input]) => input.entity === "product")).toBe(false)
    expect(filters.id).toEqual(["__jovy_no_matching_product__"])
    expect(next).toHaveBeenCalledWith()
  })

  it("falla de forma segura cuando falla la consulta", async () => {
    const { req, graph, next } = setup("blocked")
    graph.mockRejectedValue(new Error("detalle interno"))
    await filterRestrictedProducts(req as never, {} as never, next)
    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      message: "No se pudo validar la visibilidad comercial.",
    }))
  })

  it("conserva la exclusión global cuando no hay filtro por ID", async () => {
    const { req, filters, graph, next } = setup()
    await filterRestrictedProducts(req as never, {} as never, next)
    expect(graph).toHaveBeenCalledWith(expect.objectContaining({
      filters: { categories: { id: ["cat_restricted"] } },
    }))
    expect(filters.id).toEqual({ $nin: ["blocked"] })
    expect(next).toHaveBeenCalledWith()
  })
})
