const { canvas, group, node, noteBox, arrow, diamond, legend } = require("./lib.cjs")

const d17 = canvas({
  id: "D17", title: "Compra B2C: del producto al pedido y sus alternativas", state: "AS-IS · flujo LAB",
  question: "¿Dónde se detiene una compra y cómo se evita confirmar dos veces?",
  note: "El flujo LAB usa pago manual o total cero; Stripe se documenta en D22. Una respuesta incierta no autoriza otro cobro: se consulta el pedido. La creación de carrito y las guardas viven en el backend.",
  width: 1320, height: 1280,
  legendItems: [["front", "Comprador"], ["back", "Next / Medusa"], ["bad", "Rechazo"], ["pending", "Incierto"]],
  body: `${node({ id: "product", x: 70, y: 210, w: 250, h: 80, title: "Producto publicado", lines: ["Store API · canal Jovy"], tone: "front", tag: "Inicio" })}
    ${node({ id: "cart", x: 70, y: 320, w: 250, h: 80, title: "Añadir al carrito", lines: ["getOrCreateCart · región MXN"], tone: "front", tag: "Paso 1" })}
    ${diamond({ id: "sellable", x: 70, y: 430, w: 250, h: 100, title: "¿Vendible y con stock?", tone: "pending" })}
    ${node({ id: "error", x: 390, y: 440, w: 230, h: 80, title: "Error comercial", lines: ["No crear línea; informar"], tone: "bad", tag: "Alternativa" })}
    ${node({ id: "identity", x: 70, y: 570, w: 250, h: 80, title: "Carrito e identidad", lines: ["Invitado o cliente válido"], tone: "front", tag: "Paso 2" })}
    ${node({ id: "address", x: 70, y: 680, w: 250, h: 80, title: "Dirección y envío", lines: ["POST address · GET options"], tone: "back", tag: "Paso 3" })}
    ${node({ id: "shipping", x: 70, y: 790, w: 250, h: 80, title: "Método de envío", lines: ["POST shipping-method"], tone: "back", tag: "Paso 4" })}
    ${diamond({ id: "payment", x: 70, y: 900, w: 250, h: 100, title: "¿Proveedor y total?", tone: "pending" })}
    ${node({ id: "complete", x: 390, y: 920, w: 230, h: 80, title: "Preparar y completar", lines: ["integridad · availability"], tone: "back", tag: "Paso 5" })}
    ${node({ id: "order", x: 700, y: 920, w: 230, h: 80, title: "Pedido creado", lines: ["cookie · carrito limpio"], tone: "ok", tag: "Resultado" })}
    ${node({ id: "uncertain", x: 700, y: 1040, w: 230, h: 80, title: "Resultado incierto", lines: ["503: consultar; no repetir pago"], tone: "pending", tag: "Alternativa" })}
    ${node({ id: "post", x: 1000, y: 1040, w: 230, h: 80, title: "Posventa", lines: ["GET orders puede fallar 504"], tone: "bad", tag: "Incidencia D19" })}
    ${noteBox(390, 200, 560, 100, "Guardas y duplicados", ["El backend valida canal, variante y stock antes de crear la línea.", "El vínculo cart-order devuelve el mismo pedido; el BFF sólo reintenta tras 503/504."], "neutral")}
    ${noteBox(390, 600, 560, 120, "Pago obsoleto / alternativas", ["Si el total o la sesión no coinciden: 409 y volver al resumen.", "Pago manual o total cero sólo en laboratorio; Stripe en D22.", "Un retorno del navegador no confirma por sí solo el pedido."], "pending")}
    
    ${arrow([[195, 290], [195, 320]], "añade", { tone: "front" })}
    ${arrow([[195, 400], [195, 430]], "valida", { tone: "back" })}
    ${arrow([[320, 480], [390, 480]], "no", { tone: "bad" })}
    ${arrow([[195, 530], [195, 570]], "sí", { tone: "front" })}
    ${arrow([[195, 650], [195, 680]], "login", { tone: "front" })}
    ${arrow([[195, 760], [195, 790]], "datos", { tone: "back" })}
    ${arrow([[195, 870], [195, 900]], "opción", { tone: "back" })}
    ${arrow([[320, 950], [390, 950]], "válido", { tone: "back" })}
    ${arrow([[620, 960], [700, 960]], "200", { tone: "ok" })}
    ${arrow([[585, 1000], [585, 1020], [700, 1020], [700, 1040]], "503/504", { tone: "pending", labelAt: [630, 1015] })}
    ${arrow([[930, 960], [1000, 1000], [1000, 1040]], "consulta", { tone: "bad", labelAt: [980, 990] })}
    `,
})

module.exports = [{ id: "D17", group: "procesos", title: "Compra B2C", svg: d17 }]
