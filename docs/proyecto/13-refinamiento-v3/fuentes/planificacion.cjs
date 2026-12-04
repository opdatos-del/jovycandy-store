const { canvas, group, node, noteBox, arrow, legend } = require("./lib.cjs")

const d26 = canvas({
  id: "D26", title: "Fases y gates: del expediente a la salida", state: "PROPUESTA · sin fechas comprometidas",
  question: "¿Qué dependencias de alto nivel deben cerrarse antes de autorizar la salida?",
  note: "Las 12 fases y 19 tareas se detallan en el plan exportable. Este mapa no inventa fechas ni capacidad: muestra dependencias y gates de decisión; la ruta crítica de calendario no puede calcularse sin responsables y esperas confirmadas.",
  width: 1320, height: 880,
  legendItems: [["neutral", "Fase"], ["bad", "Bloqueo"], ["pending", "Gate"], ["ok", "Cierre"]],
  body: `${group({ x: 40, y: 180, w: 1240, h: 420, title: "DEPENDENCIAS DE FASE", tone: "neutral" })}
    ${node({ id: "base", x: 70, y: 240, w: 210, h: 95, title: "F01–F02 · Base", lines: ["Auditoría, arquitectura", "y evidencia reproducible"], tone: "neutral", tag: "Fase" })}
    ${node({ id: "build", x: 340, y: 240, w: 210, h: 95, title: "F03–F06 · Plataforma", lines: ["CMS, autorización,", "sitio y catálogo"], tone: "neutral", tag: "Fase" })}
    ${node({ id: "commerce", x: 610, y: 240, w: 210, h: 95, title: "F07–F09 · Compra", lines: ["Checkout, cuenta,", "operación y pagos"], tone: "bad", tag: "Bloqueo" })}
    ${node({ id: "environments", x: 880, y: 240, w: 210, h: 95, title: "F10 · Infraestructura", lines: ["Staging, restore y", "rollback por ensayar"], tone: "pending", tag: "Gate" })}
    ${node({ id: "qa", x: 340, y: 440, w: 210, h: 95, title: "F11 · Calidad", lines: ["14/14 dos veces,", "UX y accesibilidad"], tone: "pending", tag: "Gate" })}
    ${node({ id: "release", x: 880, y: 440, w: 210, h: 95, title: "F12 · Salida", lines: ["Go/no-go, ventana", "y estabilización"], tone: "ok", tag: "Cierre" })}
    ${arrow([[280, 287], [340, 287]], "base", { tone: "neutral" })}
    ${arrow([[550, 287], [610, 287]], "habilita", { tone: "neutral" })}
    ${arrow([[820, 287], [880, 287]], "entorno", { tone: "pending" })}
    ${arrow([[550, 305], [550, 440]], "regresión", { tone: "pending" })}
    ${arrow([[940, 335], [940, 440]], "infra", { tone: "pending" })}
    ${arrow([[760, 287], [880, 487]], "servicios", { tone: "pending" })}
    ${arrow([[550, 487], [880, 487]], "calidad", { tone: "ok" })}
    ${noteBox(70, 620, 440, 55, "Lectura", ["F07 no avanza mientras el 504 post-orden y la aceptación de cuenta sigan abiertos."], "bad")}
    ${noteBox(540, 620, 620, 55, "Condición de salida", ["F12 requiere evidencia de F10, F11, servicios externos y aceptación de negocio."], "neutral")}`,
})

module.exports = [
  { id: "D26", group: "planificacion", title: "Fases y gates", svg: d26 },
]
