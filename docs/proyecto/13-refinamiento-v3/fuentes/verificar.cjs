// Verificador V3.1: mide geometría real en Chromium y trata cada defecto como fallo.
const fs = require("node:fs")
const path = require("node:path")
const crypto = require("node:crypto")
const { pathToFileURL, fileURLToPath } = require("node:url")
const root = path.resolve(__dirname, "..")
const repo = path.resolve(root, "../../..")
const out = process.argv[2] ? path.resolve(process.argv[2]) : null
if (out) fs.mkdirSync(out, { recursive: true })
const { chromium } = require(require.resolve("@playwright/test", { paths: [path.join(repo, "apps/storefront")] }))
const { diagrams, retained, ux, evidence } = require("./catalogo.cjs")
const groups = require("./modelos.cjs")

const catalog = [...diagrams, ...retained]
const modelItems = Object.values(groups).flat()
const failures = []
const report = []
const fail = (id, check, detail) => failures.push({ id, check, detail: String(detail).slice(0, 700) })

const TOL = 2.5
const inRect = (p, r, pad = 0) => p[0] >= r.x - pad && p[0] <= r.x + r.w + pad && p[1] >= r.y - pad && p[1] <= r.y + r.h + pad
const contains = (outer, inner, pad = TOL) => inner.x >= outer.x - pad && inner.y >= outer.y - pad && inner.x + inner.w <= outer.x + outer.w + pad && inner.y + inner.h <= outer.y + outer.h + pad
const intersects = (a, b, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w > b.x - pad && a.y < b.y + b.h + pad && a.y + a.h > b.y - pad
const rectEdges = (r) => [
  { x: r.x, y: r.y, w: r.w, h: 0 }, { x: r.x, y: r.y + r.h, w: r.w, h: 0 },
  { x: r.x, y: r.y, w: 0, h: r.h }, { x: r.x + r.w, y: r.y, w: 0, h: r.h },
]
const distToRect = (p, r) => {
  const dx = Math.max(r.x - p[0], 0, p[0] - (r.x + r.w))
  const dy = Math.max(r.y - p[1], 0, p[1] - (r.y + r.h))
  if (dx === 0 && dy === 0) {
    return Math.min(Math.abs(p[0] - r.x), Math.abs(p[0] - (r.x + r.w)), Math.abs(p[1] - r.y), Math.abs(p[1] - (r.y + r.h)))
  }
  return Math.hypot(dx, dy)
}
const nearBorder = (p, r, tol = 5) => distToRect(p, r) <= tol && inRect(p, r, tol)
function segmentIntersectsRect(a, b, r) {
  const rr = { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }
  if (rr.w <= 0 || rr.h <= 0) return false
  if (inRect(a, rr) || inRect(b, rr)) return true
  const edges = rectEdges(rr)
  for (const e of edges) {
    if (segmentIntersectsSegment(a, b, [e.x, e.y], [e.x + e.w, e.y + e.h])) return true
  }
  return false
}
function segmentIntersectsSegment(a, b, c, d) {
  const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0])
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}
const labelBox = (t) => ({ x: t.x, y: t.y, w: t.w, h: t.h })

