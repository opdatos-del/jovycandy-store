import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"

import { filterRestrictedProductRelations, storeSearchRestrictions } from "../filter-restricted-product-relations"
import { filterRestrictedProductVariants } from "../filter-restricted-product-variants"

const BLOCKED_ID = "prod_blocked"
const ALLOWED_ID = "prod_allowed"
const NO_PRODUCT_ID = "__jovy_no_matching_product__"
const JOVY_CHANNEL = "sc_jovy"

type GraphInput = { entity: string; filters?: unknown; pagination?: unknown }
type SetupOptions = {
  blocked?: string[]
  variantResponse?: unknown[]
  failWith?: Error
}

function createResponse() {
  const originalJson = jest.fn((body: unknown) => body)
  const response = { json: originalJson } as unknown as {
    json: (body?: unknown) => unknown
  }
  return { response, originalJson }
}

function setup(options: SetupOptions = {}) {
  const blocked = options.blocked ?? [BLOCKED_ID]
  const graph = jest.fn(async (input: GraphInput) => {
    if (options.failWith && input.entity === "product") throw options.failWith
    if (input.entity === "store") {
      return { data: [{ metadata: { jovy_sales_channel_id: JOVY_CHANNEL } }] }
    }
    if (input.entity === "sales_channel") {
      return { data: [{ id: JOVY_CHANNEL, is_disabled: false }] }
    }
    if (input.entity === "product") {
      return { data: blocked.map((id) => ({ id })) }
    }
    if (input.entity === "product_variant") {
      return { data: options.variantResponse ?? [] }
    }
    throw new Error(`unexpected entity ${input.entity}`)
  })
  const catalogue = {
    listCatalogueCategories: jest.fn().mockResolvedValue([
      { active: false, coming_soon: false, medusa_category_id: "cat_restricted" },
    ]),
  }
  const scope = {
    resolve: (key: string) => {
      if (key === JOVY_CATALOGUE_MODULE) return catalogue
      if (key === ContainerRegistrationKeys.QUERY) return { graph }
      throw new Error("unexpected dependency")
    },
  }
  const next = jest.fn()
  const request = (overrides: {
    channels?: string[]
    params?: Record<string, string>
    filters?: Record<string, unknown>
  } = {}) => ({
    params: overrides.params ?? {},
    filterableFields: overrides.filters ?? {},
    publishable_key_context: { sales_channel_ids: overrides.channels ?? [JOVY_CHANNEL] },
    scope,
  })
  return { graph, next, request }
}

