const { canvas, node, noteBox, arrow, arrowBetween, lifeline, seqRow, altFrame } = require("./lib.cjs")

const d14 = canvas({
  id: "D14", title: "Del borrador editorial al sitio público", state: "AS-IS · publicación condicionada",
  question: "¿Quién publica y cómo se refleja el cambio en el storefront?",
  note: "La revalidación no publica contenido por sí misma. Si está deshabilitada o falla, queda la expiración normal de caché. Las ramas de permiso válido y rechazo son alternativas: no se ejecutan en secuencia.",
  width: 1320, height: 960,
  legendItems: [["front", "Editor / Next"], ["back", "Admin / CMS"], ["ok", "Rama válida"], ["bad", "Rechazo"]],
  body: `${lifeline({ x: 130, top: 185, bottom: 720, name: "Editor Jovy", sub: "contenido", tone: "front" })}
    ${lifeline({ x: 420, top: 185, bottom: 720, name: "Medusa Admin", sub: "sesión y RBAC", tone: "back" })}
    ${lifeline({ x: 720, top: 185, bottom: 720, name: "Backend / CMS", sub: "persistencia", tone: "back" })}
    ${lifeline({ x: 1050, top: 185, bottom: 720, name: "Next storefront", sub: "caché e ISR", tone: "front" })}
    ${seqRow({ y: 260, fromX: 130, toX: 420, label: "1 editar y solicitar publicación", tone: "front" })}
    ${seqRow({ y: 310, fromX: 420, toX: 720, label: "2 mutación por Admin API", tone: "back" })}
    ${altFrame({ x: 300, y: 335, w: 880, h: 235, title: "alt · permiso válido", tone: "ok" })}
    ${seqRow({ y: 390, fromX: 720, toX: 420, label: "3 persistir publicación", tone: "back" })}
    ${seqRow({ y: 430, fromX: 720, toX: 1050, label: "4 POST /api/revalidate (si habilitado)", tone: "back" })}
    ${seqRow({ y: 470, fromX: 1050, toX: 720, label: "5 consultar contenido publicado", tone: "front" })}
    ${seqRow({ y: 510, fromX: 720, toX: 1050, label: "6 entregar sólo publicado", tone: "back" })}
    ${seqRow({ y: 545, fromX: 1050, toX: 130, label: "7 página pública con el cambio", tone: "ok" })}
    ${altFrame({ x: 300, y: 590, w: 680, h: 95, title: "else · sin permiso", tone: "bad" })}
    ${seqRow({ y: 645, fromX: 720, toX: 420, label: "3b 403 · rechazar y terminar", tone: "bad" })}`,
})