async function inspectSvg(page, file) {
  await page.goto(pathToFileURL(file).href)
  return page.locator("svg").evaluate((svg) => {
    const svgCTM = svg.getScreenCTM()
    const inv = svgCTM.inverse()
    const toSvg = (el, x, y) => {
      const p = new DOMPoint(x, y).matrixTransform(el.getScreenCTM()).matrixTransform(inv)
      return [p.x, p.y]
    }
    const boxOf = (el) => {
      const b = el.getBBox()
      const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => toSvg(el, x, y))
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
      return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
    }
    const view = svg.viewBox.baseVal
    const labelEls = [...svg.querySelectorAll("[data-label]")]
    const texts = [...svg.querySelectorAll("text")].map((t) => {
      const r = boxOf(t)
      const label = t.closest("[data-label]")
      const owner = t.dataset.owner || t.closest("[data-owner]")?.dataset.owner || ""
      return { text: t.textContent.trim(), ...r, owner, edge: Boolean(label), labelText: label ? label.dataset.label : "", labelKey: label ? labelEls.indexOf(label) : -1 }
    })
    const nodes = [...svg.querySelectorAll("g[data-node]")].map((g) => {
      const shape = g.querySelector("rect, path")
      const r = boxOf(shape)
      return { id: g.dataset.node, ...r, shape: g.dataset.shape || "rect", standalone: g.dataset.standalone === "1" }
    })
    const groups = [...svg.querySelectorAll("g[data-group]")].map((g) => {
      const rect = g.querySelector("rect")
      return { id: g.dataset.group, ...boxOf(rect) }
    })
    const notes = [...svg.querySelectorAll("g[data-note]")].map((g) => {
      const rect = g.querySelector("rect")
      return { id: g.dataset.note, ...boxOf(rect) }
    })
    const paths = [...svg.querySelectorAll("path.connector")].map((p, index) => {
      const len = p.getTotalLength()
      const count = Math.max(40, Math.min(240, Math.ceil(len / 5)))
      const points = Array.from({ length: count + 1 }, (_, i) => toSvg(p, ...(() => { const q = p.getPointAtLength((len * i) / count); return [q.x, q.y] })()))
      return { index, from: p.dataset.from || "", to: p.dataset.to || "", points, label: p.dataset.label || "" }
    })
    const labels = labelEls.map((g, key) => {
      const rect = g.querySelector("rect")
      const t = g.querySelector("text")
      return { key, text: g.dataset.label, box: boxOf(rect), textBox: boxOf(t) }
    })
    const ids = [...svg.querySelectorAll("[id]")].map((e) => e.id)
    return { view: [view.width, view.height], texts, nodes, groups, notes, paths, labels, ids }
  })
}

