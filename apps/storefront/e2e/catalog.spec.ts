import { expect, test, type APIRequestContext, type Page } from "@playwright/test"

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }))
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1)
}

type MailpitMessage = {
  ID: string
  To?: Array<{ Address?: string }>
}

/**
 * Espera un correo para `email` cuyo cuerpo cumpla `pattern` y devuelve la
 * coincidencia. El registro y el reset exigen leer el buzón local (SMTP 1025).
 */
async function mailMatchFor(
  request: APIRequestContext,
  email: string,
  pattern: RegExp,
): Promise<RegExpMatchArray> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const list = await request.get("http://localhost:8025/api/v1/messages?limit=50")
    if (!list.ok()) throw new Error("Mailpit no está disponible en http://localhost:8025")
    const { messages } = (await list.json()) as { messages: MailpitMessage[] }
    for (const message of messages) {
      if (!message.To?.some((to) => to.Address?.toLowerCase() === email.toLowerCase())) continue
      const detail = await request.get(`http://localhost:8025/api/v1/message/${message.ID}`)
      const content = (await detail.json()) as { Text?: string; HTML?: string }
      const body = `${content.Text ?? ""}\n${content.HTML ?? ""}`.replace(/&amp;/g, "&")
      const match = body.match(pattern)
      if (match) return match
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`No llegó el correo esperado para ${email}`)
}

async function verificationMailFor(request: APIRequestContext, email: string) {
  const link = await mailMatchFor(
    request,
    email,
    /https?:\/\/\S+\/verificar\?token=([A-Za-z0-9_-]{20,200})/,
  )
  return { token: link[1], url: link[0] }
}

async function resetMailFor(request: APIRequestContext, email: string) {
  const link = await mailMatchFor(request, email, /https?:\/\/\S+\/restablecer\?token=[^\s"'<>]+/)
  return { url: link[0] }
}

async function closePromoIfVisible(page: Page) {
  const promo = page.getByRole("dialog", { name: "Promo verano" })
  if (await promo.isVisible()) await promo.getByRole("button", { name: "Cerrar" }).click()
}

async function preventAutoPromo(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("jovy:announcements:once", "1")
    localStorage.setItem("jovy:announcements:daily", new Date().toDateString())
    sessionStorage.setItem("jovy:announcements:session", "1")
  })
}

