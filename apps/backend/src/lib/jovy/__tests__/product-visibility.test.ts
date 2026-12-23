import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"
import { JOVY_PRODUCT_EDITORIAL_MODULE } from "@jovy/modules/jovy-product-editorial"
import { resolveVisibleProductIds } from "../product-visibility"

type ProductFixture = {
  id: string
  status?: string
  categories?: Array<{ id: string }> | null
  sales_channels?: Array<{ id: string }> | null
}

function setup(input: {
  products: ProductFixture[]
  categories?: Array<{ active?: boolean; coming_soon?: boolean; medusa_category_id?: string | null }>
  editorials?: Array<{ product_id: string; editorial_status: string }>
}) {
  const graph = jest.fn(async () => ({ data: input.products }))
  const catalogue = {
    listCatalogueCategories: jest.fn(async () => input.categories ?? []),
  }
  const editorial = {
    listProductEditorials: jest.fn(async () => input.editorials ?? []),
  }
  const scope = {
    resolve: jest.fn((key: string) => {
      if (key === ContainerRegistrationKeys.QUERY) return { graph }
      if (key === JOVY_CATALOGUE_MODULE) return catalogue
      if (key === JOVY_PRODUCT_EDITORIAL_MODULE) return editorial
      throw new Error(`dependencia inesperada: ${key}`)
    }),
  }
  return { scope, graph, catalogue, editorial }
}

describe("visibilidad de productos para calificaciones", () => {
  it("solo acepta productos publicados del canal, sin restricciones editoriales ni de categoría", async () => {
    const { scope, graph, catalogue, editorial } = setup({
      products: [
        { id: "prod_visible", status: "published", categories: [{ id: "cat_active" }], sales_channels: [{ id: "sc_1" }] },
        { id: "prod_no_categories", status: "published", categories: null, sales_channels: [{ id: "sc_1" }] },
        { id: "prod_draft", status: "draft", sales_channels: [{ id: "sc_1" }] },
        { id: "prod_other_channel", status: "published", sales_channels: [{ id: "sc_2" }] },
        { id: "prod_no_channel", status: "published", sales_channels: [] },
        { id: "prod_soon", status: "published", categories: [{ id: "cat_soon" }], sales_channels: [{ id: "sc_1" }] },
        { id: "prod_inactive", status: "published", categories: [{ id: "cat_inactive" }], sales_channels: [{ id: "sc_1" }] },
        { id: "prod_editorial_published", status: "published", sales_channels: [{ id: "sc_1" }] },
        { id: "prod_editorial_draft", status: "published", sales_channels: [{ id: "sc_1" }] },
        { id: "prod_editorial_archived", status: "published", sales_channels: [{ id: "sc_1" }] },
      ],
      categories: [
        { active: true, coming_soon: true, medusa_category_id: "cat_soon" },
        { active: false, coming_soon: false, medusa_category_id: "cat_inactive" },
        { active: true, coming_soon: false, medusa_category_id: "cat_active" },
      ],
      editorials: [
        { product_id: "prod_editorial_published", editorial_status: "published" },
        { product_id: "prod_editorial_draft", editorial_status: "draft" },
        { product_id: "prod_editorial_archived", editorial_status: "archived" },
      ],
    })
    const ids = [
      "prod_visible",
      "prod_no_categories",
      "prod_draft",
      "prod_other_channel",
      "prod_no_channel",
      "prod_soon",
      "prod_inactive",
      "prod_editorial_published",
      "prod_editorial_draft",
      "prod_editorial_archived",
      "prod_missing",
    ]

    const visible = await resolveVisibleProductIds(scope, ["sc_1"], ids)

    expect([...visible].sort()).toEqual(["prod_editorial_published", "prod_no_categories", "prod_visible"])
    expect(graph).toHaveBeenCalledWith(expect.objectContaining({
      entity: "product",
      filters: { id: ids },
    }))
    expect(catalogue.listCatalogueCategories).toHaveBeenCalledTimes(1)
    expect(editorial.listProductEditorials).toHaveBeenCalledWith({ product_id: ids })
  })

  it("no consulta dependencias cuando no hay ids o canales", async () => {
    const scope = { resolve: jest.fn() }

    await expect(resolveVisibleProductIds(scope, ["sc_1"], [])).resolves.toEqual(new Set())
    await expect(resolveVisibleProductIds(scope, [], ["prod_a"])).resolves.toEqual(new Set())
    expect(scope.resolve).not.toHaveBeenCalled()
  })
})