function checkSvg(id, data) {
  const { view, texts, nodes, groups, notes, paths, labels, ids } = data
  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  const ownerById = new Map([...nodes, ...notes, ...groups].map((n) => [n.id, n]))
  const dupIds = ids.filter((v, i) => ids.indexOf(v) !== i)
  if (dupIds.length) fail(id, "ids-duplicados", [...new Set(dupIds)].join(", "))

  for (const t of texts) {
    if (t.x < -0.5 || t.y < -0.5 || t.x + t.w > view[0] + 0.5 || t.y + t.h > view[1] + 0.5) fail(id, "texto-fuera-lienzo", t.text)
    if (t.owner) {
      const owner = ownerById.get(t.owner)
      if (!owner) fail(id, "propietario-inexistente", `${t.text} -> ${t.owner}`)
      else if (!contains(owner, t, 0.5)) fail(id, "texto-fuera-propietario", `${t.owner}: ${t.text}`)
      else if (owner.y + owner.h - (t.y + t.h) < 1) fail(id, "texto-al-borde", `${t.owner}: ${t.text}`)
    }
  }
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      if (intersects(texts[i], texts[j], -1)) fail(id, "texto-superpuesto", `${texts[i].text} / ${texts[j].text}`)
    }
  }
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (intersects(nodes[i], nodes[j], -0.5)) fail(id, "nodos-superpuestos", `${nodes[i].id} / ${nodes[j].id}`)
    }
  }
  for (const t of texts) {
    if (!t.owner && !t.edge) {
      for (const n of nodes) if (intersects(t, n, -1)) fail(id, "texto-sobre-nodo", `${t.text} / ${n.id}`)
      for (const n of notes) if (intersects(t, n, -1)) fail(id, "texto-sobre-nota", `${t.text} / ${n.id}`)
    }
    if (t.edge) {
      for (const n of nodes) if (intersects(t, n, -1)) fail(id, "etiqueta-sobre-nodo", `${t.text} / ${n.id}`)
    }
  }
  for (let i = 0; i < notes.length; i++) {
    for (let j = i + 1; j < notes.length; j++) if (intersects(notes[i], notes[j], -1)) fail(id, "notas-superpuestas", `${notes[i].id} / ${notes[j].id}`)
    for (const n of nodes) if (intersects(notes[i], n, -1)) fail(id, "nota-superpuesta-nodo", `${notes[i].id} / ${n.id}`)
  }
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i]
    if (g.x < -1 || g.y < -1 || g.x + g.w > view[0] + 1 || g.y + g.h > view[1] + 1) fail(id, "grupo-fuera-lienzo", g.id)
    for (let j = i + 1; j < groups.length; j++) {
      const h = groups[j]
      if (intersects(g, h, -1) && !contains(g, h) && !contains(h, g)) fail(id, "grupos-superpuestos", `${g.id} / ${h.id}`)
    }
    for (const note of notes) {
      if (intersects(g, note, -1) && !contains(g, note)) fail(id, "nota-fuera-grupo", `${note.id} / ${g.id}`)
    }
  }
  for (const node of nodes) {
    const holders = groups.filter((g) => intersects(g, node, -1))
    for (const g of holders) if (!contains(g, node)) fail(id, "nodo-fuera-grupo", `${node.id} / ${g.id}`)
  }

  const anchored = new Set()
  for (const p of paths) {
    const start = p.points[0], end = p.points[p.points.length - 1]
    const startNode = nodes.find((n) => nearBorder(start, n, 6))
    const endNode = nodes.find((n) => nearBorder(end, n, 6))
    const startGroup = groups.find((g) => nearBorder(start, g, 6))
    const endGroup = groups.find((g) => nearBorder(end, g, 6))
    const startCanvas = start[0] <= 4 || start[1] <= 4 || start[0] >= view[0] - 4 || start[1] >= view[1] - 4
    const endCanvas = end[0] <= 4 || end[1] <= 4 || end[0] >= view[0] - 4 || end[1] >= view[1] - 4
    if (!startNode && !startGroup && !startCanvas) fail(id, "conector-sin-origen", `#${p.index} ${start.map((v) => v.toFixed(1)).join(",")}`)
    if (!endNode && !endGroup && !endCanvas) fail(id, "conector-sin-destino", `#${p.index} ${end.map((v) => v.toFixed(1)).join(",")}`)
    if (p.from) {
      const expected = nodeById.get(p.from)
      if (!expected) fail(id, "conector-origen-inexistente", p.from)
      else if (!nearBorder(start, expected, 6)) fail(id, "conector-origen-mal-anclado", `#${p.index} ${p.from}`)
      else anchored.add(p.from)
    }
    if (p.to) {
      const expected = nodeById.get(p.to)
      if (!expected) fail(id, "conector-destino-inexistente", p.to)
      else if (!nearBorder(end, expected, 6)) fail(id, "conector-destino-mal-anclado", `#${p.index} ${p.to}`)
      else anchored.add(p.to)
    }
    for (let i = 0; i < p.points.length - 1; i++) {
      const a = p.points[i], b = p.points[i + 1]
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.3) continue
      for (const n of nodes) {
        if (n.id === p.from || n.id === p.to) continue
        if (segmentIntersectsRect(a, b, n)) { fail(id, "conector-atraviesa-nodo", `#${p.index} ${n.id}`); break }
      }
      for (const n of notes) {
        if (segmentIntersectsRect(a, b, n)) { fail(id, "conector-atraviesa-nota", `#${p.index} ${n.id}`); break }
      }
      for (const t of texts) {
        if (t.edge) continue
        if (segmentIntersectsRect(a, b, labelBox(t))) { fail(id, "conector-sobre-texto", `#${p.index} ${t.text}`); break }
      }
      for (const t of texts) {
        if (!t.edge) continue
        if (segmentIntersectsRect(a, b, labelBox(t))) {
          for (const l of labels) if (l.key === t.labelKey && !(t.x >= l.box.x - 1 && t.x + t.w <= l.box.x + l.box.w + 1 && t.y >= l.box.y - 1 && t.y + t.h <= l.box.y + l.box.h + 1)) fail(id, "etiqueta-fuera-fondo", `${t.text}`)
          break
        }
      }
    }
  }
  for (const l of labels) {
    for (const n of nodes) if (intersects(l.box, n, -1)) fail(id, "fondo-etiqueta-sobre-nodo", `${l.text} / ${n.id}`)
    for (const n of notes) if (intersects(l.box, n, -1)) fail(id, "fondo-etiqueta-sobre-nota", `${l.text} / ${n.id}`)
  }
  for (const node of nodes) {
    if (node.standalone) continue
    const touched = anchored.has(node.id) || paths.some((p) => nearBorder(p.points[0], node, 6) || nearBorder(p.points[p.points.length - 1], node, 6))
    if (!touched) fail(id, "nodo-desconectado", node.id)
  }
}

function fileHash(relative) {
  const file = path.resolve(root, relative)
  return fs.existsSync(file) ? crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex") : null
}

