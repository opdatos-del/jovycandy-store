const { canvas, group, node, noteBox, arrow, arrowBetween, diamond, lifeline, seqRow } = require("./lib.cjs")

const d16 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D16", title: "Product Card Visual Manager: configuración, medios y render", state: "AS-IS · arquitectura",
    question: "¿Qué se guarda en Medusa y qué decide el storefront para pintar una tarjeta?",
    note: "El Admin guarda metadata de producto o preset de familia. El File Module conserva medios y entrega URLs; la Store API proyecta la configuración. El storefront resuelve el modo y renderiza la tarjeta. La vista previa del Admin replica el efecto, no importa el componente de la tienda.",
    width: 1320, height: 980,
    legendItems: [["front", "Admin / Storefront"], ["back", "Medusa"], ["data", "Medios / metadata"]],
    body: `${group({ id: "admin", x: 40, y: 180, w: 360, h: 460, title: "MEDUSA ADMIN · CONFIGURACIÓN", tone: "front" })}
      ${put({ id: "widget", x: 65, y: 220, w: 310, h: 100, title: "Widget de presentación", lines: ["Preset · efecto · fondo · duración", "Vista previa y guardado compartido"], tone: "front", tag: "Interfaz", inGroup: "admin" })}
      ${put({ id: "media", x: 65, y: 350, w: 310, h: 90, title: "Carril de medios", lines: ["PNG/WebP · firma · MIME · tamaño"], tone: "front", tag: "Interfaz", inGroup: "admin" })}
      ${noteBox(65, 470, 310, 140, "Metadata y preset", ["card_hover_* en metadata del producto", "o card_preset en la familia.", "El storefront recibe la proyección."], "data", "note-metadata")}
      ${group({ id: "persistence", x: 430, y: 180, w: 360, h: 460, title: "MEDUSA · PERSISTENCIA", tone: "back" })}
      ${put({ id: "adminapi", x: 455, y: 220, w: 310, h: 90, title: "Admin API Jovy", lines: ["Guardar metadata y preset"], tone: "back", tag: "API", inGroup: "persistence" })}
      ${put({ id: "file", x: 455, y: 350, w: 310, h: 90, title: "File Module", lines: ["URL pública del archivo"], tone: "data", tag: "Datos", inGroup: "persistence" })}
      ${put({ id: "store", x: 455, y: 470, w: 310, h: 90, title: "Store API", lines: ["Proyecta metadata y familia"], tone: "back", tag: "API", inGroup: "persistence" })}
      ${group({ id: "next", x: 820, y: 180, w: 460, h: 620, title: "NEXT · RESOLUCIÓN Y TARJETA", tone: "front" })}
      ${put({ id: "resolver", x: 845, y: 220, w: 410, h: 100, title: "Resolver puro", lines: ["parseCardVisualOverrides → resolveCardVisual", "producto → familia → global → zoom"], tone: "back", tag: "Aplicación", inGroup: "next" })}
      ${put({ id: "component", x: 845, y: 350, w: 410, h: 100, title: "ProductCardVisual", lines: ["Capas base, swap, overlay y fallback", "data-visual y variables CSS"], tone: "front", tag: "Interfaz", inGroup: "next" })}
      ${put({ id: "css", x: 845, y: 480, w: 410, h: 90, title: "CSS de tarjeta", lines: ["opacity · transform · duración · hover"], tone: "front", tag: "Interfaz", inGroup: "next" })}
      ${noteBox(845, 600, 410, 120, "Dos fallbacks distintos", ["Resolución: swap/layered sin URL → zoom antes de renderizar.", "Render: onError retira la capa fallida; la base ausente muestra placeholder."], "neutral", "note-fallbacks")}
      ${link("widget", "adminapi", { label: "guarda", labelAt: [415, 253], tone: "back" })}
      ${link("media", "file", { label: "sube", labelAt: [415, 383], tone: "data" })}
      ${link("adminapi", "store", { from: "bottom", to: "right", via: [[775, 310], [775, 560], [765, 560]], label: "proyecta", labelAt: [790, 330], tone: "back" })}
      ${link("file", "store", { from: "bottom", to: "top", label: "URL", labelAt: [625, 458], tone: "data" })}
      ${link("store", "resolver", { from: "right", to: "left", via: [[800, 515], [800, 270]], label: "metadata", labelAt: [800, 300], tone: "back" })}
      ${link("resolver", "component", { from: "bottom", to: "top", label: "config", labelAt: [1065, 338], tone: "front" })}
      ${link("component", "css", { from: "bottom", to: "top", label: "estilo", labelAt: [1065, 468], tone: "front" })}`,
  })
})()

