import path from "node:path"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ApiKeyType, ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

import { adminHeaders, createAdminSession, createUserSession, storeHeaders } from "./utils"

jest.setTimeout(120_000)

/**
 * Prueba HTTP de calificaciones: resúmenes públicos, lectura propia, upsert,
 * cambio, borrado lógico y aislamiento entre clientes. Usa solo productos y
 * clientes DEMO de la base efímera.
 */
medusaIntegrationTestRunner({
  cwd: path.join(__dirname, "..", ".."),
  dbName: "medusa-jovy-http-product-ratings",
  testSuite: ({ api, getContainer }) => {
    let publishableApiKey: string
    let visibleProductId: string
    let hiddenProductId: string
    let customerOneToken: string
    let customerTwoToken: string
    let adminToken: string
    let viewerToken: string
    let noRoleToken: string

    const unique = Date.now()
    const customerOneEmail = `ratings.one.${unique}@jovy.test`
    const customerTwoEmail = `ratings.two.${unique}@jovy.test`

    beforeAll(async () => {
      const container = getContainer()
      const salesChannelModule = container.resolve(Modules.SALES_CHANNEL) as unknown as {
        createSalesChannels: (input: { name: string }) => Promise<{ id: string }>
      }
      const channel = await salesChannelModule.createSalesChannels({
        name: `DEMO Ratings ${unique}`,
      })
      const apiKeyModule = container.resolve(Modules.API_KEY) as unknown as {
        createApiKeys: (input: Record<string, unknown>) => Promise<{ id: string; token: string }>
      }
      const apiKey = await apiKeyModule.createApiKeys({
        title: `DEMO Ratings Key ${unique}`,
        type: ApiKeyType.PUBLISHABLE,
        created_by: "integration-test",
      })
      publishableApiKey = apiKey.token

      const link = container.resolve(ContainerRegistrationKeys.LINK) as unknown as {
        create: (payload: Record<string, unknown>) => Promise<unknown>
      }
      await link.create({
        [Modules.API_KEY]: { publishable_key_id: apiKey.id },
        [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
      })

      const productModule = container.resolve(Modules.PRODUCT) as unknown as {
        createProducts: (input: Record<string, unknown>) => Promise<{ id: string }>
      }
      const visibleProduct = await productModule.createProducts({
        title: "DEMO Ratings Visible",
        handle: `demo-ratings-visible-${unique}`,
        status: "published",
        thumbnail: "https://example.test/ratings-visible.png",
      })
      visibleProductId = visibleProduct.id

      const hiddenProduct = await productModule.createProducts({
        title: "DEMO Ratings Hidden",
        handle: `demo-ratings-hidden-${unique}`,
        status: "published",
        thumbnail: "https://example.test/ratings-hidden.png",
      })
      hiddenProductId = hiddenProduct.id

      await link.create({
        [Modules.PRODUCT]: { product_id: visibleProductId },
        [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
      })

      const auth = container.resolve(Modules.AUTH) as unknown as {
        register: (
          provider: string,
          input: { body: { email: string; password: string }; protocol: string },
        ) => Promise<{ authIdentity?: { id: string } }>
        updateAuthIdentities: (input: {
          id: string
          app_metadata: Record<string, unknown>
        }) => Promise<unknown>
        createAuthVerifications: (input: Record<string, unknown>) => Promise<unknown>
      }
      const customers = container.resolve(Modules.CUSTOMER) as unknown as {
        createCustomers: (input: {
          email: string
          first_name: string
          last_name: string
        }) => Promise<{ id: string }>
      }

      const createCustomerSession = async (email: string) => {
        const password = "Ratings-Test-1234"
        const registration = await auth.register("emailpass", {
          body: { email, password },
          protocol: "https",
        })
        const authIdentityId = registration.authIdentity?.id
        if (!authIdentityId) throw new Error("No se pudo registrar la identidad de prueba.")
        const customer = await customers.createCustomers({
          email,
          first_name: "Demo",
          last_name: "Rating",
        })
        await auth.updateAuthIdentities({
          id: authIdentityId,
          app_metadata: { customer_id: customer.id },
        })
        await auth.createAuthVerifications({
          auth_identity_id: authIdentityId,
          entity_id: email,
          entity_type: "email",
          code_provider: "token",
          requested_at: new Date(),
          verified_at: new Date(),
        })
        const login = await api.post("/auth/customer/emailpass", { email, password })
        if (!login.data?.token) throw new Error("No se pudo iniciar sesión de cliente de prueba.")
        return login.data.token as string
      }

      customerOneToken = await createCustomerSession(customerOneEmail)
      customerTwoToken = await createCustomerSession(customerTwoEmail)
      adminToken = await createAdminSession(container, api)

      const viewerSession = await createUserSession(
        container,
        api,
        `ratings.viewer.${unique}@jovy.test`,
        "Ratings-Viewer-1234",
      )
      viewerToken = viewerSession.token
      const noRoleSession = await createUserSession(
        container,
        api,
        `ratings.norole.${unique}@jovy.test`,
        "Ratings-NoRole-1234",
      )
      noRoleToken = noRoleSession.token

      const roles = await api.get("/admin/jovy/authz/roles", {
        headers: adminHeaders(adminToken),
        validateStatus: () => true,
      })
      const viewerRole = roles.data?.roles?.find(
        (role: { code: string }) => role.code === "cms_viewer",
      )
      if (!viewerRole) throw new Error("No se encontró el rol cms_viewer de prueba.")
      const assigned = await api.put(
        `/admin/jovy/authz/users/${viewerSession.user.id}`,
        { role_ids: [viewerRole.id], policies: [] },
        { headers: adminHeaders(adminToken), validateStatus: () => true },
      )
      if (assigned.status !== 200) {
        throw new Error(`No se pudo asignar cms_viewer al usuario de prueba (${assigned.status}).`)
      }
    })

    const storeConfig = (token?: string) => ({
      headers: {
        ...storeHeaders(publishableApiKey),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      validateStatus: () => true,
    })
    const adminConfig = () => ({
      headers: adminHeaders(adminToken),
      validateStatus: () => true,
    })

    const getSummaries = (ids: string) =>
      api.get(`/store/jovy/product-ratings?product_ids=${ids}`, storeConfig())
    const getMine = (productId: string, token: string) =>
      api.get(`/store/jovy/product-ratings/me?product_id=${productId}`, storeConfig(token))
    const rate = (productId: string, rating: unknown, token: string) =>
      api.post(
        "/store/jovy/product-ratings",
        { action: "rate", product_id: productId, rating },
        storeConfig(token),
      )
    const clear = (productId: string, token: string) =>
      api.post(
        "/store/jovy/product-ratings",
        { action: "clear", product_id: productId },
        storeConfig(token),
      )

    it("el invitado consulta resúmenes pero no puede leer ni mutar su calificación", async () => {
      const summaries = await getSummaries(`${visibleProductId},${hiddenProductId}`)
      expect(summaries.status).toBe(200)
      expect(summaries.data).toEqual({
        summaries: [
          {
            product_id: visibleProductId,
            average: null,
            count: 0,
            distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
          },
        ],
      })

      const guestPost = await api.post(
        "/store/jovy/product-ratings",
        { action: "rate", product_id: visibleProductId, rating: 5 },
        storeConfig(),
      )
      expect(guestPost.status).toBe(401)

      const guestMine = await api.get(
        `/store/jovy/product-ratings/me?product_id=${visibleProductId}`,
        storeConfig(),
      )
      expect(guestMine.status).toBe(401)
    })

    it("el cliente califica, cambia, quita y vuelve a calificar su producto", async () => {
      const first = await rate(visibleProductId, 4, customerOneToken)
      expect(first.status).toBe(200)
      expect(first.data).toEqual({
        rating: { product_id: visibleProductId, value: 4 },
        summary: { product_id: visibleProductId, average: 4, count: 1 },
      })

      const mine = await getMine(visibleProductId, customerOneToken)
      expect(mine.status).toBe(200)
      expect(mine.data).toEqual({ product_id: visibleProductId, rating: 4 })

      const changed = await rate(visibleProductId, 2, customerOneToken)
      expect(changed.data).toEqual({
        rating: { product_id: visibleProductId, value: 2 },
        summary: { product_id: visibleProductId, average: 2, count: 1 },
      })

      const summaries = await getSummaries(visibleProductId)
      expect(summaries.data).toEqual({
        summaries: [
          {
            product_id: visibleProductId,
            average: 2,
            count: 1,
            distribution: { "1": 0, "2": 1, "3": 0, "4": 0, "5": 0 },
          },
        ],
      })

      const cleared = await clear(visibleProductId, customerOneToken)
      expect(cleared.status).toBe(200)
      expect(cleared.data).toEqual({
        rating: null,
        summary: { product_id: visibleProductId, average: null, count: 0 },
      })

      const afterClear = await getMine(visibleProductId, customerOneToken)
      expect(afterClear.data).toEqual({ product_id: visibleProductId, rating: null })

      const clearAgain = await clear(visibleProductId, customerOneToken)
      expect(clearAgain.status).toBe(200)
      expect(clearAgain.data.rating).toBeNull()

      const ratedAgain = await rate(visibleProductId, 5, customerOneToken)
      expect(ratedAgain.data).toEqual({
        rating: { product_id: visibleProductId, value: 5 },
        summary: { product_id: visibleProductId, average: 5, count: 1 },
      })
    })

    it("rechaza valores fuera de escala, fracciones y campos desconocidos", async () => {
      const invalidBodies = [
        { action: "rate", product_id: visibleProductId, rating: 0 },
        { action: "rate", product_id: visibleProductId, rating: 6 },
        { action: "rate", product_id: visibleProductId, rating: 4.5 },
        { action: "rate", product_id: visibleProductId, rating: 5, comment: "no permitido" },
        { action: "rate", product_id: visibleProductId, rating: 5, customer_id: "cus_otro" },
        { action: "clear", product_id: visibleProductId, rating: 5 },
        { action: "rate", product_id: "producto_invalido", rating: 5 },
      ]
      for (const body of invalidBodies) {
        const response = await api.post("/store/jovy/product-ratings", body, storeConfig(customerOneToken))
        expect(response.status).toBe(400)
      }

      const mine = await getMine(visibleProductId, customerOneToken)
      expect(mine.data.rating).toBeNull()
    })

    it("aísla las calificaciones entre clientes y calcula promedio con un decimal", async () => {
      await rate(visibleProductId, 5, customerOneToken)
      await rate(visibleProductId, 4, customerTwoToken)

      const secondMine = await getMine(visibleProductId, customerTwoToken)
      expect(secondMine.data).toEqual({ product_id: visibleProductId, rating: 4 })

      const changedBySecond = await rate(visibleProductId, 5, customerTwoToken)
      expect(changedBySecond.data.summary).toEqual({
        product_id: visibleProductId,
        average: 5,
        count: 2,
      })

      await rate(visibleProductId, 4, customerTwoToken)
      const summaries = await getSummaries(visibleProductId)
      expect(summaries.data.summaries).toEqual([
        {
          product_id: visibleProductId,
          average: 4.5,
          count: 2,
          distribution: { "1": 0, "2": 0, "3": 0, "4": 1, "5": 1 },
        },
      ])

      const firstMine = await getMine(visibleProductId, customerOneToken)
      expect(firstMine.data).toEqual({ product_id: visibleProductId, rating: 5 })

      await clear(visibleProductId, customerTwoToken)
      const afterClear = await getSummaries(visibleProductId)
      expect(afterClear.data.summaries).toEqual([
        {
          product_id: visibleProductId,
          average: 5,
          count: 1,
          distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 1 },
        },
      ])
    })

    it("oculta productos no visibles con 404 sin revelar si existen", async () => {
      const hiddenRate = await rate(hiddenProductId, 5, customerOneToken)
      expect(hiddenRate.status).toBe(404)
      expect(hiddenRate.data.message).toBe("Producto no encontrado.")

      const hiddenMine = await getMine(hiddenProductId, customerOneToken)
      expect(hiddenMine.status).toBe(404)

      const hiddenClear = await clear(hiddenProductId, customerOneToken)
      expect(hiddenClear.status).toBe(404)

      const summaries = await getSummaries(hiddenProductId)
      expect(summaries.status).toBe(200)
      expect(summaries.data).toEqual({ summaries: [] })
    })

    it("Admin lista calificaciones con resumen global, filtros, búsqueda y paginación", async () => {
      await rate(visibleProductId, 5, customerOneToken)
      await rate(visibleProductId, 3, customerTwoToken)

      const listed = await api.get("/admin/jovy/product-ratings", adminConfig())
      expect(listed.status).toBe(200)
      expect(listed.data).toMatchObject({
        count: 2,
        limit: 20,
        offset: 0,
        summary: {
          average: 4,
          count: 2,
          products_count: 1,
          distribution: { "1": 0, "2": 0, "3": 1, "4": 0, "5": 1 },
        },
      })
      expect(listed.data.ratings).toHaveLength(2)
      const top = listed.data.ratings.find((rating: { rating: number }) => rating.rating === 5)
      expect(top).toMatchObject({
        product_id: visibleProductId,
        product: {
          id: visibleProductId,
          title: "DEMO Ratings Visible",
          handle: `demo-ratings-visible-${unique}`,
          thumbnail: "https://example.test/ratings-visible.png",
        },
        product_missing: false,
        customer: { email: customerOneEmail, first_name: "Demo", last_name: "Rating" },
        rating: 5,
      })
      expect(typeof top.created_at).toBe("string")
      expect(typeof top.updated_at).toBe("string")

      const byRating = await api.get(
        `/admin/jovy/product-ratings?product_id=${visibleProductId}&rating=5`,
        adminConfig(),
      )
      expect(byRating.status).toBe(200)
      expect(byRating.data.count).toBe(1)
      expect(byRating.data.ratings[0].rating).toBe(5)
      expect(byRating.data.summary.count).toBe(2)

      const byProductSearch = await api.get(
        "/admin/jovy/product-ratings?q=Ratings%20Visible",
        adminConfig(),
      )
      expect(byProductSearch.status).toBe(200)
      expect(byProductSearch.data.count).toBe(2)

      const byCustomerSearch = await api.get(
        `/admin/jovy/product-ratings?q=${encodeURIComponent(`ratings.two.${unique}`)}`,
        adminConfig(),
      )
      expect(byCustomerSearch.status).toBe(200)
      expect(byCustomerSearch.data.count).toBe(1)
      expect(byCustomerSearch.data.ratings[0].customer.email).toBe(customerTwoEmail)

      const secondPage = await api.get(
        "/admin/jovy/product-ratings?limit=10&offset=1",
        adminConfig(),
      )
      expect(secondPage.status).toBe(200)
      expect(secondPage.data).toMatchObject({ count: 2, limit: 10, offset: 1 })
      expect(secondPage.data.ratings).toHaveLength(1)
      expect(secondPage.data.summary.count).toBe(2)

      const forProduct = await api.get(
        `/admin/jovy/product-ratings?product_id=${visibleProductId}&limit=10`,
        adminConfig(),
      )
      expect(forProduct.status).toBe(200)
      expect(forProduct.data.product_summary).toEqual({
        product_id: visibleProductId,
        average: 4,
        count: 2,
        distribution: { "1": 0, "2": 0, "3": 1, "4": 0, "5": 1 },
      })
      expect(forProduct.data.ratings).toHaveLength(2)

      const invalidFilter = await api.get("/admin/jovy/product-ratings?rating=6", adminConfig())
      expect(invalidFilter.status).toBe(400)
    })

    it("Admin sin permiso recibe 403 y un rol de solo lectura no puede eliminar", async () => {
      const forbiddenList = await api.get("/admin/jovy/product-ratings", {
        headers: adminHeaders(noRoleToken),
        validateStatus: () => true,
      })
      expect(forbiddenList.status).toBe(403)
      const forbiddenDelete = await api.delete("/admin/jovy/product-ratings/jpr_no_existe", {
        headers: adminHeaders(noRoleToken),
        validateStatus: () => true,
      })
      expect(forbiddenDelete.status).toBe(403)

      await rate(visibleProductId, 5, customerOneToken)
      const listed = await api.get("/admin/jovy/product-ratings", {
        headers: adminHeaders(viewerToken),
        validateStatus: () => true,
      })
      expect(listed.status).toBe(200)
      expect(listed.data.ratings).toHaveLength(1)
      const ratingId = listed.data.ratings[0].id as string
      const deniedDelete = await api.delete(`/admin/jovy/product-ratings/${ratingId}`, {
        headers: adminHeaders(viewerToken),
        validateStatus: () => true,
      })
      expect(deniedDelete.status).toBe(403)

      const stillListed = await api.get("/admin/jovy/product-ratings", adminConfig())
      expect(stillListed.data.ratings).toHaveLength(1)
      expect(stillListed.data.ratings[0].id).toBe(ratingId)
    })

    it("Admin elimina calificaciones con borrado lógico y responde 404 al repetirlo", async () => {
      await rate(visibleProductId, 5, customerOneToken)
      const listed = await api.get("/admin/jovy/product-ratings", adminConfig())
      const ratingId = listed.data.ratings[0].id as string

      const deleted = await api.delete(`/admin/jovy/product-ratings/${ratingId}`, adminConfig())
      expect(deleted.status).toBe(200)
      expect(deleted.data).toEqual({ id: ratingId, deleted: true })

      const summaries = await getSummaries(visibleProductId)
      expect(summaries.data).toEqual({
        summaries: [
          {
            product_id: visibleProductId,
            average: null,
            count: 0,
            distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
          },
        ],
      })
      const mine = await getMine(visibleProductId, customerOneToken)
      expect(mine.data).toEqual({ product_id: visibleProductId, rating: null })

      const afterDelete = await api.get("/admin/jovy/product-ratings", adminConfig())
      expect(afterDelete.data).toMatchObject({
        count: 0,
        summary: {
          average: null,
          count: 0,
          products_count: 0,
          distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
        },
      })

      const repeated = await api.delete(`/admin/jovy/product-ratings/${ratingId}`, adminConfig())
      expect(repeated.status).toBe(404)
      const invalidId = await api.delete("/admin/jovy/product-ratings/no-es-un-id", adminConfig())
      expect(invalidId.status).toBe(404)
    })
  },
})