function sourceChecks() {
  const byId = new Map(modelItems.map((x) => [x.id, x]))
  for (const item of catalog) {
    const src = byId.get(item.id)
    if (!src) { fail(item.id, "fuente-inexistente", item.source); continue }
    const file = path.resolve(root, item.file)
    if (!fs.existsSync(file)) { fail(item.id, "exportacion-inexistente", item.file); continue }
    if (fs.readFileSync(file, "utf8") !== src.svg) fail(item.id, "fuente-desincronizada", item.file)
  }
  const modelIds = new Set(modelItems.map((x) => x.id))
  const catalogIds = new Set(catalog.map((x) => x.id))
  for (const id of modelIds) if (!catalogIds.has(id)) fail(id, "modelo-sin-catalogo", id)
  for (const id of catalogIds) if (!modelIds.has(id)) fail(id, "catalogo-sin-modelo", id)
}

function manifestChecks() {
  const file = path.join(root, "manifest-v3.json")
  if (!fs.existsSync(file)) return fail("manifest", "manifest-inexistente", "manifest-v3.json")
  const manifest = JSON.parse(fs.readFileSync(file, "utf8"))
  for (const section of ["diagramas", "ux", "evidencias"]) {
    for (const item of manifest[section] || []) {
      const rel = section === "diagramas" ? item.file : section === "ux" ? item.image : item.file
      const actual = fileHash(rel)
      if (!actual) fail(item.id, "recurso-manifest-inexistente", rel)
      else if (actual !== item.sha256) fail(item.id, "hash-manifest-invalido", rel)
    }
  }
  const manifestIds = new Set((manifest.diagramas || []).map((x) => x.id))
  for (const item of catalog) if (!manifestIds.has(item.id)) fail(item.id, "diagrama-fuera-manifest", item.id)
}

(async () => {
  sourceChecks()
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_BROWSER_EXECUTABLE || undefined })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
    const pageErrors = []
    page.on("pageerror", (e) => pageErrors.push(e.name))
    for (const item of catalog) {
      const file = path.resolve(root, item.file)
      const data = await inspectSvg(page, file)
      checkSvg(item.id, data)
      if (out) {
        await page.setViewportSize({ width: data.view[0], height: data.view[1] })
        await page.screenshot({ path: path.join(out, `${item.id}.png`) })
      }
      report.push({ id: item.id, nodes: data.nodes.length, groups: data.groups.length, texts: data.texts.length, connectors: data.paths.length })
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(pathToFileURL(path.join(root, "galeria.html")).href)
    await page.locator("img").evaluateAll(async (imgs) => Promise.all(imgs.map((img) => { img.loading = "eager"; return img.decode() })))
    const dupIds = await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map((e) => e.id)
      return [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))]
    })
    if (dupIds.length) fail("galeria", "ids-html-duplicados", dupIds.join(", "))
    const links = await page.locator("a").evaluateAll((as) => as.map((a) => a.href))
    for (const href of links) {
      const url = new URL(href)
      if (url.protocol === "file:" && !fs.existsSync(fileURLToPath(url))) fail("galeria", "enlace-local-roto", href)
    }
    const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).length)
    if (broken) fail("galeria", "imagenes-no-decodificadas", broken)
    for (const width of [390, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      const state = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, images: document.images.length }))
      if (state.document > width + 1) fail("galeria", "desbordamiento", `${width}px -> ${state.document}px`)
      report.push({ id: `galeria-${width}`, ...state })
    }
    if (pageErrors.length) fail("galeria", "errores-pagina", pageErrors.join(", "))
  } finally {
    await browser.close()
  }
  manifestChecks()
  const result = {
    fecha: "2026-12-12",
    version: "3.1.1",
    baseVisual: "cf44962b84034e2af37fe9022e683d339c688d39",
    commitDocumental: "cf44962b84034e2af37fe9022e683d339c688d39",
    diagrams: catalog.length,
    retained: retained.length,
    checks: report.length,
    summary: { failures: failures.length, byCheck: [...new Set(failures.map((f) => f.check))].map((c) => ({ check: c, count: failures.filter((f) => f.check === c).length })) },
    failures,
    report,
  }
  fs.writeFileSync(path.join(root, "reportes", "validacion.json"), JSON.stringify(result, null, 2) + "\n", "utf8")
  console.log(`${report.length} recursos; ${failures.length} fallos`)
  for (const f of failures) console.log(`- ${f.id} [${f.check}] ${f.detail}`)
  if (failures.length) process.exitCode = 1
})().catch((error) => {
  console.error(error.stack || error.message)
  process.exitCode = 1
})
