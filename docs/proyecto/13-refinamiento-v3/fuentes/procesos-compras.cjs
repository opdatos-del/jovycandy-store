const { canvas, group, node, noteBox, arrow, arrowBetween, diamond } = require("./lib.cjs")

const d17 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const putD = (spec) => { n[spec.id] = spec; return diamond(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D17", title: "Compra B2C: del producto al pedido y sus alternativas", state: "AS-IS · flujo LAB",
    question: "¿Dónde se detiene una compra y cómo se evita confirmar dos veces?",
    note: "El flujo LAB usa pago manual o total cero; Stripe se documenta en D22. Un producto no vendible no crea línea. Un pago inválido no completa; un total o sesión obsoletos devuelven 409. Una respuesta incierta no autoriza otro cobro: se consulta el pedido. La creación de carrito y las guardas viven en el backend.",
    width: 1320, height: 1400,
    legendItems: [["front", "Comprador"], ["back", "Next / Medusa"], ["bad", "Rechazo"], ["pending", "Incierto"]],
    body: `${put({ id: "product", x: 70, y: 210, w: 240, h: 80, title: "Producto publicado", lines: ["Store API · canal Jovy"], tone: "front", tag: "Inicio" })}
      ${put({ id: "add", x: 70, y: 320, w: 240, h: 80, title: "Añadir al carrito", lines: ["getOrCreateCart · región MXN"], tone: "front", tag: "Paso 1" })}
      ${putD({ id: "sellable", x: 70, y: 430, w: 240, h: 100, title: "¿Vendible y con stock?", tone: "pending" })}
      ${put({ id: "error", x: 390, y: 440, w: 230, h: 80, title: "Error comercial", lines: ["No crear línea; informar"], tone: "bad", tag: "Alternativa" })}
      ${put({ id: "cart", x: 70, y: 570, w: 240, h: 80, title: "Carrito e identidad", lines: ["Invitado o cliente válido"], tone: "front", tag: "Paso 2" })}
      ${put({ id: "address", x: 70, y: 680, w: 240, h: 80, title: "Dirección y envío", lines: ["POST address · GET options"], tone: "back", tag: "Paso 3" })}
      ${put({ id: "shipping", x: 70, y: 790, w: 240, h: 80, title: "Método de envío", lines: ["POST shipping-method"], tone: "back", tag: "Paso 4" })}
      ${putD({ id: "payment", x: 70, y: 900, w: 240, h: 100, title: "¿Proveedor y total?", tone: "pending" })}
      ${put({ id: "rejected", x: 390, y: 900, w: 230, h: 80, title: "Pago inválido", lines: ["no completar · informar"], tone: "bad", tag: "Alternativa" })}
      ${put({ id: "stale", x: 660, y: 900, w: 230, h: 80, title: "Pago obsoleto", lines: ["409 · revisar total"], tone: "bad", tag: "Alternativa" })}
      ${put({ id: "complete", x: 390, y: 1040, w: 230, h: 80, title: "Completar pedido", lines: ["availability + integridad"], tone: "back", tag: "Paso 5" })}
      ${put({ id: "order", x: 660, y: 1040, w: 230, h: 80, title: "Pedido creado", lines: ["cookie · carrito limpio"], tone: "ok", tag: "Resultado" })}
      ${put({ id: "uncertain", x: 930, y: 1040, w: 230, h: 80, title: "Resultado incierto", lines: ["503: consultar; no repetir pago"], tone: "pending", tag: "Alternativa" })}
      ${put({ id: "post", x: 930, y: 1160, w: 230, h: 80, title: "Posventa", lines: ["GET orders puede fallar 504"], tone: "bad", tag: "Incidencia D19" })}
      ${noteBox(390, 200, 560, 100, "Guardas y duplicados", ["El backend valida canal, variante y stock antes de crear la línea.", "El vínculo cart-order devuelve el mismo pedido; el BFF sólo reintenta tras 503/504."], "neutral", "note-guards")}
      ${noteBox(390, 600, 560, 120, "Pago inválido y pago obsoleto", ["Proveedor rechazado o total distinto: no completar; volver al resumen.", "Pago manual o total cero sólo en laboratorio; Stripe en D22.", "Un retorno del navegador no confirma por sí solo el pedido."], "pending", "note-payment")}
      ${link("product", "add", { from: "bottom", to: "top", label: "añade", labelAt: [344, 295], tone: "front" })}
      ${link("add", "sellable", { from: "bottom", to: "top", label: "valida", labelAt: [344, 405], tone: "back" })}
      ${link("sellable", "error", { from: "right", to: "left", label: "no", labelAt: [350, 465], tone: "bad" })}
      ${link("sellable", "cart", { from: "bottom", to: "top", label: "sí", labelAt: [210, 550], tone: "front" })}
      ${link("cart", "address", { from: "bottom", to: "top", label: "login", labelAt: [344, 655], tone: "front" })}
      ${link("address", "shipping", { from: "bottom", to: "top", label: "datos", labelAt: [344, 765], tone: "back" })}
      ${link("shipping", "payment", { from: "bottom", to: "top", label: "opción", labelAt: [344, 875], tone: "back" })}
      ${link("payment", "rejected", { from: "right", to: "left", label: "inválido", labelAt: [350, 935], tone: "bad" })}
      ${link("payment", "complete", { from: "bottom", to: "left", via: [[190, 1080], [390, 1080]], label: "válido", labelAt: [260, 1025], tone: "back" })}
      ${link("complete", "order", { label: "200", labelAt: [640, 1065], tone: "ok" })}
      ${link("complete", "stale", { from: "right", to: "left", via: [[640, 1060], [640, 940]], label: "409", labelAt: [640, 1000], tone: "bad" })}
      ${link("complete", "uncertain", { from: "bottom", to: "left", via: [[505, 1140], [900, 1140], [900, 1080]], label: "503/504", labelAt: [800, 1132], tone: "pending" })}
      ${link("uncertain", "post", { from: "bottom", to: "top", label: "consulta", labelAt: [1060, 1140], tone: "bad" })}`,
  })
})()

module.exports = [{ id: "D17", group: "procesos", title: "Compra B2C", svg: d17 }]
