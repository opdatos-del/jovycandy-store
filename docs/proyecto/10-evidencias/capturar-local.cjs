/**
 * Utilidad aislada para laboratorios DEMO ya iniciados. Ejecutar con cwd en
 * apps/storefront de la copia de laboratorio, fuera del árbol de trabajo.
 * Usa las variables E2E del runner; no graba tokens, trazas ni formularios llenos.
 */
const fs = require("node:fs")
const path = require("node:path")
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }))

function local(variable) {
  const url = new URL(process.env[variable] || "")
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(url.hostname) ||
      !url.port || url.username || url.password) {
    throw new Error(`Origen de laboratorio inválido: ${variable}`)
  }
  return url.origin
}

async function main() {
  if (process.env.JOVY_AUDIT_DEMO !== "1" || !path.isAbsolute(process.env.JOVY_AUDIT_OUTPUT || "")) {
    throw new Error("Se requiere confirmar laboratorio DEMO y un directorio de salida absoluto")
  }
  const shop = local("PLAYWRIGHT_BASE_URL")
  const admin = local("E2E_BACKEND_URL")
  const allowed = new Set([shop, admin].flatMap((origin) => {
    const { port } = new URL(origin)
    return [`http://127.0.0.1:${port}`, `http://localhost:${port}`]
  }))
  const output = process.env.JOVY_AUDIT_OUTPUT
  fs.mkdirSync(output, { recursive: true })
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_BROWSER_EXECUTABLE || undefined,
  })
  const resultados = []
  try {
    const context = await browser.newContext({ locale: "es-MX" })
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url())
      return allowed.has(url.origin) ? route.continue() : route.abort()
    })
    const page = await context.newPage()
    const pending = async (nombre, action) => {
      try {
        await action()
        const contexto = await page.evaluate(() => {
          const nav = performance.getEntriesByType("navigation")[0]
          return {
            ancho: innerWidth, alto: innerHeight,
            anchoDocumento: document.documentElement.scrollWidth,
            domDisponibleMs: nav?.domContentLoadedEventEnd ? Math.round(nav.domContentLoadedEventEnd) : null,
          }
        })
        resultados.push({ nombre, resultado: "captura obtenida", contexto })
      } catch (error) {
        resultados.push({ nombre, resultado: "sin captura", clase: error.name })
      }
    }
    const shot = async (nombre) => {
      await page.evaluate(() => Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 5_000)),
      ]))
      await page.screenshot({
        path: path.join(output, `${nombre}.png`), animations: "disabled",
        mask: [page.locator("input,textarea"), page.getByText(/e2e-[\w-]+@jovy\.test/i)],
      })
    }
    const visit = async (base, route, check) => {
      const response = await page.goto(`${base}${route}`, { waitUntil: "domcontentloaded" })
      if (!response?.ok()) throw new Error("Respuesta no satisfactoria")
      await check.waitFor({ state: "visible", timeout: 20_000 })
    }
    for (const [width, height] of [[1440,900],[1920,1080],[768,1024],[390,844]]) {
      await page.setViewportSize({ width, height })
      for (const [id, route] of [["inicio","/es"],["catalogo","/es/catalogo"]]) {
        const name = `${id}-${width}`
        await pending(name, async () => {
          await visit(shop, route, page.getByRole("main"))
          await shot(name)
        })
      }
    }
    for (const [name, route] of [
      ["colecciones","/es/colecciones"], ["producto",`/es/productos/${encodeURIComponent(process.env.E2E_PRODUCT_HANDLE)}`],
      ["carrito-vacio","/es/carrito"], ["cuenta-sin-sesion","/es/cuenta"],
    ]) {
      await pending(name, async () => {
        await visit(shop, route, page.getByRole("main"))
        await shot(name)
      })
    }
    for (const [name, route, check] of [
      ["carrito-vacio-final", "/es/carrito", page.getByText("Tu carrito está vacío", { exact: true }).first()],
      ["cuenta-acceso", "/es/cuenta", page.getByRole("button", { name: "Iniciar sesión", exact: true }).last()],
    ]) {
      await pending(name, async () => {
        await visit(shop, route, check)
        await shot(name)
      })
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await pending("checkout-lab", async () => {
      const url = `/es/productos/${encodeURIComponent(process.env.E2E_PRODUCT_HANDLE)}`
      const button = page.getByRole("button", { name: "Añadir al carrito" })
      await visit(shop, url, button)
      await page.waitForFunction(() => Array.from(document.querySelectorAll("button")).some(
        (node) => node.textContent?.trim() === "Añadir al carrito" && Object.keys(node).some((key) => key.startsWith("__reactProps")),
      ))
      await Promise.all([
        page.waitForResponse((response) => response.url().endsWith("/api/cart/items") && response.ok()),
        button.click(),
      ])
      await visit(shop, "/es/checkout", page.getByRole("main"))
      await shot("checkout-lab")
    })
    await pending("checkout-formulario", async () => {
      await page.getByRole("heading", { name: "Datos de contacto" }).waitFor({ state: "visible" })
      await shot("checkout-formulario")
    })
    if (process.env.E2E_ADMIN_EMAIL?.endsWith("@jovy.test") && process.env.E2E_ADMIN_PASSWORD) {
      await pending("admin-dashboard", async () => {
        const email = page.locator('input[type="email"], input[name="email"]').first()
        try {
          await visit(admin, "/app/login", email)
        } catch {
          await page.reload({ waitUntil: "domcontentloaded" })
          await email.waitFor({ state: "visible" })
        }
        await email.fill(process.env.E2E_ADMIN_EMAIL)
        await page.locator('input[type="password"]').fill(process.env.E2E_ADMIN_PASSWORD)
        await Promise.all([
          page.waitForURL(/\/app(?!\/login)/),
          page.getByRole("button", { name: /continue with email|continuar con correo/i }).click(),
        ])
        await visit(admin, "/app/jovy", page.getByRole("heading", { name: /dashboard|panel/i, level: 1 }))
        await shot("admin-dashboard")
      })
      await pending("admin-visual", async () => {
        const login = await context.request.post(`${admin}/auth/user/emailpass`, { data: {
          email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD,
        } })
        if (!login.ok()) throw new Error("Auth no disponible")
        const listing = await context.request.get(`${admin}/admin/products?handle=${encodeURIComponent(process.env.E2E_PRODUCT_HANDLE)}&fields=id`, {
          headers: { Authorization: `Bearer ${(await login.json()).token}` },
        })
        const id = (await listing.json()).products?.[0]?.id
        if (!id) throw new Error("Producto DEMO no disponible")
        const widget = page.getByTestId("product-card-visual-widget")
        await visit(admin, `/app/products/${encodeURIComponent(id)}`, widget)
        await widget.getByTestId("card-visual-preview").waitFor({ state: "visible" })
        await widget.scrollIntoViewIfNeeded()
        await shot("admin-visual")
      })
      const widget = page.getByTestId("product-card-visual-widget")
      if (await widget.isVisible()) {
        const modeControl = widget.getByTestId("card-visual-mode").getByRole("combobox")
        for (const [mode, label] of [
          ["zoom", "Zoom"], ["swap", "Cambio de imagen"], ["layered", "Explosión de gomitas"],
          ["none", "Sin animación"], ["herencia", "Heredar configuración"],
        ]) {
          const name = `admin-visual-${mode}`
          await pending(name, async () => {
            await modeControl.click()
            await page.getByRole("option", { name: label, exact: true }).click()
            await shot(name)
          })
        }
        await pending("admin-visual-presets-familia", async () => {
          const family = widget.getByTestId("card-visual-family").getByRole("combobox")
          await family.click()
          await page.getByRole("option", { name: /Jovy Gummies/i }).waitFor()
          await shot("admin-visual-presets-familia")
          await page.keyboard.press("Escape")
        })
        await pending("admin-visual-carga-demo", async () => {
          await modeControl.click()
          await page.getByRole("option", { name: "Explosión de gomitas", exact: true }).click()
          const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64")
          await Promise.all([
            page.waitForResponse((response) => response.url().endsWith("/admin/jovy/product-card-visual/media") && response.ok()),
            widget.locator('input[type="file"]').first().setInputFiles({ name: "capa-demo.png", mimeType: "image/png", buffer: png }),
          ])
          await shot("admin-visual-carga-demo")
        })
        await pending("admin-visual-hover", async () => {
          await widget.getByRole("button", { name: "Probar hover" }).click()
          await widget.getByRole("button", { name: "Ver reposo" }).waitFor()
          await shot("admin-visual-hover")
        })
      }
    }
  } finally {
    await browser.close()
    fs.writeFileSync(path.join(output, "capturas.json"), JSON.stringify(resultados, null, 2) + "\n", "utf8")
  }
  if (resultados.some(({ resultado }) => resultado === "sin captura")) {
    process.exitCode = 1
  }
}

main().catch((error) => { console.error(`La sesión de captura falló: ${error.name}`); process.exitCode = 1 })
