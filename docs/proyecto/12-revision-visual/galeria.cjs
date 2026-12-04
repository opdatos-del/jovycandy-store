// Genera la galería HTML navegable y las fichas visuales sin dependencias externas.
const fs = require("node:fs")
const path = require("node:path")
const diagrams = require("./diagramas.cjs")
const { ui, components } = require("./ui.cjs")
const evidences = require("./evidencias.cjs")
const directory = __dirname
const groups = [
  ["arquitectura","Arquitectura"],["procesos","Procesos"],["infraestructura","Infraestructura"],["datos","Datos"],["plan","Plan"],
  ["storefront","Storefront"],["medusa","Medusa Admin"],["evidencias","Evidencias funcionales y de pruebas"],["pendientes","Material histórico y bloqueos"],
]
const logo = "../../../apps/storefront/public/assets/brand/logo/jovy-logo-240.webp"
const frame = (id, title, state, desc, payload, links) => `<article id="${id}" class="case"><header><p class="eyebrow">${id} · V2</p><h3>${title}</h3><p><span class="badge">${state}</span></p><p>${desc}</p></header>${payload}<footer class="toolbar">${links.map(([href,name])=>`<a href="${href}">${name}</a>`).join("")}</footer></article>`
const chart = (d) => frame(d.id,d.title,d.state,d.question,`<div class="canvas"><a href="svg/${d.id}.svg" aria-label="Abrir ${d.title} a tamaño completo"><img src="svg/${d.id}.svg" alt="${d.title}. ${d.note}" loading="lazy"></a></div>`,[[`svg/${d.id}.svg`,"Ampliar / SVG"],["diagramas.cjs","Fuente editable"],[d.ref,"Documento"]])
const mock = (u) => frame(u.id,u.title,u.state,u.desc,`<div class="representation">${u.html}</div><div class="wire-frame"><h4>Wireframe funcional · ${u.task}</h4>${components(u.wire,u.id)}</div>`,[[`fichas/${u.id}.html`,"Abrir lámina"],["ui.cjs","Fuente editable"],[u.ref,"Documento"]])
const evidence = (e) => frame(e.id,e.title,"CAPTURA REAL · laboratorio",e.desc,`<p class="caption">${e.group} · 2026-12-03 · dev 24a3565 · ${e.task} / ${e.requirement} · Playwright / PostgreSQL efímero</p><div class="evidence">${e.items.map(([file,...notes])=>`<figure><a href="capturas/${file}"><img src="capturas/${file}" loading="lazy" alt="${notes[0]}"></a><figcaption><ul>${notes.map(n=>`<li>${n}</li>`).join("")}</ul></figcaption></figure>`).join("")}</div>`,[[`fichas/${e.id}.html`,"Abrir lámina"],["evidencias.cjs","Fuente de anotaciones"],["../10-evidencias/manifest.json","Manifest"]])
const chapters = groups.map(([id,label]) => {
  let content = diagrams.filter(d=>d.group===label).map(chart).join("")
  if (id==="storefront" || id==="medusa") content=ui.filter(u=>u.group===label).map(mock).join("")
  if (id==="evidencias") content=evidences.map(evidence).join("")+`<p><a href="../08-pruebas-calidad/RESULTADOS.md">Resultados por ejecución y fallo 504 observado</a>. El flujo comercial no se declaró aprobado al capturar la tarjeta.</p>`
  if (id==="plan") content+=`<p><a href="../03-arquitectura/svg/diagramas-renderizados-25.svg">D25 · Gantt relativo, referencia conservada</a> · <a href="../01-gestion/CRONOGRAMA.md">Supuestos de calendario</a></p>`
  if (id==="pendientes") content=`<div class="status-list"><p><b>Archivo histórico:</b> <a href="../03-arquitectura/DIAGRAMAS.md">Mermaid y SVG originales</a>, <a href="../04-diseno-ux-ui/mockups.html">30 láminas originales</a> y <a href="../10-evidencias/CAPTURAS.md">capturas anteriores</a>. Conservar trazabilidad; no usarlos como selección V2.</p><p><b>Bloqueos:</b> <a href="AUDITORIA-VISUAL.md">ver resultado individual y cobertura que falta</a>.</p></div>`
  const layout = id === "arquitectura" || id === "procesos" || id === "infraestructura" || id === "datos" ? "case-grid diagrams" : id === "storefront" || id === "medusa" ? "case-grid ux" : "case-grid wide"
  return `<section id="${id}" class="chapter"><p class="eyebrow">Expediente gráfico / ${id}</p><h2>${label}</h2><div class="${layout}">${content}</div></section>`
}).join("\n")
const page = (title, content, classification = "") => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · JovyCandy 3.0</title><link rel="stylesheet" href="galeria.css"></head>
<body class="${classification}">${classification ? "" : `<header class="top"><div class="shell"><div><p class="eyebrow">Expediente B2C · Colección V2</p><h1>${title}</h1><p>Arquitectura, representaciones funcionales y evidencia ejecutada. Línea base dev · 24a3565 · 3 dic 2026.</p><nav class="shortcuts" aria-label="Secciones">${groups.map(([id,label])=>`<a href="#${id}">${label}</a>`).join("")}</nav></div><img src="${logo}" alt="Jovy" width="128" height="64" fetchpriority="high"></div></header>`}
<main class="shell">${content}<p class="page-footer"><a href="../README.md">Volver al expediente</a> · <a href="SISTEMA-VISUAL.md">Convenciones</a> · <a href="AUDITORIA-VISUAL.md">Auditoría</a></p></main></body></html>\n`
fs.writeFileSync(path.join(directory,"galeria.html"),page("Centro de documentación visual",chapters),"utf8")
const sheets = path.join(directory,"fichas")
fs.mkdirSync(sheets,{recursive:true})
for (const [item, renderer] of [...ui.map(item=>[item,mock]),...evidences.map(item=>[item,evidence])]) {
  const individual = renderer(item)
    .replace(`<h3>${item.title}</h3>`,`<h1>${item.title}</h1>`)
    .replace(`<a href="fichas/${item.id}.html">Abrir lámina</a>`,`<a href="galeria.html#${item.id}">Volver a la galería</a>`)
  const html = page(item.title,`<section class="chapter">${individual}</section>`,"single-figure")
    .replace("<head>",'<head><base href="../">')
  fs.writeFileSync(path.join(sheets,`${item.id}.html`),html,"utf8")
}
