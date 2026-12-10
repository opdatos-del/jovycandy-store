import { expect, test, type Page } from "@playwright/test"

const ADMIN_URL = (process.env.JOVY_ADMIN_URL ?? "http://localhost:9000").replace(/\/$/, "")
const ADMIN_EMAIL = process.env.JOVY_ADMIN_EMAIL
const ADMIN_PASSWORD = process.env.JOVY_ADMIN_PASSWORD

const ROUTES = [
  { path: "/app", heading: null },
  { path: "/app/jovy/dashboard", heading: "Dashboard" },
  { path: "/app/jovy/catalogue", heading: "Categorías del catálogo" },
  { path: "/app/settings/access", heading: "Accesos y permisos" },
  { path: "/app/welcome", heading: "Bienvenido" },
  { path: "/app/orders", heading: null },
  { path: "/app/products", heading: null },
] as const

const VIEWPORTS = [
  { name: "375", width: 375, height: 812, mobile: true },
  { name: "768", width: 768, height: 1024, mobile: false },
  { name: "1440", width: 1440, height: 900, mobile: false },
]

/**
 * Crea una sesión de Admin reutilizando la API. Las credenciales se leen del
 * entorno para no versionar secretos; si faltan, la suite se omite.
 */
async function signIn(page: Page) {
  const login = await page.request.post(`${ADMIN_URL}/auth/user/emailpass`, {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  })
  expect(login.ok(), "login del Admin").toBeTruthy()
  const { token } = (await login.json()) as { token?: string }
  expect(token, "token del Admin").toBeTruthy()

  const session = await page.request.post(`${ADMIN_URL}/auth/session`, {
    headers: { authorization: `Bearer ${token}` },
  })
  expect(session.ok(), "sesión del Admin").toBeTruthy()

  const cookies = await page.context().cookies(ADMIN_URL)
  if (!cookies.some((cookie) => cookie.name === "connect.sid")) {
    const setCookie = session.headers()["set-cookie"]
    expect(setCookie, "cookie connect.sid").toContain("connect.sid=")
    const pair = setCookie.split(";")[0]
    const separator = pair.indexOf("=")
    await page.context().addCookies([
      {
        name: pair.slice(0, separator),
        value: pair.slice(separator + 1),
        domain: new URL(ADMIN_URL).hostname,
        path: "/",
      },
    ])
  }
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
    return { clientWidth: root.clientWidth, scrollWidth: root.scrollWidth, offenders }
  })

  expect(
    dimensions.scrollWidth,
    `${label} desborda horizontalmente: ${dimensions.offenders.join(" | ")}`,
  ).toBeLessThanOrEqual(dimensions.clientWidth + 1)
}

for (const viewport of VIEWPORTS) {
  test.describe(`Admin responsive ${viewport.name}px`, () => {
    test.use({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.mobile,
      hasTouch: viewport.mobile,
    })

    test("rutas CMS sin desbordamiento horizontal", async ({ page }) => {
      test.skip(
        !ADMIN_EMAIL || !ADMIN_PASSWORD,
        "Define JOVY_ADMIN_EMAIL y JOVY_ADMIN_PASSWORD para probar el Admin.",
      )

      await signIn(page)

      for (const route of ROUTES) {
        await page.goto(`${ADMIN_URL}${route.path}`, { waitUntil: "domcontentloaded" })
        await page.waitForTimeout(1600)

        if (route.heading) {
          await expect(page.getByRole("heading", { name: route.heading })).toBeVisible({
            timeout: 20_000,
          })
        } else {
          // El core de Medusa cambia de idioma según el perfil; el heading
          // valida que la vista terminó de montar sin depender del texto.
          await expect(page.getByRole("heading").first()).toBeVisible({ timeout: 20_000 })
        }

        await expectNoHorizontalOverflow(page, `Admin ${route.path}`)
      }
    })
  })
}
