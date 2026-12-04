// Verificación auxiliar. Ejecutar en Node con Playwright y Chromium disponibles,
// sin instalar dependencias en la aplicación ni iniciar ningún servidor.
const fs = require("node:fs")
const path = require("node:path")
const assert = require("node:assert/strict")
const { createHash } = require("node:crypto")
const { pathToFileURL, fileURLToPath } = require("node:url")
const repo = path.resolve(__dirname, "../../..")
const dependency = process.env.VISUAL_PLAYWRIGHT_ROOT || path.join(repo, "apps/storefront")
const { chromium } = require(require.resolve("@playwright/test", { paths: [dependency] }))
const diagrams = require("./diagramas.cjs")
const { ui } = require("./ui.cjs")
const evidence = require("./evidencias.cjs")
const output = process.argv[2]

async function verifyLinks(page) {
  const missing = await page.locator("a").evaluateAll((links) => links.filter((a) =>
    a.getAttribute("href").startsWith("#") && !document.getElementById(decodeURIComponent(a.hash.slice(1))),
  ).map((a) => a.getAttribute("href")))
  assert.deepEqual(missing, [])
  const local = await page.locator("a").evaluateAll((links) => links.map((a) => a.href))
  for (const href of local) {
    const url = new URL(href)
    if (url.protocol === "file:") assert(fs.existsSync(fileURLToPath(url)), href)
  }
}

function verifyHashes() {
  const directory = path.resolve(__dirname, "../10-evidencias")
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, "manifest.json"), "utf8"))
  for (const entry of manifest.evidencias) {
    for (const item of entry.archivos ?? []) {
      const hash = createHash("sha256").update(fs.readFileSync(path.resolve(directory, item.ruta))).digest("hex")
      assert.equal(hash, item.sha256, item.ruta)
    }
  }
}

async function verifyImages(page, root) {
  return page.locator(`${root} img`).evaluateAll(async (images) => {
    await Promise.all(images.map((image) => {
      image.loading = "eager"
      return image.decode()
    }))
    return images.length
  })
}

async function main() {
  if (output && !path.isAbsolute(output)) throw new Error("La salida opcional de PNG debe ser absoluta")
  if (output) fs.mkdirSync(output, { recursive: true })
  verifyHashes()
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_BROWSER_EXECUTABLE || undefined })
  const report = []
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
    const errors = []
    page.on("pageerror", (error) => errors.push(error.name))
    const open = (file) => page.goto(pathToFileURL(path.join(__dirname, file)).href)
    for (const diagram of diagrams) {
      await open(`svg/${diagram.id}.svg`)
      const svg = page.locator("svg")
      const receipt = await svg.evaluate((element) => {
        const box = element.viewBox.baseVal
        const labels = [...element.querySelectorAll("text")]
        const outside = labels.filter((label) => {
          const bounds = label.getBBox()
          return bounds.x < 0 || bounds.y < 0 ||
            bounds.x + bounds.width > box.width || bounds.y + bounds.height > box.height
        }).map((label) => label.textContent)
        return { width: box.width, height: box.height, count: labels.length, outside }
      })
      assert(receipt.count > 10, diagram.id)
      assert.deepEqual(receipt.outside, [], diagram.id)
      if (output) {
        await page.setViewportSize({ width: receipt.width, height: receipt.height })
        await page.screenshot({ path: path.join(output, `${diagram.id}.png`) })
      }
      report.push({ id: diagram.id, labels: receipt.count })
    }
    for (const item of [...ui, ...evidence]) {
      const widths = ui.includes(item) ? [1440, 390] : [1440]
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 })
        await open(`fichas/${item.id}.html`)
        const images = await verifyImages(page, "article")
        await verifyLinks(page)
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), item.id)
        if (output) await page.locator("article").screenshot({ path: path.join(output, `${item.id}-${width}.png`) })
        report.push({ id: item.id, width, images })
      }
    }
    for (const width of [390, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      await open("galeria.html")
      const images = await verifyImages(page, "body")
      await verifyLinks(page)
      await page.keyboard.press("Tab")
      assert(await page.evaluate(() => document.activeElement.tagName === "A" &&
        document.documentElement.scrollWidth <= innerWidth + 1), `Galería ${width}px`)
      report.push({ id: "galeria", width, images })
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
  if (output) fs.writeFileSync(path.join(output, "verificacion.json"), JSON.stringify(report, null, 2) + "\n", "utf8")
  console.log(`${report.length} comprobaciones; hashes, imágenes, enlaces y geometría verificados.`)
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
