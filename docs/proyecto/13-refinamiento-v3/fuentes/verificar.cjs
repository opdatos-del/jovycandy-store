// Verificación V3: DOM/SVG real, no estimación por número de caracteres.
const fs = require("node:fs")
const path = require("node:path")
const assert = require("node:assert/strict")
const { pathToFileURL, fileURLToPath } = require("node:url")
const root = path.resolve(__dirname, "..")
const repo = path.resolve(root, "../../..")
const out = process.argv[2] ? path.resolve(process.argv[2]) : null
if (out) fs.mkdirSync(out, { recursive: true })
const { chromium } = require(require.resolve("@playwright/test", { paths: [path.join(repo, "apps/storefront")] }))
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, "salida.json"), "utf8"))
const retained = [
  "../12-revision-visual/svg/D14.svg",
  "../12-revision-visual/svg/D27.svg",
  "../12-revision-visual/svg/D28.svg",
  "../03-arquitectura/svg/diagramas-renderizados-25.svg",
]

function resolveRelative(file) {
  return path.resolve(root, file)
}

async function inspectSvg(page, file) {
  await page.goto(pathToFileURL(file).href)
  return page.locator("svg").evaluate((svg) => {
    const view = svg.viewBox.baseVal
    const texts = [...svg.querySelectorAll("text")].map((t) => {
      const r = t.getBBox()
      return {
        text: t.textContent, x: r.x, y: r.y, w: r.width, h: r.height,
        owner: t.dataset.owner || "", edge: Boolean(t.closest("[data-label]")),
      }
    })
    const nodes = [...svg.querySelectorAll("g[data-node]")].map((g) => {
      const [x, y, w, h] = g.dataset.box.split(",").map(Number)
      return { id: g.dataset.node, x, y, w, h }
    })
    const paths = [...svg.querySelectorAll("path.connector")].map((p) => {
      const len = p.getTotalLength()
      return Array.from({ length: 81 }, (_, i) => {
        const q = p.getPointAtLength((len * i) / 80)
        return [q.x, q.y]
      })
    })
    return { view: [view.width, view.height], texts, nodes, paths }
  })
}

function geometry(receipt) {
  const { view, texts, nodes, paths } = receipt
  const outside = texts.filter(t => t.x < 0 || t.y < 0 || t.x + t.w > view[0] || t.y + t.h > view[1])
  const ownerOutside = texts.filter((t) => {
    if (!t.owner) return false
    const n = nodes.find(n => n.id === t.owner)
    return n && (t.x < n.x - 1 || t.y < n.y - 1 || t.x + t.w > n.x + n.w + 1 || t.y + t.h > n.y + n.h + 1)
  })
  const overlaps = []
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j]
    if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y) overlaps.push([a.text, b.text])
  }
  const nodeOverlaps = []
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j]
    if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y) nodeOverlaps.push([a.id, b.id])
  }
  const crossings = []
  for (const points of paths) for (const n of nodes) {
    // Ignora la proximidad a los extremos: una arista nace/muere en el borde.
    const hit = points.some(([x, y], i) =>
      i > 4 && i < points.length - 5 &&
      x > n.x + 2 && x < n.x + n.w - 2 && y > n.y + 2 && y < n.y + n.h - 2,
    )
    if (hit) crossings.push(n.id)
  }
  return { outside, ownerOutside, overlaps, nodeOverlaps, crossings: [...new Set(crossings)] }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_BROWSER_EXECUTABLE || undefined })
  const report = []
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
    const pageErrors = []
    page.on("pageerror", e => pageErrors.push(e.name))
    for (const item of catalog) {
      const receipt = await inspectSvg(page, resolveRelative(item.file))
      const g = geometry(receipt)
      assert.equal(g.outside.length, 0, `${item.id}: texto fuera del lienzo`)
      assert.equal(g.ownerOutside.length, 0, `${item.id}: texto fuera del nodo`)
      assert.equal(g.overlaps.length, 0, `${item.id}: texto superpuesto`)
      assert.equal(g.nodeOverlaps.length, 0, `${item.id}: nodos superpuestos`)
      if (out) {
        await page.setViewportSize({ width: receipt.view[0], height: receipt.view[1] })
        await page.screenshot({ path: path.join(out, `${item.id}.png`) })
      }
      report.push({ id: item.id, ...g, nodes: receipt.nodes.length, texts: receipt.texts.length })
    }
    for (const relative of retained) {
      const file = resolveRelative(relative)
      assert(fs.existsSync(file), relative)
      const receipt = await inspectSvg(page, file)
      const g = geometry(receipt)
      report.push({ id: path.basename(relative, ".svg"), retained: true, ...g, nodes: receipt.nodes.length, texts: receipt.texts.length })
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(pathToFileURL(path.join(root, "galeria.html")).href)
    await page.locator("img").evaluateAll(async imgs => {
      await Promise.all(imgs.map((img) => { img.loading = "eager"; return img.decode() }))
    })
    const links = await page.locator("a").evaluateAll(as => as.map(a => a.href))
    for (const href of links) {
      const url = new URL(href)
      if (url.protocol === "file:") assert(fs.existsSync(fileURLToPath(url)), href)
    }
    for (const width of [390, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      const geometry = await page.evaluate(() => ({
        viewport: innerWidth,
        document: document.documentElement.scrollWidth,
        images: document.images.length,
      }))
      assert(geometry.document <= width + 1, `Galería desbordada a ${width}`)
      report.push({ id: `galeria-${width}`, ...geometry })
    }
    assert.equal(pageErrors.length, 0)
  } finally {
    await browser.close()
  }
  const result = {
    fecha: "2026-12-04", baseVisual: "24a3565", commitDocumental: "ede989a",
    diagrams: catalog.length, retained: retained.length,
    checks: report.length, report,
  }
  fs.writeFileSync(path.join(root, "reportes", "validacion.json"), JSON.stringify(result, null, 2) + "\n", "utf8")
  console.log(`${report.length} comprobaciones; ${catalog.length} V3 + ${retained.length} conservados`)
})().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
