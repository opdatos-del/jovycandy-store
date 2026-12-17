import { expect, test, type Page } from "@playwright/test"

const ADMIN_URL = (process.env.JOVY_ADMIN_URL ?? "http://localhost:9000").replace(/\/$/, "")

const ROUTES = [
  "/es",
  "/es/catalogo",
  "/es/productos/jovy-ositos-surtidos",
  "/es/carrito",
  "/es/cuenta",
  "/es/verificar",
  "/es/restablecer",
  "/es/checkout",
]

const VIEWPORTS = [
  { name: "320", width: 320, height: 568, mobile: true },
  { name: "375", width: 375, height: 812, mobile: true },
  { name: "414", width: 414, height: 896, mobile: true },
  { name: "768", width: 768, height: 1024, mobile: false },
  { name: "1024", width: 1024, height: 768, mobile: false },
  { name: "1440", width: 1440, height: 900, mobile: false },
]

async function preventAutoPromo(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("jovy:announcements:once", "1")
    localStorage.setItem("jovy:announcements:daily", new Date().toDateString())
    sessionStorage.setItem("jovy:announcements:session", "1")
  })
}

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const dimensions = await page.evaluate(() => {
    const root = document.documentElement
    const offenders: string[] = []
    if (root.scrollWidth > root.clientWidth + 1) {
      for (const element of document.querySelectorAll("body *")) {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        if (rect.width < 1 || rect.height < 1) continue
        if (style.visibility === "hidden" || style.display === "none") continue
        if (rect.right > root.clientWidth + 1 || rect.left < -1) {
          const className = typeof element.className === "string" ? element.className.slice(0, 80) : ""
          offenders.push(`${element.tagName.toLowerCase()}.${className}`)
          if (offenders.length >= 5) break
        }
      }
    }
    return {
      clientWidth: root.clientWidth,
      scrollWidth: root.scrollWidth,
      offenders,
    }
  })

  expect(
    dimensions.scrollWidth,
    `${label} desborda horizontalmente: ${dimensions.offenders.join(" | ")}`,
  ).toBeLessThanOrEqual(dimensions.clientWidth + 1)
}

for (const viewport of VIEWPORTS) {
  test.describe(`responsive ${viewport.name}px`, () => {
    test.use({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.mobile,
      hasTouch: viewport.mobile,
    })

    test("rutas principales sin desbordamiento horizontal", async ({ page }) => {
      await preventAutoPromo(page)

      for (const route of ROUTES) {
        const response = await page.goto(route, { waitUntil: "domcontentloaded" })
        expect(response?.status(), route).toBeLessThan(400)
        await expect(page.locator("main").first(), route).toBeVisible()
        const text = (await page.locator("body").innerText()).trim()
        expect(text.length, `${route} renderizó vacío`).toBeGreaterThan(20)
        await expectNoHorizontalOverflow(page, route)
      }
    })
  })
}

test.describe("interacciones móviles", () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })

  test("el menú ocupa la pantalla y no desborda", async ({ page }) => {
    await preventAutoPromo(page)
    await page.goto("/es", { waitUntil: "domcontentloaded" })
    await page.waitForTimeout(1500)
    await page.getByRole("button", { name: "Abrir menú" }).click()

    const dialog = page.locator("dialog[open]")
    await expect(dialog).toBeVisible()
    const box = await dialog.boundingBox()
    expect(box?.width).toBeLessThanOrEqual(375)
    await expectNoHorizontalOverflow(page, "menú móvil")
    await dialog.getByRole("button", { name: "Cerrar menú" }).click()
    await expect(dialog).toBeHidden()
  })

  test("los filtros del catálogo caben en 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await preventAutoPromo(page)
    await page.goto("/es/catalogo", { waitUntil: "domcontentloaded" })
    await page.locator(".catalog-filter-mobile").click()

    const dialog = page.locator("dialog[open]")
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole("button", { name: /Ver \d+ productos/i })).toBeVisible()
    await expectNoHorizontalOverflow(page, "filtros del catálogo")
  })
})

test.describe("checkout en carga a 320px", () => {
  test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true })

  test("sin desbordamiento durante el streaming del skeleton", async ({ page }) => {
    await preventAutoPromo(page)
    await page.goto("/es/checkout", { waitUntil: "commit" })

    let maxOverflow = 0
    for (let i = 0; i < 80; i++) {
      const sample = await page
        .evaluate(() => {
          const root = document.documentElement
          const styled = getComputedStyle(document.body).display === "flex"
          const main = Boolean(document.querySelector("main"))
          if (!styled || !main) return null
          return root.scrollWidth - root.clientWidth
        })
        .catch(() => null)
      if (sample && sample > 0) maxOverflow = Math.max(maxOverflow, sample)
      await page.waitForTimeout(25)
    }

    await expect(page.locator("main").first()).toBeVisible()
    expect(maxOverflow, "el skeleton de checkout desborda en 320px").toBe(0)
    await expectNoHorizontalOverflow(page, "/es/checkout cargado")
  })
})

test.describe("login del Admin", () => {
  for (const width of [320, 375, 768]) {
    test(`sin desbordamiento en ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 900 })
      await page.goto(`${ADMIN_URL}/app/login`, { waitUntil: "domcontentloaded" })
      await expect(page.getByRole("heading", { name: /Bienvenido/i })).toBeVisible({ timeout: 20000 })
      await expectNoHorizontalOverflow(page, `admin login ${width}`)
    })
  }
})
