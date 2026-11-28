#!/usr/bin/env node
/**
 * Captura evidencias visuales del storefront en un laboratorio aislado.
 *
 * Pensado para comparar ANTES y DESPUÉS del rediseño sin tocar la base de
 * desarrollo. Requiere el laboratorio de `scripts/ux-lab.mjs` levantado.
 *
 *   UX_CAPTURE_OUT=.test-results/ux-audit/before node apps/storefront/scripts/ux-capture.mjs
 *
 * Recorre catálogo → producto → carrito → checkout → confirmación y
 * cuenta (invitado, registro, historial) en escritorio, tableta y móvil.
 * Nunca imprime credenciales ni imprime contenido de `.env`.
 */
import { chromium } from "@playwright/test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const STOREFRONT = process.env.UX_LAB_STOREFRONT_URL ?? "http://localhost:3100"
const STATE_PATH = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), "JovyCandy", "ux-lab", "state.json")
const OUTPUT = path.resolve(process.env.UX_CAPTURE_OUT ?? ".test-results/ux-audit/before")
const PRODUCT = process.env.UX_LAB_PRODUCT ?? "jovy-ositos-surtidos"

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
]

function readLabState() {
  if (!fs.existsSync(STATE_PATH)) {
    throw new Error(`No hay laboratorio activo en ${STATE_PATH}. Ejecuta scripts/ux-lab.mjs start.`)
  }
  const state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"))
  if (!state.customer?.email || !state.customer?.password) {
    throw new Error("El laboratorio no expone credenciales de cliente de prueba.")
  }
  return state
}

async function settle(page, ms = 900) {
  await page.waitForLoadState("domcontentloaded").catch(() => undefined)
  await page.waitForTimeout(ms)
}

async function shot(page, viewport, name) {
  const file = path.join(OUTPUT, `${viewport.name}-${name}.png`)
  await page.screenshot({ path: file, fullPage: true })
  process.stdout.write(`  · ${path.relative(process.cwd(), file)}\n`)
}

async function fillAddress(page, locale) {
  const t = locale === "es"
  await page.getByLabel(t ? /correo electr/i : /^email$/i).first().fill("comprador@jovy.test")
  await page.getByLabel(t ? /^tel[eé]fono$/i : /phone/i).first().fill("5512345678")
  await page.getByLabel(t ? /^nombre$/i : /first name/i).first().fill("Ana")
  await page.getByLabel(t ? /apellidos/i : /last name/i).first().fill("Ruiz")
  await page.getByLabel(t ? /calle y n[uú]mero/i : /street and number/i).first().fill("Av. Reforma 123")
  await page.getByLabel(t ? /ciudad/i : /city/i).first().fill("Ciudad de M\u00e9xico")
  await page.getByLabel(t ? /^estado$/i : /^state$/i).first().fill("CDMX")
  await page.getByLabel(t ? /c[oó]digo postal/i : /postal/i).first().fill("06600")
}

async function run(viewport, locale, credentials) {
  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    locale: locale === "es" ? "es-MX" : "en-US",
    deviceScaleFactor: 1,
  })
  const page = await context.newPage()
  const t = locale === "es"
  process.stdout.write(`\n[${viewport.name}/${locale}]\n`)

  try {
    await page.goto(`${STOREFRONT}/${locale}`, { waitUntil: "domcontentloaded" })
    await settle(page)
    await shot(page, viewport, `${locale}-01-home`)

    await page.goto(`${STOREFRONT}/${locale}/catalogo`, { waitUntil: "domcontentloaded" })
    await settle(page)
    await shot(page, viewport, `${locale}-02-catalogo`)

    await page.goto(`${STOREFRONT}/${locale}/productos/${PRODUCT}`, { waitUntil: "domcontentloaded" })
    await settle(page, 1400)
    await shot(page, viewport, `${locale}-03-producto`)

    const addToCart = page.getByRole("button", { name: new RegExp(t ? "Añadir al carrito" : "Add to cart", "i") }).first()
    await addToCart.click()
    await settle(page, 1600)

    await page.goto(`${STOREFRONT}/${locale}/carrito`, { waitUntil: "domcontentloaded" })
    await settle(page, 1200)
    await shot(page, viewport, `${locale}-04-carrito`)

    await page.goto(`${STOREFRONT}/${locale}/checkout`, { waitUntil: "domcontentloaded" })
    await settle(page, 1200)
    await shot(page, viewport, `${locale}-05-checkout-paso1`)

    await fillAddress(page, locale)
    await page.getByRole("button", { name: new RegExp(t ? "continuar" : "continue", "i") }).first().click()
    await settle(page, 1800)
    await shot(page, viewport, `${locale}-06-checkout-paso2-envio`)

    const shippingRadio = page.getByRole("radio").first()
    if (await shippingRadio.count()) {
      await shippingRadio.check()
      await page.getByRole("button", { name: new RegExp(t ? "pago" : "payment", "i") }).first().click()
      await settle(page, 1800)
      await shot(page, viewport, `${locale}-07-checkout-paso3-pago`)

      await page.getByRole("button", { name: new RegExp(t ? "pedido|resumen|revisar" : "review|order", "i") }).first().click()
      await settle(page, 1800)
      await shot(page, viewport, `${locale}-08-checkout-paso4-revision`)

      if (process.env.UX_CAPTURE_ORDERS === "true") {
        await page.getByRole("button", { name: new RegExp(t ? "confirmar pedido" : "place order|confirm", "i") }).first().click()
        await page.waitForURL(/confirmacion|confirmation/, { timeout: 60_000 }).catch(() => undefined)
        await settle(page, 2500)
        await shot(page, viewport, `${locale}-09b-confirmacion`)
      }
    }

    await page.goto(`${STOREFRONT}/${locale}/cuenta`, { waitUntil: "domcontentloaded" })
    await settle(page, 1400)
    await shot(page, viewport, `${locale}-09-cuenta-invitado`)

    if (process.env.UX_CAPTURE_ORDERS === "true") {
      await page.getByLabel(t ? /correo electr/i : /^email$/i).first().fill(credentials.email)
      await page.getByLabel(t ? /contraseña/i : /password/i).first().fill(credentials.password)
      await page.getByRole("button", { name: new RegExp(t ? "entrar|iniciar" : "sign in|log in", "i") }).first().click()
      await page.getByRole("button", { name: new RegExp(t ? "cerrar sesión" : "log out|sign out", "i") })
        .first().waitFor({ timeout: 30_000 })
      await settle(page, 2500)
      await shot(page, viewport, `${locale}-10-cuenta-autenticada`)
    }
  } catch (error) {
    process.stderr.write(`  ! ${viewport.name}/${locale}: ${error instanceof Error ? error.message : error}\n`)
  } finally {
    await context.close()
    await browser.close()
  }
}

fs.mkdirSync(OUTPUT, { recursive: true })
const state = readLabState()
for (const viewport of VIEWPORTS) {
  await run(viewport, "es", state.customer)
}
await run(VIEWPORTS[0], "en", state.customer)
process.stdout.write(`\nCapturas en ${OUTPUT}\n`)
