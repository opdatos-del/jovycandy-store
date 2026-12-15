const ref = require("./referencia.cjs")
const incremento = require("./incremento-2026-12.cjs")
const groups = {
  arquitectura: [
    ...require("./arquitectura.cjs"),
    ...require("./storefront.cjs"),
    { id: "D27", group: "arquitectura", title: "Evolución histórica", svg: ref.d27 },
  ],
  datos: [
    ...require("./datos.cjs"),
    ...incremento.filter((item) => item.group === "datos"),
    { id: "D28", group: "datos", title: "Propiedad de datos", svg: ref.d28 },
  ],
  seguridad: [
    ...require("./seguridad-v3.cjs"),
    ...incremento.filter((item) => item.group === "seguridad"),
  ],
  infraestructura: [
    ...require("./infraestructura.cjs"),
    ...require("./infraestructura-local.cjs"),
    ...incremento.filter((item) => item.group === "infraestructura"),
  ],
  procesos: [
    ...require("./procesos.cjs"),
    ...require("./procesos-compras.cjs"),
    ...incremento.filter((item) => item.group === "procesos"),
    { id: "D14", group: "procesos", title: "Publicación CMS", svg: ref.d14 },
  ],
  planificacion: [
    ...require("./planificacion.cjs"),
    { id: "D25", group: "planificacion", title: "Gantt relativo", svg: ref.d25 },
  ],
}

module.exports = groups
