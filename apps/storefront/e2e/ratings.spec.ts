import { expect, test, type Page } from "@playwright/test"

const CUSTOMER_EMAIL = process.env.JOVY_E2E_CUSTOMER_EMAIL ?? ""
const CUSTOMER_PASSWORD = process.env.JOVY_E2E_CUSTOMER_PASSWORD ?? ""
const PRODUCT_HANDLE = process.env.JOVY_E2E_PRODUCT_HANDLE ?? ""

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

async function preventAutoPromo(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("jovy:announcements:once", "1")
    localStorage.setItem("jovy:announcements:daily", new Date().toDateString())
    sessionStorage.setItem("jovy:announcements:session", "1")
  })
}

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }))
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1)
}

/**
 * Recorrido integral de calificaciones en el storefront.
 * Requiere un cliente verificado y un producto visible; el laboratorio o la
 * suite E2E los entrega por entorno. Si faltan, la prueba se omite.
 */
test.describe("calificaciones de producto", () => {
  test.skip(
    !CUSTOMER_EMAIL || !CUSTOMER_PASSWORD || !PRODUCT_HANDLE,
    "Define JOVY_E2E_CUSTOMER_EMAIL, JOVY_E2E_CUSTOMER_PASSWORD y JOVY_E2E_PRODUCT_HANDLE",
  )
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test("invitado ve el promedio; cliente califica, cambia, ve la tarjeta y quita", async ({ page }) => {
    await preventAutoPromo(page)
    const productPath = `/es/productos/${PRODUCT_HANDLE}`
    await page.goto(productPath, { waitUntil: "domcontentloaded" })
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    const productTitle = (await page.getByRole("heading", { level: 1 }).innerText()).trim()

    const section = page.locator(".product-rating")
    await expect(section.getByRole("heading", { name: "Calificaciones" })).toBeVisible()
    await expect(section.getByRole("radio")).toHaveCount(0)
    const loginLink = section.getByRole("link", { name: "Inicia sesión para calificar" })
    await expect(loginLink).toBeVisible()
    await expect(loginLink).toHaveAttribute(
      "href",
      `/es/cuenta?next=${encodeURIComponent(productPath)}`,
    )
    await expectNoHorizontalOverflow(page)

    await loginLink.click()
    await expect(page).toHaveURL(/\/es\/cuenta\?next=/)
    const account = page.locator("main")
    await account.getByLabel("Correo electrónico").fill(CUSTOMER_EMAIL)
    await account.getByLabel("Contraseña", { exact: true }).fill(CUSTOMER_PASSWORD)
    await account.locator("form")
      .getByRole("button", { name: "Iniciar sesión", exact: true })
      .click()
    await expect(page).toHaveURL(new RegExp(`${escapeRegExp(productPath)}$`))

    const ratingSection = page.locator(".product-rating")
    await expect(ratingSection.getByRole("radio")).toHaveCount(5)
    await expect(ratingSection.getByRole("link", { name: "Inicia sesión para calificar" })).toHaveCount(0)

    // Estado limpio: si una corrida previa dejó calificación, se quita primero.
    const removeButton = ratingSection.getByRole("button", { name: "Quitar mi calificación" })
    if (await removeButton.isVisible().catch(() => false)) {
      await removeButton.click()
      await expect(ratingSection.getByRole("status")).toHaveText("Quitamos tu calificación.")
    }
    await expect(
      ratingSection.getByText("Todavía no hay calificaciones para este producto."),
    ).toBeVisible()

    const option = (value: number) => ratingSection.locator(".product-rating__option").nth(value - 1)

    await option(4).click()
    await expect(ratingSection.getByRole("status")).toHaveText("Tu calificación se guardó.")
    await expect(ratingSection.getByRole("radio", { name: "4 de 5 estrellas" })).toBeChecked()
    await expect(ratingSection.locator(".product-rating__value")).toHaveText("4.0 de 5")
    await expect(ratingSection.locator(".product-rating__count")).toHaveText("1 calificación")
    await expectNoHorizontalOverflow(page)

    await option(2).click()
    await expect(ratingSection.getByRole("status")).toHaveText("Tu calificación se guardó.")
    await expect(ratingSection.getByRole("radio", { name: "2 de 5 estrellas" })).toBeChecked()
    await expect(ratingSection.locator(".product-rating__value")).toHaveText("2.0 de 5")
    await expect(ratingSection.locator(".product-rating__count")).toHaveText("1 calificación")

    await page.reload({ waitUntil: "domcontentloaded" })
    await expect(page.locator(".product-rating").getByRole("radio", { name: "2 de 5 estrellas" }))
      .toBeChecked()
    await expect(page.locator(".product-rating__value")).toHaveText("2.0 de 5")

    const cardSelector = `.catalog-card:has(a[href="${productPath}"])`
    await page.goto(`/es/catalogo?q=${encodeURIComponent(productTitle)}`, {
      waitUntil: "domcontentloaded",
    })
    const card = page.locator(cardSelector).first()
    await expect(card).toBeVisible()
    await expect(card.locator(".catalog-card__rating-value")).toHaveText("2.0 (1)")
    await expectNoHorizontalOverflow(page)

    await card.locator(".catalog-card__link").click()
    await expect(page).toHaveURL(new RegExp(`${escapeRegExp(productPath)}$`))
    const sectionAfterReturn = page.locator(".product-rating")
    await sectionAfterReturn.getByRole("button", { name: "Quitar mi calificación" }).click()
    await expect(sectionAfterReturn.getByRole("status")).toHaveText("Quitamos tu calificación.")
    await expect(
      sectionAfterReturn.getByText("Todavía no hay calificaciones para este producto."),
    ).toBeVisible()
    await expect(
      sectionAfterReturn.getByRole("radio", { name: "2 de 5 estrellas" }),
    ).not.toBeChecked()

    await page.goto(`/es/catalogo?q=${encodeURIComponent(productTitle)}`, {
      waitUntil: "domcontentloaded",
    })
    const cardAfter = page.locator(cardSelector).first()
    await expect(cardAfter).toBeVisible()
    await expect(cardAfter.locator(".catalog-card__rating")).toHaveCount(0)
  })
})
