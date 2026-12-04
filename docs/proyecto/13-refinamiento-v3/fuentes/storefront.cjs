const { canvas, group, node, noteBox, arrow, legend } = require("./lib.cjs")

const d05 = canvas({
  id: "D05", title: "Storefront: lectura pública, mutación y sesión", state: "AS-IS · C4 componentes",
  question: "¿Qué parte del storefront renderiza, cuál muta y dónde se guarda la identidad?",
  note: "Las páginas leen catálogo y CMS desde el servidor. Las mutaciones pasan por Route Handlers; las cookies HttpOnly y la validación de origen no sustituyen la autorización de Medusa.",
  width: 1320, height: 900,
  legendItems: [["front", "Next"], ["back", "Store API"], ["data", "Cookie"]],
  body: `${group({ x: 40, y: 180, w: 280, h: 500, title: "NAVEGADOR", tone: "front" })}
    ${node({ id: "public", x: 65, y: 225, w: 230, h: 80, title: "Páginas públicas", lines: ["Inicio, catálogo y ficha"], tone: "front" })}
    ${node({ id: "account", x: 65, y: 360, w: 230, h: 80, title: "Cuenta y carrito", lines: ["Formularios y acciones"], tone: "front" })}
    ${group({ x: 350, y: 180, w: 450, h: 500, title: "NEXT.JS · SERVIDOR", tone: "front" })}
    ${node({ id: "render", x: 375, y: 225, w: 400, h: 82, title: "App Router / RSC", lines: ["Render y consultas de catálogo y CMS"], tone: "front", tag: "Interfaz" })}
    ${node({ id: "bff", x: 375, y: 345, w: 400, h: 82, title: "Route Handlers / BFF", lines: ["Mutación, origen y sesión"], tone: "front", tag: "Aplicación" })}
    ${node({ id: "api", x: 375, y: 465, w: 400, h: 82, title: "lib/medusa · adaptadores", lines: ["Cliente server-side y cookies"], tone: "back", tag: "Aplicación" })}
    ${node({ id: "cookies", x: 375, y: 585, w: 400, h: 66, title: "Cookies HttpOnly", lines: ["carrito · sesión · pedido completado"], tone: "data", tag: "Datos" })}
    ${group({ x: 830, y: 180, w: 450, h: 500, title: "MEDUSA · STORE API", tone: "back" })}
    ${node({ id: "store", x: 855, y: 225, w: 400, h: 82, title: "Store API · catálogo y carrito", lines: ["Región, precio, disponibilidad y mutaciones"], tone: "back", tag: "API" })}
    ${node({ id: "auth", x: 855, y: 345, w: 400, h: 82, title: "Customer Auth", lines: ["Token, identidad y propiedad"], tone: "back", tag: "API" })}
    ${node({ id: "cms", x: 855, y: 465, w: 400, h: 82, title: "Contenido publicado", lines: ["Store Jovy: home, hero y páginas"], tone: "back", tag: "API" })}
    ${noteBox(855, 575, 400, 80, "Lectura", ["La caché es una optimización; no concede", "acceso ni reemplaza la comprobación de canal."], "neutral")}
    ${arrow([[295, 265], [375, 265]], "GET", { tone: "front" })}
    ${arrow([[295, 400], [375, 386]], "fetch", { tone: "front" })}
    ${arrow([[575, 307], [575, 345]], "delega", { tone: "front" })}
    ${arrow([[575, 427], [575, 465]], "usa", { tone: "back" })}
    ${arrow([[575, 507], [575, 585]], "firma", { tone: "data" })}
    ${arrow([[775, 265], [855, 265]], "REST", { tone: "back" })}
    ${arrow([[775, 507], [805, 507], [805, 386], [855, 386]], "sesión", { tone: "back" })}
    ${arrow([[775, 507], [815, 507], [815, 506], [855, 506]], "contenido", { tone: "back" })}`,
})

module.exports = [{ id: "D05", group: "arquitectura", title: "Storefront y BFF", svg: d05 }]