const d25 = canvas({
  id: "D25", title: "Secuencia relativa de trabajo", state: "REFERENCIA · sin fechas comprometidas",
  question: "¿En qué orden relativo se agrupan las actividades, sin convertirlo en calendario?",
  note: "Los bloques son relativos y no representan fechas, capacidad ni compromiso contractual. La duración gráfica es ilustrativa; el plan exportable conserva el detalle de tareas.",
  width: 1320, height: 810,
  legendItems: [["neutral", "Evidencia"], ["pending", "Gates"], ["ok", "Cierre"]],
  body: `<g data-group="gantt-zone" data-box="40,180,1240,420"><rect x="40" y="180" width="1240" height="420" rx="12" fill="#edf1f4" fill-opacity="0.45" stroke="#42566a" stroke-opacity="0.4"/><text x="54" y="202" class="groupLabel" fill="#42566a">BLOQUES RELATIVOS</text>
    ${[["Bloque 01", 120], ["Bloque 02", 300], ["Bloque 03", 480], ["Bloque 04", 660], ["Bloque 05", 840], ["Bloque 06", 1020]].map(([label, x]) => `<text x="${x}" y="232" class="noteText">${label}</text><path d="M${x} 240V560" stroke="#cfdae4"/>`).join("")}
    ${[["A Expediente y diagnóstico", 120, 250, 180, "#42566a"], ["B Verificación y reglas", 300, 290, 180, "#42566a"], ["C QA sandbox y staging", 480, 330, 180, "#78510d"], ["D Aceptación y recuperación", 660, 370, 180, "#78510d"], ["E Ventana y estabilización", 840, 410, 180, "#285f4c"]].map(([label, x, y, w, color]) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="4" fill="${color}" fill-opacity="0.16" stroke="${color}"/><text x="${x + 10}" y="${y + 20}" class="noteText" fill="${color}" data-owner="gantt-zone">${label}</text>`).join("")}
    <path d="M120 560H1200" stroke="#42566a" fill="none" marker-end="url(#arrow-neutral)"/><text x="640" y="582" text-anchor="middle" class="noteText" data-owner="gantt-zone">orden relativo de trabajo · no es calendario</text></g>
    ${noteBox(60, 620, 1200, 55, "Límite", ["La barra no fija fechas ni responsables; el cronograma comprometido requiere capacidad y esperas confirmadas."], "neutral", "note-d25")}`,
})

const d27 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D27", title: "Del sitio histórico a JovyCandy 3.0", state: "HISTÓRICO · referencia",
    question: "¿Qué se preservó y qué dejó de ser parte del runtime?",
    note: "Los proyectos históricos se consultan como referencia; no se vinculan por red, código ni base de datos. La paridad es funcional y visual, no una dependencia de ejecución.",
    width: 1320, height: 740,
    legendItems: [["neutral", "Histórico"], ["front", "Referencia"], ["ok", "JovyCandy 3.0"]],
    body: `${put({ id: "web", x: 60, y: 220, w: 260, h: 110, title: "web-jovycandy", lines: ["React · Vite · ES/EN", "Sitio corporativo histórico"], tone: "neutral", tag: "Histórico", inGroup: "" })}
      ${put({ id: "admin", x: 60, y: 370, w: 260, h: 110, title: "admin-webjovy", lines: ["React/Mantine · Express", "CMS histórico · MySQL"], tone: "neutral", tag: "Histórico" })}
      ${put({ id: "visual", x: 390, y: 220, w: 260, h: 110, title: "Referencia visual", lines: ["Identidad, medios y navegación", "Sin dependencia de ejecución"], tone: "front", tag: "Referencia" })}
      ${put({ id: "functional", x: 390, y: 370, w: 260, h: 110, title: "Referencia funcional", lines: ["Paridad y flujos editoriales", "Sin importar usuarios ni secretos"], tone: "front", tag: "Referencia" })}
      ${put({ id: "store", x: 760, y: 220, w: 280, h: 110, title: "Storefront JovyCandy 3.0", lines: ["Next.js · ES/EN", "Sitio corporativo y compra B2C"], tone: "ok", tag: "Actual" })}
      ${put({ id: "medusa", x: 760, y: 370, w: 280, h: 110, title: "Medusa v2 en JovyCandy", lines: ["Admin nativo y extensiones", "CMS y comercio · PostgreSQL"], tone: "ok", tag: "Actual" })}
      ${link("web", "visual", { label: "análisis", labelAt: [355, 205], tone: "neutral" })}
      ${link("admin", "functional", { label: "análisis", labelAt: [355, 355], tone: "neutral" })}
      ${link("visual", "store", { label: "paridad", labelAt: [685, 205], tone: "ok" })}
      ${link("functional", "medusa", { label: "reconstrucción", labelAt: [685, 355], tone: "ok" })}
      ${noteBox(60, 530, 980, 70, "Sin dependencia de runtime", ["No hay red, código, base de datos ni secretos compartidos con los proyectos históricos."], "neutral", "note-d27")}`,
  })
})()

const d28 = canvas({
  id: "D28", title: "Quién es dueño de cada dato editorial", state: "AS-IS · matriz de autoridad",
  question: "¿Dónde vive el contenido y cómo se separa de precio, stock y pedido?",
  note: "Matriz de autoridad, no un diagrama de flujo. Los módulos Jovy conservan contenido y políticas; el comercio nativo conserva producto, variante, precio, inventario y pedido. Los vínculos son Module Links o IDs.",
  width: 1320, height: 840,
  legendItems: [["back", "Módulo Jovy"], ["data", "Comercio nativo"], ["pending", "Control / medio"]],
  body: `${node({ id: "content", x: 60, y: 210, w: 280, h: 110, title: "Contenido y portada", lines: ["jovy-content · jovy-marketing", "Página, hero, banners y avisos"], tone: "back", tag: "Aplicación", standalone: true })}
    ${node({ id: "events", x: 60, y: 350, w: 280, h: 110, title: "Eventos y marca", lines: ["jovy-events · jovy-brand", "Novedades, galería y logos"], tone: "back", tag: "Aplicación", standalone: true })}
    ${node({ id: "contacts", x: 60, y: 490, w: 280, h: 110, title: "Atención y lanzamientos", lines: ["jovy-contacts · jovy-launches", "Solicitudes y catálogo"], tone: "back", tag: "Aplicación", standalone: true })}
    ${node({ id: "catalogue", x: 390, y: 210, w: 280, h: 110, title: "Taxonomía y ficha", lines: ["jovy-catalogue", "jovy-product-editorial"], tone: "back", tag: "Aplicación", standalone: true })}
    ${node({ id: "authz", x: 390, y: 350, w: 280, h: 110, title: "Acceso administrativo", lines: ["jovy-authz", "Roles, política y auditoría"], tone: "back", tag: "Aplicación", standalone: true })}
    ${node({ id: "customer", x: 390, y: 490, w: 280, h: 110, title: "Espacio del cliente", lines: ["jovy-customer-space", "Listas, ajustes y avisos"], tone: "back", tag: "Aplicación", standalone: true })}
    ${node({ id: "commerce", x: 740, y: 210, w: 280, h: 110, title: "Comercio nativo", lines: ["Producto, variante y precio", "Inventario y pedidos"], tone: "data", tag: "Datos", standalone: true })}
    ${node({ id: "access", x: 740, y: 350, w: 280, h: 110, title: "Controles de acceso", lines: ["Admin: RBAC; Store: propiedad", "Cada canal tiene identidad propia"], tone: "data", tag: "Control", standalone: true })}
    ${node({ id: "media", x: 740, y: 490, w: 280, h: 110, title: "Medios", lines: ["File Module · local / S3", "Referencia por ID o URL"], tone: "data", tag: "Datos", standalone: true })}
    ${noteBox(60, 640, 960, 60, "Regla de autoridad", ["La ficha editorial no duplica precio, stock ni SKU; el comercio nativo sigue siendo la autoridad comercial."], "neutral", "note-d28")}`,
})

module.exports = { d14, d25, d27, d28 }
