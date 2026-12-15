const { canvas, node, noteBox, arrowBetween } = require("./lib.cjs")

const d26 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D26", title: "Fases y gates: del expediente a la salida", state: "PROPUESTA · sin fechas comprometidas",
    question: "¿Qué dependencias de alto nivel deben cerrarse antes de autorizar la salida?",
    note: "Las 12 fases y 19 tareas se detallan en el plan exportable. Este mapa no inventa fechas ni capacidad: muestra dependencias y gates de decisión; la ruta crítica de calendario no puede calcularse sin responsables y esperas confirmadas.",
    width: 1320, height: 800,
    legendItems: [["neutral", "Fase"], ["bad", "Bloqueo"], ["pending", "Gate"], ["ok", "Cierre"]],
    body: `${put({ id: "base", x: 60, y: 220, w: 220, h: 90, title: "F01–F02 · Base", lines: ["Auditoría, arquitectura", "y evidencia reproducible"], tone: "neutral", tag: "Fase" })}
      ${put({ id: "platform", x: 340, y: 220, w: 220, h: 90, title: "F03–F06 · Plataforma", lines: ["CMS, autorización,", "sitio y catálogo"], tone: "neutral", tag: "Fase" })}
      ${put({ id: "commerce", x: 620, y: 220, w: 220, h: 90, title: "F07–F09 · Compra", lines: ["Checkout, cuenta,", "operación y pagos"], tone: "bad", tag: "Bloqueo" })}
      ${put({ id: "infra", x: 900, y: 220, w: 220, h: 90, title: "F10 · Infraestructura", lines: ["Staging, restore y", "rollback por ensayar"], tone: "pending", tag: "Gate" })}
      ${put({ id: "qa", x: 340, y: 420, w: 220, h: 90, title: "F11 · Calidad", lines: ["14/14 dos veces,", "UX y accesibilidad"], tone: "pending", tag: "Gate" })}
      ${put({ id: "release", x: 900, y: 420, w: 220, h: 90, title: "F12 · Salida", lines: ["Go/no-go, ventana", "y estabilización"], tone: "ok", tag: "Cierre" })}
      ${noteBox(60, 420, 220, 110, "Bloqueo vigente", ["504 local cerrado.", "Regresión 14/14 actual y", "aceptación de cuenta", "siguen abiertas."], "bad", "note-blocked")}
      ${link("base", "platform", { label: "base", labelAt: [310, 205], tone: "neutral" })}
      ${link("platform", "commerce", { label: "habilita", labelAt: [590, 205], tone: "neutral" })}
      ${link("platform", "qa", { from: "bottom", to: "top", label: "regresión", labelAt: [450, 365], tone: "pending" })}
      ${link("commerce", "qa", { from: "bottom", to: "top", toT: 0.73, via: [[730, 390], [500, 390]], label: "bloqueo", labelAt: [600, 382], tone: "bad" })}
      ${link("infra", "qa", { from: "left", to: "right", via: [[880, 265], [880, 465], [560, 465]], label: "infra", labelAt: [700, 455], tone: "pending" })}
      ${link("infra", "release", { from: "bottom", to: "top", label: "infra", labelAt: [1025, 365], tone: "pending" })}
      ${link("qa", "release", { from: "bottom", to: "bottom", via: [[450, 560], [1010, 560]], label: "calidad", labelAt: [700, 552], tone: "ok" })}`,
  })
})()

module.exports = [
  { id: "D26", group: "planificacion", title: "Fases y gates", svg: d26 },
]
