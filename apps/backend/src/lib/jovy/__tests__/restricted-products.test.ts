import {
  resolveRestrictedProductIds,
  sanitizeRestrictedProductRelations,
} from "../restricted-products"

describe("restricciones de productos en relaciones públicas", () => {
  it("elimina productos restringidos de colecciones y categorías anidadas", () => {
    const body = {
      collections: [{
        id: "pcol_1",
        products: [{ id: "prod_blocked" }, { id: "prod_ok" }],
      }],
      product_categories: [{
        id: "pcat_1",
        products: [{ id: "prod_blocked" }],
        category_children: [{ id: "pcat_2", products: [{ id: "prod_blocked" }, { id: "prod_ok" }] }],
      }],
      product_tags: [{ id: "ptag_1", products: [{ id: "prod_blocked" }] }],
    }

    const sanitized = sanitizeRestrictedProductRelations(body, new Set(["prod_blocked"]))

    expect(sanitized.collections[0].products).toEqual([{ id: "prod_ok" }])
    expect(sanitized.product_categories[0].products).toEqual([])
    expect(sanitized.product_categories[0].category_children[0].products).toEqual([{ id: "prod_ok" }])
    expect(sanitized.product_tags[0].products).toEqual([])
  })

  it("no altera la respuesta cuando no hay productos bloqueados", () => {
    const body = { collections: [{ id: "pcol_1", products: [{ id: "prod_1" }] }] }
    expect(sanitizeRestrictedProductRelations(body, new Set())).toBe(body)
  })

  it("resuelve IDs por enlaces explícitos de categoría y pagina hasta agotar", async () => {
    const page = (size: number) => ({
      data: Array.from({ length: size }, (_, index) => ({ id: `prod_${index}` })),
    })
    const graph = jest.fn()
      .mockResolvedValueOnce(page(500))
      .mockResolvedValueOnce({ data: [{ id: "prod_last" }] })
    const catalogue = {
      listCatalogueCategories: jest.fn().mockResolvedValue([
        { active: true, coming_soon: true, medusa_category_id: "pcat_restricted" },
        { active: true, coming_soon: false, medusa_category_id: "pcat_ok" },
        { active: false, coming_soon: false, medusa_category_id: null },
      ]),
    }

    const ids = await resolveRestrictedProductIds({ graph } as never, catalogue as never)

    expect(ids).toHaveLength(501)
    expect(graph).toHaveBeenCalledTimes(2)
    expect(graph.mock.calls[0][0].filters.categories.id).toEqual(["pcat_restricted"])
    expect(graph.mock.calls[1][0].pagination.skip).toBe(500)
  })

  it("no consulta productos si no hay categorías restringidas enlazadas", async () => {
    const graph = jest.fn()
    const catalogue = {
      listCatalogueCategories: jest.fn().mockResolvedValue([
        { active: true, coming_soon: false, medusa_category_id: "pcat_ok" },
      ]),
    }

    await expect(resolveRestrictedProductIds({ graph } as never, catalogue as never)).resolves.toEqual([])
    expect(graph).not.toHaveBeenCalled()
  })
})