const d16a = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const putD = (spec) => { n[spec.id] = spec; return diamond(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D16A", title: "Resolución del efecto: precedencia, cuatro modos y dos fallbacks", state: "AS-IS · algoritmo",
    question: "¿Qué ocurre cuando falta una URL o cuando una imagen falla en el navegador?",
    note: "Precedencia: override explícito > preset de producto > preset de familia > global > zoom. El resolver nunca lanza: una entrada inválida cae en zoom. Un error de carga no cambia data-visual; retira la capa swap/overlay o muestra el placeholder de la imagen base.",
    width: 1320, height: 1060,
    legendItems: [["front", "Resolución"], ["ok", "Modo final"], ["bad", "Error de render"], ["pending", "Sin recurso"]],
    body: `${put({ id: "parse", x: 60, y: 220, w: 220, h: 80, title: "parseCardVisualOverrides", lines: ["Solo card_hover_* válidas"], tone: "front", tag: "Paso 1" })}
      ${putD({ id: "override", x: 330, y: 210, w: 180, h: 100, title: "¿Override explícito?", tone: "front" })}
      ${putD({ id: "product", x: 560, y: 210, w: 180, h: 100, title: "¿Preset de producto?", tone: "front" })}
      ${putD({ id: "family", x: 790, y: 210, w: 180, h: 100, title: "¿Preset de familia?", tone: "front" })}
      ${putD({ id: "global", x: 1020, y: 210, w: 180, h: 100, title: "¿Global?", tone: "front" })}
      ${put({ id: "zoom", x: 1020, y: 360, w: 180, h: 70, title: "Fallback seguro", lines: ["zoom · jovy-default"], tone: "ok", tag: "Resultado" })}
      ${put({ id: "mode", x: 330, y: 380, w: 220, h: 80, title: "Modo efectivo", lines: ["explícito o preset resuelto"], tone: "back", tag: "Paso 2" })}
      ${putD({ id: "asset", x: 600, y: 470, w: 220, h: 100, title: "¿Recurso requerido?", tone: "pending" })}
      ${put({ id: "safe", x: 860, y: 470, w: 200, h: 90, title: "Cambiar a zoom", lines: ["swap sin URL", "layered sin overlay"], tone: "ok", tag: "Fallback resolución" })}
      ${put({ id: "render", x: 600, y: 650, w: 220, h: 90, title: "ProductCardVisual", lines: ["data-visual y capas"], tone: "front", tag: "Paso 3" })}
      ${put({ id: "error", x: 860, y: 650, w: 200, h: 90, title: "onError de capa", lines: ["retira swap/overlay", "data-visual no cambia"], tone: "bad", tag: "Fallback render" })}
      ${put({ id: "placeholder", x: 1090, y: 650, w: 180, h: 90, title: "Base ausente", lines: ["placeholder JOVY"], tone: "bad", tag: "Fallback render" })}
      ${put({ id: "modes", x: 330, y: 820, w: 940, h: 80, title: "Modos finales", lines: ["zoom: escala 1.04 · swap: crossfade · layered: overlay + bolsa · none: sin transición"], tone: "ok", tag: "Salida" })}
      ${noteBox(60, 650, 480, 120, "Dos fallbacks", ["Resolución: falta un recurso requerido → zoom antes de renderizar.", "Render: falla una capa → se retira; falla la base → placeholder."], "neutral", "note-two-fallbacks")}
      ${link("parse", "override", { label: "lee", labelAt: [305, 253], tone: "front" })}
      ${link("override", "mode", { from: "bottom", to: "top", label: "sí", labelAt: [420, 345], tone: "front" })}
      ${link("override", "product", { from: "right", to: "left", label: "no", labelAt: [535, 253], tone: "front" })}
      ${link("product", "mode", { from: "bottom", to: "top", via: [[650, 350], [400, 350]], label: "sí", labelAt: [650, 345], tone: "front" })}
      ${link("product", "family", { from: "right", to: "left", label: "no", labelAt: [765, 253], tone: "front" })}
      ${link("family", "mode", { from: "bottom", to: "top", via: [[880, 360], [440, 360]], label: "sí", labelAt: [880, 355], tone: "front" })}
      ${link("family", "global", { from: "right", to: "left", label: "no", labelAt: [995, 253], tone: "front" })}
      ${link("global", "mode", { from: "bottom", to: "top", via: [[1110, 340], [480, 340]], label: "sí", labelAt: [1080, 335], tone: "front" })}
      ${link("global", "zoom", { from: "bottom", to: "top", label: "no", labelAt: [1140, 330], tone: "ok" })}
      ${link("mode", "asset", { from: "bottom", to: "left", via: [[440, 510], [600, 510]], label: "evalúa", labelAt: [520, 500], tone: "pending" })}
      ${link("asset", "safe", { label: "falta", labelAt: [840, 450], tone: "pending" })}
      ${link("asset", "render", { from: "bottom", to: "top", label: "sí", labelAt: [725, 610], tone: "front" })}
      ${link("render", "error", { label: "falla", labelAt: [840, 620], tone: "bad" })}
      ${link("render", "modes", { from: "bottom", to: "top", label: "aplica", labelAt: [725, 785], tone: "front" })}
      ${link("error", "placeholder", { label: "", tone: "bad" })}
      ${link("error", "modes", { from: "bottom", to: "top", label: "retira capa", labelAt: [960, 780], tone: "bad" })}
      ${link("safe", "modes", { from: "bottom", to: "top", via: [[960, 600], [540, 600], [540, 820]], label: "resultado", labelAt: [700, 592], tone: "ok" })}
      ${link("placeholder", "modes", { from: "bottom", to: "top", label: "placeholder", labelAt: [1180, 780], tone: "bad" })}`,
  })
})()

