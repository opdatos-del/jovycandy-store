const fs = require("node:fs")
const path = require("node:path")
const crypto = require("node:crypto")
const { diagrams, retained, ux, evidence } = require("./catalogo.cjs")
const root = path.resolve(__dirname, "..")
const hash = (relative) => {
  const file = path.resolve(root, relative)
  return fs.existsSync(file) ? crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex") : null
}
const esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
const groups = ["Arquitectura", "Procesos", "Datos", "Seguridad", "Infraestructura", "Planificación", "Storefront", "Medusa Admin", "Evidencias"]
const badge = (state) => `<span class="badge ${/TO-BE|PROPUESTA|PENDIENTE|FALLO|NO DESPLEGADO/i.test(state) ? "warn" : "ok"}">${esc(state)}</span>`
const diagramCard = (d) => `<article class="card diagram" id="${d.id}">
  <header><span class="id">${d.id}${d.version ? " · " + d.version : ""}</span>${badge(d.state)}<h3>${esc(d.n)}</h3><p>${esc(d.note)}</p></header>
  <a class="preview" href="${d.file}" aria-label="Abrir ${esc(d.id)} a tamaño completo"><img src="${d.file}" alt="${esc(d.id + " · " + d.n)}" loading="lazy"></a>
  <footer><span>${esc(d.task)}</span><a href="${d.file}">SVG / ampliar</a><a href="${d.source}">Fuente</a><a href="${d.doc}">Documento</a></footer>
</article>`
const uxCard = (u) => `<article class="card ux" id="${u.id}">
  <header><span class="id">${u.id} · V3.1</span>${badge(u.state)}<h3>${esc(u.n)}</h3><p>${esc(u.note)}</p></header>
  <a class="preview" href="${u.source}" aria-label="Abrir lámina ${esc(u.id)}"><img src="${u.image}" alt="${esc(u.id + " · " + u.n)}" loading="lazy"></a>
  <footer><span>${esc(u.group)} · ${esc(u.task)}</span><a href="${u.source}">Lámina / wireflow</a><a href="${u.doc}">Documento</a></footer>
</article>`
const evidenceCard = (e, index) => `<article class="card evidence" id="${e.id}-${index}">
  <header><span class="id">${e.id} · evidencia</span><span class="badge real">CAPTURA REAL</span><h3>${esc(e.n)}</h3><p>${esc(e.note)}</p></header>
  <a class="preview" href="${e.file}"><img src="${e.file}" alt="${esc(e.id + " · " + e.n)}" loading="lazy"></a>
  <footer><span>${esc(e.task)} · ${esc(e.req)}</span><a href="${e.file}">PNG original</a><a href="${e.doc}">Lámina anotada</a></footer>
</article>`
const all = [...diagrams, ...retained]
const sections = groups.map((group) => {
  const items = all.filter((d) => d.group === group)
  const uxItems = ux.filter((d) => d.group === group)
  const evidenceItems = evidence.filter((e) => e.group === group)
  if (!items.length && !uxItems.length && !evidenceItems.length) return ""
  const content = group === "Storefront" ? uxItems.map(uxCard).join("")
    : group === "Medusa Admin" ? uxItems.map(uxCard).join("")
      : group === "Evidencias" ? evidenceItems.map(evidenceCard).join("")
        : items.map(diagramCard).join("")
  return `<section class="chapter" id="${group.toLowerCase().replaceAll(" ", "-")}"><div class="section-head"><p class="eyebrow">Colección vigente / ${esc(group)}</p><h2>${esc(group)}</h2><p>${group === "Evidencias" ? "Capturas reales conservadas; los mockups no sustituyen la ejecución." : group === "Storefront" || group === "Medusa Admin" ? "Wireflows V3.1 con pantallas independientes; las capturas reales mandan." : "Fuentes editables y SVG revisados; cada tarjeta indica su documento y límite."}</p></div><div class="grid">${content}</div></section>`
}).join("\n")
const blockers = `<section class="chapter" id="bloqueos"><div class="section-head"><p class="eyebrow">Límites de la colección</p><h2>Bloqueos y material no promovido</h2><p>Estos recursos se conservan para trazabilidad, no como evidencia de una capacidad aprobada.</p></div><div class="notes">
<p><b>D23 logística y D24 fiscal:</b> dependen de proveedor y contrato; permanecen como propuesta histórica.</p>
<p><b>D30 y D31:</b> D30 es redundante con D19; D31 queda sustituido por D32/D33 y la distinción de entornos.</p>
<p><b>Admin observado:</b> login, accesos, welcome y productos. Inventario, hero, eventos, galería, contactos y preparación de pedidos siguen sin captura actual.</p>
<p><b>Visual Manager pendiente:</b> swap/zoom/none en storefront, herencia persistida, fallback por overlay y movimiento reducido medido.</p>
<p><b>Release:</b> el 504 del runner local tiene causa y cierre documentados; la regresión 14/14 sobre la línea base actual sigue pendiente. El dictamen sigue siendo NO-GO.</p>
</div></section>`
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JovyCandy 3.0 · Galería vigente V3</title><link rel="stylesheet" href="galeria.css"></head><body>
<header class="mast"><div class="wrap"><div><p class="eyebrow">Expediente B2C · Colección vigente V3.1</p><h1>JovyCandy 3.0<br>lectura visual verificable</h1><p class="lead">Arquitectura, procesos, datos, infraestructura y evidencia real. Una sola entrada: V3.1.1. Las colecciones V1 y V2 quedan como historial, no como selección recomendada.</p><nav class="jump" aria-label="Secciones">${groups.map(g => `<a href="#${g.toLowerCase().replaceAll(" ", "-")}">${esc(g)}</a>`).join("")}<a href="#bloqueos">Bloqueos</a></nav></div><img src="../../../apps/storefront/public/assets/brand/logo/jovy-logo-240.webp" alt="Jovy" width="150" height="75"></div></header>
<main class="wrap">${sections}${blockers}<footer class="foot"><a href="../README.md">Volver al expediente</a><a href="AUDITORIA-V3.md">Auditoría V3</a><a href="REVISION-SEMANTICA.md">Revisión semántica</a><a href="RESULTADOS-VALIDACION.md">Validación</a><span>Base funcional cf44962 · V3.1.1 · incremento 2026-12-12</span></footer></main>
</body></html>`
fs.writeFileSync(path.join(root, "galeria.html"), html, "utf8")
const manifest = {
  version: "3.1.1", fecha: "2026-12-12", baseVisual: "cf44962b84034e2af37fe9022e683d339c688d39", commitDocumental: "cf44962b84034e2af37fe9022e683d339c688d39",
  seleccion: "vigente", diagramas: all.map(d => ({ ...d, sha256: hash(d.file) })), ux: ux.map(u => ({ ...u, sha256: hash(u.image) })), evidencias: evidence.map(e => ({ ...e, sha256: hash(e.file) })),
  bloqueos: ["D23", "D24", "D30", "D31", "admin-inventario", "admin-hero", "admin-eventos", "admin-galeria", "admin-contactos", "admin-roles", "admin-pedidos", "visual-manager-storefront", "staging-remoto"]
}
fs.writeFileSync(path.join(root, "manifest-v3.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8")
console.log(`${all.length} diagramas, ${ux.length} UX, ${evidence.length} capturas`)