describe("filterRestrictedProductVariants", () => {
  it("no aplica restricciones si la clave no incluye el canal Jovy", async () => {
    const { graph, next, request } = setup()

    await filterRestrictedProductVariants(
      request({ channels: ["sc_other"] }) as never,
      {} as never,
      next,
    )

    expect(graph.mock.calls.some(([input]) => input.entity === "product")).toBe(false)
    expect(next).toHaveBeenCalledWith()
  })

  it("continúa sin filtros cuando no hay productos restringidos", async () => {
    const { next, request } = setup({ blocked: [] })
    const req = request()

    await filterRestrictedProductVariants(req as never, {} as never, next)

    expect(req.filterableFields).toEqual({})
    expect(next).toHaveBeenCalledWith()
  })

  it("oculta una variante individual de producto restringido", async () => {
    const { next, request } = setup({
      variantResponse: [{ id: "var_blocked", product_id: BLOCKED_ID }],
    })
    const req = request({ params: { id: "var_blocked" } })

    await filterRestrictedProductVariants(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.NOT_FOUND,
      message: "No se encontró la variante.",
    }))
  })

  it("permite una variante individual de producto visible", async () => {
    const { next, request } = setup({
      variantResponse: [{ id: "var_allowed", product_id: ALLOWED_ID }],
    })
    const req = request({ params: { id: "var_allowed" } })

    await filterRestrictedProductVariants(req as never, {} as never, next)

    expect(next).toHaveBeenCalledWith()
  })

  it("añade la exclusión global cuando no hay filtro de producto", async () => {
    const { next, request } = setup()
    const req = request()

    await filterRestrictedProductVariants(req as never, {} as never, next)

    expect(req.filterableFields.product_id).toEqual({ $nin: [BLOCKED_ID] })
    expect(next).toHaveBeenCalledWith()
  })

  it("anula la selección de un producto restringido y conserva uno visible", async () => {
    const { next, request } = setup()
    const blockedRequest = request({ filters: { product_id: BLOCKED_ID } })
    const allowedRequest = request({ filters: { product_id: ALLOWED_ID } })

    await filterRestrictedProductVariants(blockedRequest as never, {} as never, next)
    await filterRestrictedProductVariants(allowedRequest as never, {} as never, next)

    expect(blockedRequest.filterableFields.product_id).toBe(NO_PRODUCT_ID)
    expect(allowedRequest.filterableFields.product_id).toBe(ALLOWED_ID)
    expect(next).toHaveBeenCalledWith()
  })

  it("filtra listas de productos permitidos", async () => {
    const { next, request } = setup()
    const mixedRequest = request({ filters: { product_id: [BLOCKED_ID, ALLOWED_ID, "prod_other"] } })
    const allBlockedRequest = request({ filters: { product_id: [BLOCKED_ID] } })

    await filterRestrictedProductVariants(mixedRequest as never, {} as never, next)
    await filterRestrictedProductVariants(allBlockedRequest as never, {} as never, next)

    expect(mixedRequest.filterableFields.product_id).toEqual([ALLOWED_ID, "prod_other"])
    expect(allBlockedRequest.filterableFields.product_id).toEqual([NO_PRODUCT_ID])
  })

  it("conserva operadores y deduplica productos bloqueados", async () => {
    const { next, request } = setup()
    const req = request({ filters: { product_id: { $nin: ["prod_old", BLOCKED_ID] } } })

    await filterRestrictedProductVariants(req as never, {} as never, next)

    expect(req.filterableFields.product_id).toEqual({ $nin: ["prod_old", BLOCKED_ID] })
  })

  it("propaga un MedusaError existente", async () => {
    const failure = new MedusaError(MedusaError.Types.NOT_FOUND, "No existe")
    const { next, request } = setup({ failWith: failure })

    await filterRestrictedProductVariants(request() as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(failure)
  })

  it("convierte errores inesperados en un fallo seguro", async () => {
    const { next, request } = setup({ failWith: new Error("detalle interno") })

    await filterRestrictedProductVariants(request() as never, {} as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.UNEXPECTED_STATE,
      message: "No se pudo validar la visibilidad comercial.",
    }))
  })
})

describe("filterRestrictedProductRelations", () => {
  it("elimina productos restringidos de relaciones públicas", async () => {
    const { next, request } = setup()
    const { response } = createResponse()

    await filterRestrictedProductRelations(request() as never, response as never, next)
    const result = response.json({
      products: [{ id: BLOCKED_ID }, { id: ALLOWED_ID }],
      categories: [{ id: "cat_1", products: [{ id: BLOCKED_ID }] }],
    }) as {
      products: Array<{ id: string }>
      categories: Array<{ products: Array<{ id: string }> }>
    }

    expect(result.products).toEqual([{ id: ALLOWED_ID }])
    expect(result.categories[0].products).toEqual([])
    expect(next).toHaveBeenCalledWith()
  })

  it("no toca relaciones fuera del canal Jovy", async () => {
    const { graph, next, request } = setup()
    const { response } = createResponse()
    const body = { products: [{ id: BLOCKED_ID }] }

    await filterRestrictedProductRelations(
      request({ channels: ["sc_other"] }) as never,
      response as never,
      next,
    )

    expect(response.json(body)).toBe(body)
    expect(graph.mock.calls.some(([input]) => input.entity === "product")).toBe(false)
    expect(next).toHaveBeenCalledWith()
  })

  it("falla de forma segura si no puede resolver la visibilidad", async () => {
    const { next, request } = setup({ failWith: new Error("detalle interno") })

    await filterRestrictedProductRelations(request() as never, createResponse().response as never, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      type: MedusaError.Types.UNEXPECTED_STATE,
      message: "No se pudo validar la visibilidad comercial.",
    }))
  })
})

describe("storeSearchRestrictions", () => {
  it("excluye productos restringidos solo en el canal Jovy", async () => {
    const { request } = setup()

    expect(await storeSearchRestrictions(request() as never)).toEqual({
      id: { $nin: [BLOCKED_ID] },
    })
    expect(await storeSearchRestrictions(request({ channels: ["sc_other"] }) as never)).toEqual({})
  })

  it("no agrega filtro si no hay productos restringidos", async () => {
    const { request } = setup({ blocked: [] })

    expect(await storeSearchRestrictions(request() as never)).toEqual({})
  })
})