const d19 = (() => {
  const note = {
    id: "D19", title: "Checkout 200 y consulta posterior 504", state: "CERRADO LOCAL · causa en runner",
    question: "¿Qué se observó y cuál fue la causa local del bloqueo?",
    noteText: "Las dos corridas históricas terminaron 11/14; el 504 ocurrió a los 12.5 s y 12.1 s. La causa local fue el runner: pipes de stdout/stderr sin lector mientras el padre ejecutaba Playwright con spawnSync. Redirigir los logs a archivo permitió tres campañas 14/14. No fue un deadlock de PostgreSQL; la regresión sobre la nueva línea base sigue pendiente.",
  }
  const rows = [
    [270, 170, 480, "1 POST /api/checkout/complete", "front"],
    [315, 480, 800, "2 POST /store/carts/:id/complete", "back"],
    [360, 480, 170, "3 200 checkout", "ok"],
    [410, 170, 480, "4 GET /api/account/orders?limit=1", "front"],
    [455, 480, 800, "5 GET /store/orders?limit=1", "back"],
  ]
  return canvas({
    ...{ id: note.id, title: note.title, state: note.state, question: note.question }, note: note.noteText, width: 1320, height: 1200,
    legendItems: [["front", "Cliente / BFF"], ["back", "Store API"], ["bad", "504 histórico"], ["pending", "Causa en runner"]],
    body: `${lifeline({ x: 170, top: 185, bottom: 700, name: "Navegador", sub: "cuenta", tone: "front" })}
      ${lifeline({ x: 480, top: 185, bottom: 700, name: "Next BFF", sub: "/api/account/orders", tone: "front" })}
      ${lifeline({ x: 800, top: 185, bottom: 700, name: "Medusa Store API", sub: "GET /store/orders", tone: "back" })}
      ${lifeline({ x: 1110, top: 185, bottom: 700, name: "Zona interna", sub: "sin instrumentación", tone: "pending" })}
      ${rows.map(([y, a, b, label, tone]) => seqRow({ y, fromX: a, toX: b, label, tone })).join("")}
      ${seqRow({ y: 500, fromX: 800, toX: 1110, label: "6 consulta enviada", tone: "back" })}
      <g data-note="sin-respuesta" data-box="1010,540,210,150"><rect x="1010" y="540" width="210" height="150" rx="8" fill="#f3f0e6" fill-opacity="0.8" stroke="#78510d" stroke-dasharray="6 4"/><text x="1025" y="565" class="noteTitle" fill="#78510d" data-owner="sin-respuesta">BLOQUEO DEL RUNNER</text><text x="1025" y="588" class="noteText" data-owner="sin-respuesta">12.1–12.5 s sin estado</text><text x="1025" y="607" class="noteText" data-owner="sin-respuesta">pipes de log sin lector.</text><text x="1025" y="626" class="noteText" data-owner="sin-respuesta">No fue deadlock SQL.</text></g>
      ${seqRow({ y: 700, fromX: 480, toX: 170, label: "7 504 · 12.5 s / 12.1 s", tone: "bad" })}
      ${noteBox(60, 760, 390, 190, "HECHOS OBSERVADOS", ["Checkout HTTP 200 antes de la consulta.", "Dos clústeres: 11/14 en cada uno.", "BFF: 504 a 12.5 s y 12.1 s.", "Endpoint variable al acumular logs."], "bad", "facts")}
      ${noteBox(470, 760, 390, 190, "CAUSA LOCAL", ["Pipes stdout/stderr sin lector.", "Padre bloqueado por spawnSync.", "Buffer lleno: el hijo deja de escribir.", "No hubo deadlock SQL demostrado."], "pending", "cause")}
      ${noteBox(880, 760, 380, 190, "CIERRE Y LÍMITE", ["Logs directos a archivo.", "Tres campañas 14/14 y limpieza.", "Regresión nueva línea base pendiente.", "No generalizar a servidores remotos."], "ok", "closure")}
      ${noteBox(60, 980, 1200, 70, "Alcance de esta campaña", ["D19 conserva el incidente histórico. D40 explica la causa local; la regresión funcional sobre la línea base vigente se comprueba por separado."], "neutral", "scope")}`,
  })
})()

