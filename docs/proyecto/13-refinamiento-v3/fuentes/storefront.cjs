const { canvas, group, node, noteBox, arrowBetween } = require("./lib.cjs")

const d05 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D05", title: "Storefront: lectura pública, mutación y sesión", state: "AS-IS · C4 componentes",
    question: "¿Qué parte del storefront renderiza, cuál muta y dónde se guarda la identidad?",
    note: "Las páginas RSC leen catálogo y contenido desde el servidor; los Route Handlers concentran mutaciones. Las cookies HttpOnly cruzan la frontera navegador-servidor, pero no sustituyen la autorización de Medusa: la Store API verifica canal, propiedad y disponibilidad.",
    width: 1320, height: 900,
    legendItems: [["front", "Next / navegador"], ["back", "Store API"], ["data", "Cookie"]],
    body: `${group({ id: "browser", x: 40, y: 180, w: 300, h: 480, title: "NAVEGADOR", tone: "front" })}
      ${put({ id: "public", x: 65, y: 225, w: 250, h: 80, title: "Páginas públicas", lines: ["Inicio, catálogo y ficha"], tone: "front", tag: "Interfaz", inGroup: "browser" })}
      ${put({ id: "account", x: 65, y: 370, w: 250, h: 80, title: "Cuenta y carrito", lines: ["Formularios y acciones"], tone: "front", tag: "Interfaz", inGroup: "browser" })}
      ${group({ id: "cookie-boundary", x: 360, y: 180, w: 170, h: 480, title: "FRONTERA DE SESIÓN", tone: "data" })}
      ${put({ id: "cookies", x: 370, y: 300, w: 150, h: 160, title: "Cookies HttpOnly", lines: ["carrito", "sesión", "pedido completado"], tone: "data", tag: "Datos", inGroup: "cookie-boundary" })}
      ${group({ id: "next", x: 540, y: 180, w: 340, h: 480, title: "NEXT.JS · SERVIDOR", tone: "front" })}
      ${put({ id: "render", x: 565, y: 225, w: 290, h: 85, title: "App Router / RSC", lines: ["Render y lectura server-side"], tone: "front", tag: "Interfaz", inGroup: "next" })}
      ${put({ id: "bff", x: 565, y: 350, w: 290, h: 85, title: "Route Handlers / BFF", lines: ["Mutación, origen y sesión"], tone: "front", tag: "Aplicación", inGroup: "next" })}
      ${put({ id: "adapters", x: 565, y: 475, w: 290, h: 85, title: "lib/medusa · adaptadores", lines: ["Cliente server-side y cookies"], tone: "back", tag: "Aplicación", inGroup: "next" })}
      ${group({ id: "medusa", x: 900, y: 180, w: 380, h: 480, title: "MEDUSA · STORE API", tone: "back" })}
      ${put({ id: "store", x: 925, y: 225, w: 330, h: 90, title: "Store API", lines: ["Catálogo, contenido y canales"], tone: "back", tag: "API", inGroup: "medusa" })}
      ${put({ id: "auth", x: 925, y: 360, w: 330, h: 90, title: "Customer Auth", lines: ["Token, identidad y propiedad"], tone: "back", tag: "API", inGroup: "medusa" })}
      ${noteBox(925, 490, 330, 100, "Lectura", ["La caché es una optimización; no concede acceso", "ni reemplaza la comprobación de canal y propiedad."], "neutral", "note-cache")}
      ${link("public", "render", { label: "GET / render", labelAt: [440, 255], tone: "front" })}
      ${link("account", "cookies", { label: "envía", labelAt: [345, 398], tone: "data" })}
      ${link("cookies", "bff", { label: "", labelAt: [540, 475], tone: "data" })}
      ${link("render", "adapters", { from: "right", to: "right", via: [[880, 267], [880, 520]], label: "consulta", labelAt: [866, 330], tone: "back" })}
      ${link("bff", "adapters", { from: "bottom", to: "top", label: "usa", labelAt: [730, 458], tone: "back" })}
      ${link("adapters", "store", { from: "right", to: "left", via: [[890, 517], [890, 267]], label: "REST", labelAt: [882, 300], tone: "back" })}
      ${link("adapters", "auth", { from: "right", to: "left", via: [[905, 530], [905, 405]], label: "token", labelAt: [865, 460], tone: "back" })}`,
  })
})()

module.exports = [{ id: "D05", group: "arquitectura", title: "Storefront y BFF", svg: d05 }]
