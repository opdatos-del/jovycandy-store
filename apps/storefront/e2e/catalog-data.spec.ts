import { expect, test } from "@playwright/test"

import {
  catalogPresentationLabels,
  getProductPresentations,
  lowestVariantPrice,
  matchesPresentation,
  summarizePresentations,
} from "../src/lib/commerce/product-presentations"
import { belongsToCategory } from "../src/lib/commerce/category-membership"
import {
  canPurchaseVariant,
  maxPurchasableQuantity,
} from "../src/lib/commerce/purchase-availability"
import {
  createOrderAccessToken,
  orderAccessPath,
  verifyOrderAccessToken,
} from "../src/lib/commerce/order-access"
import {
  catalogHref,
  catalogParams,
  defaultCatalogFilters,
  readCatalogFilters,
} from "../src/lib/commerce/catalog-url"
import type { CommerceProduct } from "../src/lib/medusa/store"

const commerce: CommerceProduct = {
  id: "prod_migrated",
  externalId: "jovy-mx:test:test",
  handle: "jovy-mx-test",
  title: "Producto",
  description: null,
  thumbnail: null,
  images: [],
  specs: [],
  categories: [],
  collection: null,
  cardVisual: null,
  variants: [
    {
      id: "variant_1kg",
      title: "1 kg",
      sku: "JOVY-MX-1",
      grams: 1000,
      manageInventory: true,
      allowBackorder: false,
      inventoryQuantity: 50,
      price: 215,
      originalPrice: null,
      onSale: false,
      currencyCode: "mxn",
    },
    {
      id: "variant_100",
      title: "100 g",
      sku: "JOVY-MX-2",
      grams: 100,
      manageInventory: true,
      allowBackorder: false,
      inventoryQuantity: 50,
      price: 25,
      originalPrice: null,
      onSale: false,
      currencyCode: "mxn",
    },
    {
      id: "variant_unpriced",
      title: "50 g",
      sku: "JOVY-MX-3",
      grams: 50,
      manageInventory: true,
      allowBackorder: false,
      inventoryQuantity: 50,
      price: null,
      originalPrice: null,
      onSale: false,
      currencyCode: null,
    },
  ],
}