const d22 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const putD = (spec) => { n[spec.id] = spec; return diamond(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D22", title: "Stripe sandbox: estados y recuperación", state: "TO-BE / evidencia histórica",
    question: "¿Qué alternativas debe manejar el pago antes de completar un pedido?",
    note: "El contrato implementado exige claves test, PostgreSQL local aislado y webhook. La evidencia histórica incluyó autorización, captura, reembolso, rechazo y webhook; el 3DS visual y la revalidación sobre la línea base actual siguen pendientes. Producción no está autorizada.",
    width: 1320, height: 900,
    legendItems: [["ok", "Éxito"], ["pending", "Incierto"], ["bad", "Rechazo"], ["back", "Pago"]],
    body: `${put({ id: "cart", x: 60, y: 220, w: 220, h: 80, title: "Carrito listo", lines: ["email · envío · líneas"], tone: "front", tag: "Precondición" })}
      ${put({ id: "session", x: 300, y: 220, w: 220, h: 80, title: "Sesión de pago", lines: ["amount · currency · cartVersion"], tone: "back", tag: "Pago" })}
      ${putD({ id: "action", x: 540, y: 210, w: 200, h: 100, title: "¿3DS / acción?", tone: "pending" })}
      ${put({ id: "authorized", x: 780, y: 220, w: 200, h: 80, title: "Autorizado", lines: ["capture:false"], tone: "back", tag: "Estado" })}
      ${put({ id: "capture", x: 1020, y: 220, w: 200, h: 80, title: "Captura", lines: ["verify + capture"], tone: "back", tag: "Estado" })}
      ${put({ id: "expired", x: 60, y: 360, w: 200, h: 80, title: "Sesión expirada", lines: ["volver al carrito"], tone: "bad", tag: "Alternativa" })}
      ${put({ id: "uncertain", x: 300, y: 360, w: 220, h: 86, title: "Resultado incierto", lines: ["no repetir cobro", "consultar estado"], tone: "pending", tag: "Alternativa" })}
      ${put({ id: "declined", x: 540, y: 360, w: 200, h: 80, title: "Rechazo", lines: ["no completar · informar"], tone: "bad", tag: "Alternativa" })}
      ${put({ id: "complete", x: 780, y: 360, w: 200, h: 80, title: "Completar pedido", lines: ["verify + complete"], tone: "back", tag: "Paso" })}
      ${put({ id: "reconcile", x: 300, y: 500, w: 220, h: 80, title: "Conciliar", lines: ["webhook · estado · reintento"], tone: "pending", tag: "Recuperación" })}
      ${put({ id: "duplicate", x: 540, y: 500, w: 200, h: 80, title: "Evento duplicado", lines: ["idempotencia · no duplicar"], tone: "pending", tag: "Borde" })}
      ${put({ id: "order", x: 780, y: 500, w: 200, h: 80, title: "Pedido único", lines: ["vínculo cart-order"], tone: "ok", tag: "Resultado" })}
      ${put({ id: "refund", x: 1020, y: 500, w: 200, h: 80, title: "Reembolso", lines: ["conciliación histórica"], tone: "ok", tag: "Post-pago" })}
      ${noteBox(60, 500, 200, 150, "Evidencia", ["Histórico: 7 comprobaciones.", "E2E conectado parcial: falta 3DS visual.", "Línea base actual: no revalidada."], "neutral", "note-evidence")}
      ${link("cart", "session", { label: "inicia", labelAt: [290, 205], tone: "back" })}
      ${link("session", "action", { label: "requiere", labelAt: [520, 190], tone: "pending" })}
      ${link("action", "authorized", { label: "ok", labelAt: [760, 205], tone: "ok" })}
      ${link("session", "uncertain", { from: "bottom", to: "top", label: "timeout", labelAt: [430, 330], tone: "pending" })}
      ${link("session", "expired", { from: "left", to: "right", via: [[280, 260], [280, 400]], label: "expira", labelAt: [280, 330], tone: "bad" })}
      ${link("action", "declined", { from: "bottom", to: "top", label: "no", labelAt: [660, 335], tone: "bad" })}
      ${link("authorized", "capture", { label: "captura", labelAt: [1000, 205], tone: "back" })}
      ${link("capture", "complete", { from: "bottom", to: "top", via: [[1120, 330], [880, 330]], label: "verifica", labelAt: [1000, 322], tone: "back" })}
      ${link("complete", "order", { from: "bottom", to: "top", label: "200", labelAt: [900, 470], tone: "ok" })}
      ${link("order", "refund", { label: "reembolso", labelAt: [1000, 490], tone: "ok" })}
      ${link("uncertain", "reconcile", { from: "bottom", to: "top", label: "consulta", labelAt: [430, 470], tone: "pending" })}
      ${link("reconcile", "duplicate", { label: "evento", labelAt: [530, 485], tone: "pending" })}
      ${link("reconcile", "complete", { from: "top", to: "left", via: [[410, 480], [700, 480], [700, 440], [780, 440]], label: "verifica", labelAt: [600, 472], tone: "pending" })}
      ${link("duplicate", "order", { label: "idempotencia", labelAt: [760, 600], tone: "pending" })}`,
  })
})()

module.exports = [
  { id: "D16", group: "procesos", title: "Visual Manager: arquitectura", svg: d16 },
  { id: "D16A", group: "procesos", title: "Visual Manager: resolución", svg: d16a },
  { id: "D19", group: "procesos", title: "Incidencia 504", svg: d19 },
  { id: "D22", group: "procesos", title: "Stripe sandbox", svg: d22 },
]