test.describe("catálogo Medusa", () => {
  test("URL conserva búsqueda, facetas, categoría y navegación histórica", async ({ page }) => {
    await page.goto("/es/catalogo?categoria=chamoy&orden=name-asc")
    await closePromoIfVisible(page)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href", /\/es\/catalogo\?categoria=chamoy$/,
    )
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
    const search = page.getByRole("searchbox", { name: "Buscar productos" })
    await search.fill("Aros")
    await expect(page).toHaveURL(/categoria=chamoy.*q=Aros/)
    await expect(page.locator(".catalog-count")).toHaveText(/producto/)

    // `500 g` existe dentro de la categoría Chamoy; el catálogo acota las
    // opciones de gramaje a los productos de la categoría seleccionada.
    await page.getByRole("complementary", { name: "Filtrar por" })
      .getByLabel("Gramaje").selectOption("500 g")
    await expect(page).toHaveURL(/gramaje=500(%20|\+)g/)
    await expect(page).toHaveURL(/q=Aros/)
    await page.reload()
    await expect(search).toHaveValue("Aros")
    await expect(page.getByRole("complementary", { name: "Filtrar por" })
      .getByLabel("Gramaje")).toHaveValue("500 g")
    await expect(page.getByRole("complementary", { name: "Filtrar por" })
      .locator('a[href^="/es/catalogo?categoria=chamoy"]')).toHaveAttribute("aria-current", "page")

    await page.goBack()
    await expect(page).not.toHaveURL(/gramaje=500(%20|\+)g/)
    await expect(search).toHaveValue("Aros")
    await page.goForward()
    await expect(page).toHaveURL(/gramaje=500(%20|\+)g/)
    await expect(search).toHaveValue("Aros")
    await page.getByRole("button", { name: /^500 g/ }).click()
    await expect(page).not.toHaveURL(/gramaje=500(%20|\+)g/)
    await expect(page).toHaveURL(/q=Aros/)
    await page.getByRole("button", { name: "Limpiar", exact: true }).first().click()
    await expect(page).toHaveURL(/\/es\/catalogo$/)
    await expect(search).toHaveValue("")
  })

  test("paginación se restaura y filtros inválidos no bloquean el catálogo", async ({ page }) => {
    await page.goto("/es/catalogo?pagina=2&orden=name-desc")
    await closePromoIfVisible(page)
    await expect(page.getByRole("button", { name: "Página 2" })).toHaveAttribute("aria-current", "page")
    await page.getByLabel("Buscar productos").fill("texto sin coincidencias")
    await expect(page).toHaveURL(/q=texto\+sin\+coincidencias/)
    await expect(page).not.toHaveURL(/pagina=2/)
    await expect(page.getByRole("heading", { name: "No encontramos productos" })).toBeVisible()
    await closePromoIfVisible(page)
    await page.getByRole("link", { name: "Ver todos los productos" }).click()
    await expect(page).toHaveURL(/\/es\/catalogo$/)

    await page.goto("/es/catalogo?pagina=-3&orden=precio-asc&modo=admin&nuevos=si&q=uno&q=dos")
    await expect(page.getByLabel("Ordenar por")).toHaveValue("featured")
    await expect(page.getByLabel("Buscar productos")).toHaveValue("")
    await expect(page.locator(".catalog-card").first()).toBeVisible()
    await page.getByLabel("Ordenar por").selectOption("newest")
    await expect(page).toHaveURL(/orden=newest/)
    expect(new URL(page.url()).searchParams.getAll("q")).toHaveLength(0)
  })

  test("cambiar categoría conserva filtros y reinicia página en móvil", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto("/es/catalogo?categoria=chamoy&q=Chamoy&orden=name-asc&pagina=3")
    await closePromoIfVisible(page)
    await page.getByRole("button", { name: /^Filtros/ }).click()
    const dialog = page.getByRole("dialog", { name: "Filtrar por" })
    await expect(dialog).toBeVisible()
    await expect(page.getByRole("searchbox", { name: "Buscar productos" })).toHaveValue("Chamoy")
    await dialog.locator('a[href*="categoria=gomitas_almidon"]').click()
    await expect(page).toHaveURL(/categoria=gomitas_almidon/)
    await expect(page).toHaveURL(/q=Chamoy/)
    await expect(page).toHaveURL(/orden=name-asc/)
    await expect(page).not.toHaveURL(/pagina=3/)
    await page.goBack()
    await expect(page).toHaveURL(/categoria=chamoy/)
    await expect(page.getByRole("searchbox", { name: "Buscar productos" })).toHaveValue("Chamoy")
    await expectNoHorizontalOverflow(page)
  })

  test("categoría editorial muestra productos y mantiene el conteo", async ({ page }) => {
    await page.goto("/es/catalogo?categoria=chamoy")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    const count = Number.parseInt((await page.locator(".catalog-count").textContent()) ?? "", 10)
    expect(count).toBeGreaterThan(0)
    await expect(page.locator(".catalog-card")).toHaveCount(Math.min(count, 12))
    await expect(
      page.getByRole("complementary", { name: "Filtrar por" })
        .locator('a[href="/es/catalogo?categoria=chamoy"]'),
    ).toHaveAttribute("aria-current", "page")
  })

  test("catálogo, búsqueda, limpieza y móvil", async ({ page }) => {
    await preventAutoPromo(page)
    await page.goto("/es/catalogo")

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(page.getByRole("complementary", { name: "Filtrar por" })).toBeVisible()
    await expect(page.getByLabel("Buscar productos")).toBeVisible()

    const cards = page.locator(".catalog-card")
    await expect(cards).toHaveCount(12)
    const countText = await page.locator(".catalog-count").textContent()
    const totalProducts = Number.parseInt(countText ?? "", 10)
    // El seed Jovy publica 25 productos; una base histórica puede tener más.
    expect(totalProducts).toBeGreaterThanOrEqual(20)
    await expect(page.locator(".catalog-count")).toHaveText(`${totalProducts} productos`)
    await expect(page.locator(".catalog-card__link")).toHaveCount(12)
    await expect(page.getByRole("button", { name: "Solicitar información" })).toHaveCount(0)
    await expectNoHorizontalOverflow(page)

    await page.getByLabel("Buscar productos").fill("texto sin coincidencias")
    await expect(page.getByRole("heading", { name: "No encontramos productos" })).toBeVisible()
    const emptyBox = await page.locator(".catalog-empty").boundingBox()
    const sidebarBox = await page.locator(".catalog-sidebar").boundingBox()
    expect(emptyBox).not.toBeNull()
    expect(sidebarBox).not.toBeNull()
    expect(Math.abs(emptyBox!.y - sidebarBox!.y)).toBeLessThan(40)
    await page.getByRole("link", { name: "Ver todos los productos" }).click()
    await expect(cards).toHaveCount(12)
    await page.getByRole("button", { name: "Página 3" }).click()
    const thirdPageCount = await cards.count()
    expect(thirdPageCount).toBeGreaterThan(0)
    expect(thirdPageCount).toBeLessThanOrEqual(12)
    await expect(page.locator(".catalog-count")).toHaveText(`${totalProducts} productos`)

    // La tercera página del seed solo tiene un producto; se vuelve a la
    // primera para validar la rejilla responsive con el lote completo.
    await page.goto("/es/catalogo")
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.reload()
    // Next puede conservar una copia inactiva del árbol anterior (Activity);
    // se evalúa solo la rejilla visible.
    const grid = page.locator(".catalog-grid").filter({ visible: true }).first()
    const columns = await grid.evaluate((node) =>
      getComputedStyle(node).gridTemplateColumns.split(" ").length,
    )
    expect(columns).toBe(3)
    const sidebarPosition = await page
      .locator(".catalog-sidebar")
      .filter({ visible: true })
      .first()
      .evaluate((sidebar) => getComputedStyle(sidebar).position)
    expect(sidebarPosition).toBe("sticky")

    await page.setViewportSize({ width: 768, height: 1024 })
    await page.reload()
    await expect(cards).toHaveCount(12)
    await expectNoHorizontalOverflow(page)
    const tabletColumns = await grid.evaluate((node) =>
      getComputedStyle(node).gridTemplateColumns.split(" ").length,
    )
    expect(tabletColumns).toBe(1)
    await expect(page.getByRole("button", { name: /^Filtros/ })).toBeVisible()

    await page.setViewportSize({ width: 375, height: 812 })
    await page.reload()
    await expectNoHorizontalOverflow(page)
    await expect(page.getByRole("button", { name: /^Filtros/ })).toBeVisible()
    await page.getByRole("button", { name: /^Filtros/ }).click()
    await expect(page.getByRole("dialog", { name: "Filtrar por" })).toBeVisible()
    await page.getByRole("button", { name: "Cerrar filtros" }).click()
  })

  test("facetas, paginación y enlace de salto", async ({ page }) => {
    await preventAutoPromo(page)
    await page.goto("/es/catalogo")
    await page.keyboard.press("Tab")
    const skip = page.getByRole("link", { name: "Saltar al contenido" })
    await expect(skip).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("main")).toBeFocused()

    await page.getByLabel("Buscar productos").fill("Aros")
    await expect(page).toHaveURL(/q=Aros/)
    const arosCount = Number.parseInt(
      (await page.locator(".catalog-count").textContent()) ?? "",
      10,
    )
    // El catálogo Jovy tiene al menos cinco presentaciones con "Aros".
    expect(arosCount).toBeGreaterThanOrEqual(5)
    await expect(page.locator(".catalog-card")).toHaveCount(arosCount)
    await expect(page.getByText("Ositos Surtidos 12 Sabores")).toHaveCount(0)

    // Retirar la búsqueda desde su chip debe vaciar también el campo; si el
    // borrador queda con el término anterior, la faceta siguiente lo reinyecta.
    await page.getByRole("button", { name: "Limpiar: Aros" }).click()
    await expect(page.getByLabel("Buscar productos")).toHaveValue("")
    await page
      .getByRole("complementary", { name: "Filtrar por" })
      .getByLabel("Gramaje")
      .selectOption("1 kg")
    await expect(page).toHaveURL(/gramaje=1(%20|\+)kg/)
    await expect(page.locator(".catalog-card").first()).toBeVisible()
  })

  test("hover aplica el zoom por defecto y lo revierte al salir", async ({ page }) => {
    await preventAutoPromo(page)
    await page.goto("/es/catalogo")
    await expect(page.locator(".catalog-card")).toHaveCount(12)
    const card = page.locator('.catalog-card[data-card-visual="zoom"]').first()
    await expect(card).toHaveCount(1)

    const base = card.locator(".catalog-card__layer--base")
    await expect(base).toHaveAttribute("src", /\.(webp|png|jpe?g)(\?.*)?$/)

    const scale = (value: string) => {
      if (value === "none") return 1
      const match = value.match(/^matrix\(([^,]+)/)
      return match ? Number.parseFloat(match[1]) : Number.NaN
    }
    const transformBefore = await base.evaluate((node) => getComputedStyle(node).transform)

    await card.hover()
    await expect
      .poll(async () => scale(await base.evaluate((node) => getComputedStyle(node).transform)))
      .toBeGreaterThan(scale(transformBefore))

    await page.mouse.move(5, 5)
    await expect
      .poll(async () => scale(await base.evaluate((node) => getComputedStyle(node).transform)))
      .toBeCloseTo(scale(transformBefore), 2)

    await card.locator(".catalog-card__link").focus()
    await expect
      .poll(async () => scale(await base.evaluate((node) => getComputedStyle(node).transform)))
      .toBeGreaterThan(scale(transformBefore))
    await card.locator(".catalog-card__link").blur()
  })

  test("hover respeta movimiento reducido", async ({ page }) => {
    await preventAutoPromo(page)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/es/catalogo")
    await expect(page.locator(".catalog-card")).toHaveCount(12)
    const card = page.locator('.catalog-card[data-card-visual="zoom"]').first()
    await expect(card).toHaveCount(1)
    const base = card.locator(".catalog-card__layer--base")
    const duration = await base.evaluate((node) => getComputedStyle(node).transitionDuration)
    expect(parseFloat(duration)).toBeLessThan(0.05)

    await card.hover()
    await expect
      .poll(async () => base.evaluate((node) => getComputedStyle(node).transform))
      .toBe("none")
  })

  test("mantiene la versión en inglés", async ({ page }) => {
    await page.goto("/en/catalogo")
    await expect(page.getByRole("heading", { level: 1, name: "Sweets with recipe and craving" })).toBeVisible()
    await expect(page.getByLabel("Search products")).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })

  test("el detalle conserva la identidad y vuelve al catálogo", async ({ page }) => {
    await page.goto("/es/catalogo")
    const href = await page.locator(".catalog-card__link").first().getAttribute("href")
    expect(href).toBeTruthy()

    await page.goto(href as string)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }),
    ).toContainText("Catálogo")
    await expect(page.locator(".product-specs")).toBeVisible()
    await expect(page.getByRole("link", { name: "Volver al catálogo" })).toBeVisible()
    await expectNoHorizontalOverflow(page)

    await page.setViewportSize({ width: 375, height: 812 })
    await page.reload()
    await expectNoHorizontalOverflow(page)
  })

  test("compra invitado completa un pedido de laboratorio en Medusa", async ({ page }) => {
    await preventAutoPromo(page)
    await page.goto("/es/productos/jovy-ositos-surtidos")
    await expect(
      page.getByRole("heading", { level: 1, name: "Ositos Surtidos 12 Sabores" }),
    ).toBeVisible()
    await expect(page.locator(".product-buy__price")).toContainText("$45.00")

    await page.locator(".product-variants__options label", { hasText: "250 g" }).click()
    await expect(page.locator(".product-buy__amount")).toHaveText("$65.00")

    await page.getByRole("button", { name: "Añadir al carrito" }).click()
    await expect(page.getByRole("status").filter({ hasText: "Agregado al carrito" })).toBeVisible()
    await page.locator('button[aria-label^="Abrir carrito"]:visible').first().click()
    await expect(page.getByRole("dialog", { name: /1 producto/ })).toBeVisible()
    await page.getByRole("link", { name: "Finalizar compra" }).click()

    await expect(page.getByRole("heading", { level: 1, name: "Finaliza tu compra" })).toBeVisible()
    const checkout = page.locator("main")
    await checkout.getByLabel("Correo electrónico").fill("lab@jovy.test")
    await checkout.getByLabel("Teléfono").fill("3312345678")
    await checkout.getByLabel("Nombre", { exact: true }).fill("Laboratorio")
    await checkout.getByLabel("Apellidos").fill("Jovy")
    await checkout.getByLabel("Calle y número").fill("Av. Prueba 123")
    await checkout.getByLabel("Ciudad").fill("Guadalajara")
    await checkout.getByLabel("Estado").fill("Jalisco")
    await checkout.getByLabel("Código postal").fill("44100")
    await checkout.getByRole("button", { name: "Continuar al envío" }).click()

    await expect(checkout.getByRole("heading", { name: "Método de envío" })).toBeVisible()
    await checkout.getByRole("radio").first().check()
    await checkout.getByRole("button", { name: "Continuar al pago" }).click()

    await expect(checkout.getByText("Pago manual", { exact: true }).first()).toBeVisible()
    await checkout.getByRole("button", { name: "Confirmar pedido" }).click()

    await page.waitForURL(/\/es\/checkout\/confirmacion$/)
    await expect(page.getByRole("heading", { level: 1, name: "Pedido confirmado" })).toBeVisible()
    await expect(page.getByText("Pendiente de preparación").first()).toBeVisible()
    await expect(
      page.getByRole("main").getByText("Ositos Surtidos 12 Sabores").first(),
    ).toBeVisible()
    await expect(page.getByRole("main").getByText("250 g").first()).toBeVisible()
    await expect(page.getByRole("main").getByText("Cantidad: 1").first()).toBeVisible()

    // Enlace seguro y opaco para reabrir el pedido como invitado.
    const liveStatus = page.getByRole("link", { name: "Ver estado actualizado" })
    await expect(liveStatus).toBeVisible()
    const secureHref = await liveStatus.getAttribute("href")
    expect(secureHref).toMatch(/^\/es\/pedido\/order_[A-Za-z0-9]+\?token=/)
    await liveStatus.click()
    await expect(page.getByRole("heading", { level: 1, name: /Pedido #\d+/ })).toBeVisible()
    await expect(page.getByText("Ositos Surtidos 12 Sabores")).toBeVisible()
    await expect(page.getByText("Pago autorizado")).toBeVisible()

    // Token manipulado: mismo 404, sin revelar si el pedido existe.
    const tampered = (secureHref as string).replace(/token=(.{6}).*/, "token=$1xxxx")
    const denied = await page.goto(tampered)
    expect(denied?.status()).toBe(404)
  })

  test("ficha muestra descripción, relacionados y disponibilidad de laboratorio", async ({ page }) => {
    await page.goto("/es/productos/jovy-ositos-surtidos")
    await expect(page.locator(".product-lead")).not.toHaveText(
      "Producto Jovy disponible para compra.",
    )
    await expect(page.locator(".product-specs")).toContainText("Gramaje")
    await expect(page.locator(".product-related .catalog-card")).toHaveCount(4)
    await expect(
      page.locator(".product-related .catalog-card__price--unavailable"),
    ).toHaveCount(0)

    // El seed usa `manage_inventory:false` + backorder: la ficha no debe
    // anunciar un límite de stock que Medusa no está controlando.
    await expect(page.locator(".product-buy__availability")).toHaveText(
      "Disponibilidad no verificada",
    )
    await expect(page.getByText(/Máximo \d+ disponibles/)).toHaveCount(0)
    const increase = page.getByRole("button", { name: "Aumentar cantidad" })
    await expect(increase).toBeEnabled()
    await increase.click()
    await expect(page.locator(".product-quantity output")).toHaveText("2")
  })

  test("carrusel de relacionados avanza con controles y sin huérfanas", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 })
    await page.goto("/es/productos/jovy-ositos-surtidos")
    const track = page.locator(".product-related__grid")
    const cards = track.locator(".catalog-card")
    await expect(cards).toHaveCount(4)
    const next = page.getByRole("button", { name: "Ver más recomendados" })
    const prev = page.getByRole("button", { name: "Ver recomendados anteriores" })
    await expect(prev).toBeDisabled()
    await expect(next).toBeEnabled()
    const widths = await cards.evaluateAll((items) =>
      items.map((item) => Math.round(item.getBoundingClientRect().width)),
    )
    expect(new Set(widths).size).toBe(1)
    expect(widths[0]).toBeLessThanOrEqual(320)
    await next.click()
    await expect.poll(() => track.evaluate((node) => Math.round(node.scrollLeft))).toBeGreaterThan(0)
    await expect(next).toBeDisabled()
    await expect(prev).toBeEnabled()
    await expectNoHorizontalOverflow(page)
  })

  test("ficha muestra galería ampliable y presentaciones en gramos", async ({ page }) => {
    await page.goto("/es/productos/jovy-ositos-surtidos")
    const gallery = page.locator(".product-gallery")
    const mainImage = gallery.locator(".product-gallery__image")
    await expect(mainImage).toBeVisible()

    // El seed publica una imagen por producto; cuando existan varias, la
    // galería debe permitir cambiarlas sin perder la imagen principal.
    const thumbs = gallery.locator(".product-gallery__thumbs button")
    if ((await thumbs.count()) > 1) {
      const firstSrc = await mainImage.getAttribute("src")
      await thumbs.nth(1).click()
      await expect(mainImage).not.toHaveAttribute("src", firstSrc ?? "")
    }

    await gallery.locator(".product-gallery__zoom").click()
    await expect(page.locator(".product-lightbox[open]")).toBeVisible()
    await page.locator(".product-lightbox__close").click()

    await expect(page.getByRole("radio")).toHaveCount(3)
    await expect(page.getByRole("radio", { name: /170 g/ })).toBeChecked()
  })

  test("carrito persiste tras recargar, permite editar y eliminar", async ({ page }) => {
    await preventAutoPromo(page)
    await page.goto("/es/productos/jovy-ositos-surtidos")
    await page.getByRole("button", { name: "Añadir al carrito" }).click()
    await expect(page.getByRole("status").filter({ hasText: "Agregado al carrito" })).toBeVisible()
    await page.locator('button[aria-label^="Abrir carrito"]:visible').first().click()
    await expect(page.getByRole("dialog", { name: /1 producto/ })).toBeVisible()
    await Promise.all([
      page.waitForURL(/\/es\/carrito$/),
      page.getByRole("link", { name: "Ver carrito" }).click(),
    ])
    await expect(page.getByRole("heading", { level: 1, name: "Carrito" })).toBeVisible()

    await page.reload()
    const cart = page.getByRole("main")
    await expect(cart.getByText("Ositos Surtidos 12 Sabores").first()).toBeVisible()
    await expect(cart.getByText("$45.00").first()).toBeVisible()

    await cart.getByRole("button", { name: "Aumentar cantidad" }).click()
    await expect(cart.getByText("$90.00").first()).toBeVisible()

    await cart.getByRole("button", { name: "Eliminar" }).click()
    await expect(
      page.getByRole("heading", { level: 1, name: "Tu carrito está vacío" }),
    ).toBeVisible()
  })

  test("CATALOG_ONLY no ofrece compra y muestra contacto", async ({ page }) => {
    await page.goto("/es/productos/jovy-mini-gummy-mix")
    await expect(page.getByRole("heading", { level: 1, name: "Mini Gummy Mix" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Añadir al carrito" })).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Contactar para comprar" })).toBeVisible()
  })

  test("cuenta B2C permite registro, verificación por correo, perfil y logout", async ({ page, request }) => {
    const mailpit = await request.get("http://localhost:8025/api/v1/messages").catch(() => null)
    test.skip(!mailpit?.ok(), "Mailpit no está disponible para leer el código de verificación")

    const email = `e2e+${Date.now()}@jovy.test`
    await preventAutoPromo(page)
    await page.goto("/es/cuenta")
    await page.getByRole("button", { name: /Crear cuenta/ }).click()
    const account = page.locator("main")
    await account.getByLabel("Nombre", { exact: true }).fill("Cliente")
    await account.getByLabel("Apellidos").fill("E2E")
    await account.getByLabel("Correo electrónico").fill(email)
    await account.getByLabel("Contraseña", { exact: true }).fill("JovyLab123!")
    await account.locator("form").getByRole("button", { name: "Crear cuenta", exact: true }).click()

    await expect(account.getByRole("heading", { level: 1, name: "Verifica tu correo" })).toBeVisible()
    await expect(account.getByText(email)).toBeVisible()
    const { token } = await verificationMailFor(request, email)
    await account.getByLabel("Código de verificación").fill(token)
    await account.getByRole("button", { name: "Verificar código" }).click()

    await expect(account.getByRole("heading", { level: 1, name: "Hola, Cliente" })).toBeVisible()
    await expect(account.getByText(email)).toBeVisible()
    await account.getByRole("button", { name: "Cerrar sesión" }).click()
    await expect(account.getByRole("heading", { name: "Bienvenido de nuevo" })).toBeVisible()

    // Recuperación: el enlace llega por correo y permite elegir otra contraseña.
    await account.getByRole("link", { name: "¿Olvidaste tu contraseña?" }).click()
    const reset = page.locator("main")
    await expect(reset.getByRole("heading", { level: 1, name: "Recupera tu cuenta" })).toBeVisible()
    await reset.getByLabel("Correo electrónico").fill(email)
    await reset.getByRole("button", { name: "Enviar enlace" }).click()
    await expect(reset.getByText("Si el correo tiene una cuenta")).toBeVisible()
    const { url } = await resetMailFor(request, email)
    await page.goto(url)
    await expect(reset.getByRole("heading", { level: 1, name: "Elige una nueva contraseña" })).toBeVisible()
    await reset.getByLabel("Nueva contraseña").fill("NuevaClave123!")
    await reset.getByLabel("Repite la contraseña").fill("NuevaClave123!")
    await reset.getByRole("button", { name: "Cambiar contraseña" }).click()
    await expect(reset.getByText("Ya puedes usar tu nueva contraseña.")).toBeVisible()
    await mailMatchFor(request, email, /Tu contraseña cambió/i)

    // El reset vuelve a iniciar sesión; después se comprueba la clave nueva.
    await page.getByRole("link", { name: "Ir a mi cuenta" }).click()
    const resetAccount = page.locator("main")
    await expect(resetAccount.getByRole("heading", { level: 1, name: "Hola, Cliente" })).toBeVisible()
    await resetAccount.getByRole("button", { name: "Cerrar sesión" }).click()
    await resetAccount.getByLabel("Correo electrónico").fill(email)
    await resetAccount.getByLabel("Contraseña", { exact: true }).fill("NuevaClave123!")
    await resetAccount.locator("form").getByRole("button", { name: "Iniciar sesión", exact: true }).click()
    await expect(resetAccount.getByRole("heading", { level: 1, name: "Hola, Cliente" })).toBeVisible()
  })

  test("cuenta B2C confirma el correo desde el botón del enlace", async ({ page, request }) => {
    const mailpit = await request.get("http://localhost:8025/api/v1/messages").catch(() => null)
    test.skip(!mailpit?.ok(), "Mailpit no está disponible para leer el enlace de verificación")

    const email = `e2e-link+${Date.now()}@jovy.test`
    await preventAutoPromo(page)
    await page.goto("/es/cuenta")
    await page.getByRole("button", { name: /Crear cuenta/ }).click()
    const account = page.locator("main")
    await account.getByLabel("Nombre", { exact: true }).fill("Cliente")
    await account.getByLabel("Apellidos").fill("Enlace")
    await account.getByLabel("Correo electrónico").fill(email)
    await account.getByLabel("Contraseña", { exact: true }).fill("JovyLab123!")
    await account.locator("form").getByRole("button", { name: "Crear cuenta", exact: true }).click()
    await expect(account.getByRole("heading", { level: 1, name: "Verifica tu correo" })).toBeVisible()

    const { url } = await verificationMailFor(request, email)
    expect(url).toBeTruthy()
    await page.goto(url as string)
    await expect(page.getByRole("heading", { level: 1, name: "Confirma tu correo" })).toBeVisible()
    await page.getByRole("button", { name: "Confirmar mi correo" }).click()
    await expect(page.getByText("Ya puedes iniciar sesión con tu contraseña.")).toBeVisible()

    await page.goto("/es/cuenta")
    const login = page.locator("main")
    await login.getByLabel("Correo electrónico").fill(email)
    await login.getByLabel("Contraseña", { exact: true }).fill("JovyLab123!")
    await login.locator("form").getByRole("button", { name: "Iniciar sesión", exact: true }).click()
    await expect(login.getByRole("heading", { level: 1, name: "Hola, Cliente" })).toBeVisible()
    await login.getByRole("button", { name: "Cerrar sesión" }).click()
  })

  test("el cupón inválido se rechaza sin alterar los totales", async ({ page }) => {
    await page.goto("/es/productos/jovy-ositos-surtidos")
    await page.getByRole("button", { name: "Añadir al carrito" }).click()
    await expect(page.getByRole("status").filter({ hasText: "Agregado al carrito" })).toBeVisible()

    await page.goto("/es/carrito")
    const cartMain = page.locator("main")
    await expect(cartMain.getByLabel("Cupón")).toBeVisible()
    const total = cartMain.locator("aside dd").last()
    const before = await total.textContent()

    await cartMain.getByLabel("Cupón").fill("NO-EXISTE-DEMO")
    await cartMain.getByRole("button", { name: "Aplicar" }).click()
    await expect(
      page.getByRole("alert").filter({ hasText: "No pudimos aplicar el cupón" }),
    ).toBeVisible()
    await expect(total).toHaveText(before ?? "")
  })

  test("compra móvil abre drawer y checkout sin overflow", async ({ page }) => {
    await preventAutoPromo(page)
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto("/es/productos/jovy-ositos-surtidos")
    await page.getByRole("button", { name: "Añadir al carrito" }).click()
    await expect(page.getByRole("status").filter({ hasText: "Agregado al carrito" })).toBeVisible()
    await page.locator('button[aria-label^="Abrir carrito"]:visible').first().click()
    await expect(page.getByRole("dialog", { name: /1 producto/ })).toBeVisible()
    await page.getByRole("link", { name: "Finalizar compra" }).click()
    await expect(page.getByRole("heading", { level: 1, name: "Finaliza tu compra" })).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })

  test("producto no encontrado responde 404 y se mantiene alineado", async ({ page }) => {
    const response = await page.goto("/es/productos/producto-inexistente")
    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole("heading", { level: 1, name: "Producto no encontrado" }),
    ).toBeVisible()
    await expect(page.getByRole("link", { name: "Ver catálogo" })).toBeVisible()
    await expect(page.getByRole("main").getByRole("link", { name: "Ir al inicio" })).toBeVisible()
    await expectNoHorizontalOverflow(page)

    await page.setViewportSize({ width: 375, height: 812 })
    await page.reload()
    await expectNoHorizontalOverflow(page)
  })

  test("el carrusel del catálogo no expone scroll y avanza con las flechas", async ({ page }) => {
    await preventAutoPromo(page)
    await page.goto("/es")
    await page
      .locator(".category-grid-row:visible")
      .getByRole("button", { name: /Gomitas Grenetina/ })
      .click()

    const scroller = page.locator(".catalog-carousel-scroller:visible").first()
    await expect(scroller).toBeVisible()

    const metrics = await scroller.evaluate((element) => ({
      overflowX: getComputedStyle(element).overflowX,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      scrollLeft: element.scrollLeft,
    }))
    expect(metrics.overflowX).toBe("hidden")
    expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth)
    expect(metrics.scrollLeft).toBe(0)

    await page
      .locator(".catalog-carousel-shell:visible")
      .first()
      .getByRole("button", { name: "Producto siguiente" })
      .click()
    await expect.poll(() => scroller.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
  })

  test("el carrusel de líneas cambia logo y productos", async ({ page }) => {
    await preventAutoPromo(page)
    await page.goto("/es")
    await page
      .locator(".category-grid-row:visible")
      .getByRole("button", { name: /Grenetina Chamoy/ })
      .click()

    const panel = page.locator(".catalog-carousel-shell:visible").first()
    const next = panel.getByRole("button", { name: "Siguiente línea de producto" })
    if (!(await next.count())) test.skip(true, "El seed no tiene varias líneas de producto.")

    const firstProduct = panel.locator(".catalog-carousel-item").first()
    const before = (await firstProduct.innerText()).trim()
    await next.click()
    await expect
      .poll(async () => (await firstProduct.innerText()).trim())
      .not.toBe(before)
  })
})