test.describe("datos de catálogo", () => {
  test("URL de filtros conserva combinación editorial, nativa y valores acentuados", () => {
    const state = {
      ...defaultCatalogFilters,
      category: "chamoy",
      query: "gomitas café",
      family: "Chamoy",
      gramaje: "1 kg",
      certification: "Halal",
      mode: "SELLABLE" as const,
      onlyNew: true,
      sort: "name-asc" as const,
      page: 2,
    }
    expect(readCatalogFilters(catalogParams(state))).toEqual(state)
    expect(catalogHref("es", state)).toContain("categoria=chamoy")
    expect(catalogHref("es", { ...state, category: "medusa:nativa" })).toContain("categoria=medusa%3Anativa")
    expect(catalogHref("es", defaultCatalogFilters)).toBe("/es/catalogo")
  })

  test("URL descarta valores inválidos, duplicados y parámetros desconocidos", () => {
    const parsed = readCatalogFilters(new URLSearchParams(
      "q=uno&q=dos&pagina=-7&orden=precio-asc&modo=admin&nuevos=si&familia=%00x&externo=valor",
    ))
    expect(parsed).toEqual(defaultCatalogFilters)
    expect(readCatalogFilters(new URLSearchParams("pagina=99999&q=" + "x".repeat(121)))).toEqual(defaultCatalogFilters)
    expect(catalogParams({ ...defaultCatalogFilters, gramaje: "500 g" }).toString()).toBe("gramaje=500+g")
  })

  test("no permite compra sin producto comercial, precio, inventario o modo vendible", () => {
    const variant = commerce.variants[1]
    expect(canPurchaseVariant(null, variant, false)).toBe(false)
    expect(canPurchaseVariant(commerce, undefined, false)).toBe(false)
    expect(canPurchaseVariant(commerce, commerce.variants[2], false)).toBe(false)
    const noStock = { ...commerce, variants: [{ ...variant, inventoryQuantity: 0 }] }
    expect(canPurchaseVariant(noStock, noStock.variants[0], false)).toBe(false)
    expect(canPurchaseVariant(commerce, { ...variant, id: "variant_other" }, false)).toBe(false)
    expect(canPurchaseVariant(commerce, variant, true)).toBe(false)
    expect(canPurchaseVariant(commerce, variant, false)).toBe(true)
  })

  test("el límite de cantidad respeta inventario, backorder y tope de línea", () => {
    const managed = commerce.variants[1]
    expect(maxPurchasableQuantity(undefined)).toBe(99)
    expect(maxPurchasableQuantity({ ...managed, manageInventory: false })).toBe(99)
    expect(maxPurchasableQuantity({ ...managed, allowBackorder: true })).toBe(99)
    expect(maxPurchasableQuantity(managed)).toBe(50)
    expect(maxPurchasableQuantity({ ...managed, inventoryQuantity: 0 })).toBe(0)
    expect(maxPurchasableQuantity({ ...managed, inventoryQuantity: -5 })).toBe(0)
    expect(maxPurchasableQuantity({ ...managed, inventoryQuantity: 500 })).toBe(99)
  })

  test("el enlace de pedido invitado es opaco, caduca y no sirve para otro pedido", () => {
    const secret = "test-commerce-secret-32-characters!!"
    const now = 1_800_000_000_000
    const orderId = "order_01TESTGUESTACCESS"
    const token = createOrderAccessToken(orderId, secret, { now })

    expect(verifyOrderAccessToken(token, secret, now)).toBe(orderId)
    expect(verifyOrderAccessToken(token, secret, now + 1)).toBe(orderId)
    // Otro pedido no queda autorizado por el mismo token.
    expect(verifyOrderAccessToken(token, secret, now)).not.toBe("order_01OTHER")
    // Secreto distinto, firma manipulada, payload alterado y caducidad.
    expect(verifyOrderAccessToken(token, `${secret}x`, now)).toBeNull()
    expect(verifyOrderAccessToken(`${token}x`, secret, now)).toBeNull()
    const [payload, signature] = token.split(".")
    const forged = Buffer.from(JSON.stringify({ o: "order_01OTHER", e: now + 1000 })).toString("base64url")
    expect(verifyOrderAccessToken(`${forged}.${signature}`, secret, now)).toBeNull()
    expect(verifyOrderAccessToken(token, secret, now + 91 * 24 * 60 * 60 * 1000)).toBeNull()
    expect(verifyOrderAccessToken(null, secret, now)).toBeNull()
    expect(verifyOrderAccessToken("sin-formato", secret, now)).toBeNull()

    // El token no transporta correo, importes ni dirección.
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    expect(Object.keys(decoded).sort()).toEqual(["e", "o"])
    expect(orderAccessPath("es", orderId, token)).toBe(
      `/es/pedido/${orderId}?token=${encodeURIComponent(token)}`,
    )
  })

  test("categorías editoriales conservan productos cuando falla la consulta comercial", () => {
    const product = { categoryKeys: ["gomitas"], commerce: null }
    expect(belongsToCategory(product, { key: "gomitas", medusaCategoryId: "pcat_gomitas" })).toBe(true)
    expect(belongsToCategory(product, { key: "chamoy", medusaCategoryId: "pcat_chamoy" })).toBe(false)
  })

  test("categorías nativas solo incluyen productos cuya categoría Medusa coincide", () => {
    const product = {
      categoryKeys: ["gomitas"],
      commerce: { categories: [{ id: "pcat_gomitas" }] },
    }
    expect(belongsToCategory(product, { key: "medusa:gomitas", medusaCategoryId: "pcat_gomitas" })).toBe(true)
    expect(belongsToCategory(product, { key: "medusa:chamoy", medusaCategoryId: "pcat_chamoy" })).toBe(false)
    expect(
      belongsToCategory(
        { ...product, commerce: null },
        { key: "medusa:gomitas", medusaCategoryId: "pcat_gomitas" },
      ),
    ).toBe(false)
  })

  test("la pertenencia editorial prevalece sobre una lectura comercial desfasada", () => {
    const product = {
      categoryKeys: ["gomitas"],
      commerce: { categories: [{ id: "pcat_chamoy" }] },
    }
    expect(belongsToCategory(product, { key: "gomitas", medusaCategoryId: "pcat_gomitas" })).toBe(true)
    expect(belongsToCategory(product, { key: "chamoy", medusaCategoryId: "pcat_chamoy" })).toBe(false)
  })

  test("deriva presentaciones únicas y ordenadas desde variantes", () => {
    expect(getProductPresentations(commerce).map((item) => item.grams)).toEqual([
      50, 100, 1000,
    ])
    expect(summarizePresentations(commerce, null)).toBe("50 g – 1 kg")
    expect(matchesPresentation(commerce, "100 g")).toBe(true)
    expect(matchesPresentation(commerce, "250 g")).toBe(false)
  })

  test("faceta de gramaje incluye respaldo editorial solo sin presentaciones comerciales", () => {
    expect(catalogPresentationLabels(null, "250 g")).toEqual(["250 g"])
    expect(matchesPresentation(null, "250 g", "250 g")).toBe(true)
    expect(matchesPresentation(null, "100 g", "250 g")).toBe(false)
    expect(catalogPresentationLabels(null, "  ")).toEqual([])
    expect(catalogPresentationLabels(commerce, "250 g")).toEqual(["50 g", "100 g", "1 kg"])
    expect(matchesPresentation(commerce, "250 g", "250 g")).toBe(false)
  })

  test("usa el precio mínimo y cuenta variantes con precio", () => {
    expect(lowestVariantPrice(commerce)).toEqual({
      amount: 25,
      originalAmount: null,
      onSale: false,
      currencyCode: "mxn",
      count: 2,
    })
    expect(lowestVariantPrice(null)).toBeNull()
  })

  test("expone precio original solo cuando la variante más barata está en oferta", () => {
    const onSale: CommerceProduct = {
      ...commerce,
      variants: [
        {
          ...commerce.variants[0],
          price: 180,
          originalPrice: 215,
          onSale: true,
        },
        commerce.variants[1],
      ],
    }

    expect(lowestVariantPrice(onSale)).toEqual({
      amount: 25,
      originalAmount: null,
      onSale: false,
      currencyCode: "mxn",
      count: 2,
    })

    const allOnSale: CommerceProduct = {
      ...onSale,
      variants: onSale.variants.map((variant) => ({
        ...variant,
        originalPrice: (variant.price ?? 0) + 5,
        onSale: true,
      })),
    }

    expect(lowestVariantPrice(allOnSale)).toMatchObject({
      amount: 25,
      originalAmount: 30,
      onSale: true,
    })
  })
})
