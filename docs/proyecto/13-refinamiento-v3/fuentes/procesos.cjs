const { canvas, group, node, noteBox, arrow, diamond, lifeline, seqRow, legend } = require("./lib.cjs")

const d16 = canvas({
  id: "D16", title: "Product Card Visual Manager: configuración, medios y render", state: "AS-IS · arquitectura",
  question: "¿Qué se guarda en Medusa y qué decide el storefront para pintar una tarjeta?",
  note: "El Admin configura metadata de producto o preset de familia. El storefront recibe la configuración y resuelve el modo; el File Module conserva los medios. La vista previa del Admin replica el efecto, no importa el componente de la tienda.",
  width: 1320, height: 960,
  legendItems: [["front", "Admin / Storefront"], ["back", "Medusa"], ["data", "Medios / metadata"]],
  body: `${group({ x: 40, y: 175, w: 360, h: 610, title: "MEDUSA ADMIN · CONFIGURACIÓN", tone: "front" })}
    ${node({ id: "widget", x: 65, y: 215, w: 310, h: 105, title: "Widget de presentación", lines: ["Preset · efecto · fondo · duración", "Vista previa y guardado compartido"], tone: "front", tag: "Interfaz" })}
    ${node({ id: "media", x: 65, y: 350, w: 310, h: 80, title: "Carril de medios", lines: ["PNG/WebP · firma · MIME · tamaño"], tone: "front", tag: "Interfaz" })}
    ${group({ x: 430, y: 175, w: 360, h: 610, title: "MEDUSA · PERSISTENCIA", tone: "back" })}
    ${node({ id: "adminapi", x: 455, y: 215, w: 310, h: 85, title: "Admin API Jovy", lines: ["Guardar metadata y preset"], tone: "back", tag: "API" })}
    ${noteBox(65, 465, 310, 190, "Metadata y preset", ["El Admin guarda card_hover_* en metadata del producto", "o card_preset en la familia.", "El storefront recibe la proyecci?n por Store API."], "data")}
    ${node({ id: "file", x: 455, y: 350, w: 310, h: 85, title: "File Module", lines: ["URL pública del archivo"], tone: "data", tag: "Datos" })}
    ${node({ id: "store", x: 455, y: 465, w: 310, h: 85, title: "Store API", lines: ["Proyecta metadata y familia"], tone: "back", tag: "API" })}
    ${group({ x: 820, y: 175, w: 460, h: 610, title: "NEXT · RESOLUCIÓN Y TARJETA", tone: "front" })}
    ${node({ id: "resolver", x: 845, y: 215, w: 410, h: 100, title: "Resolver puro", lines: ["parseCardVisualOverrides → resolveCardVisual", "Producto → familia → global → zoom"], tone: "back", tag: "Aplicación" })}
    ${node({ id: "component", x: 845, y: 350, w: 410, h: 100, title: "ProductCardVisual", lines: ["Capas base, swap, overlay y fallback", "data-visual y variables CSS"], tone: "front", tag: "Interfaz" })}
    ${node({ id: "css", x: 845, y: 485, w: 410, h: 80, title: "CSS de tarjeta", lines: ["opacity · transform · duración · hover"], tone: "front", tag: "Interfaz" })}
    ${noteBox(845, 595, 410, 100, "Dos fallbacks distintos", ["Resolución: swap/layered sin URL → zoom antes de renderizar.", "Render: onError retira la capa fallida; la base ausente muestra placeholder."], "neutral")}
    ${arrow([[220, 300], [220, 350]], "sube", { tone: "front" })}
    ${arrow([[220, 430], [220, 465]], "URL", { tone: "data" })}
    ${arrow([[375, 257], [455, 257]], "Admin API", { tone: "back" })}
    ${arrow([[375, 390], [455, 390]], "File API", { tone: "data" })}
    ${arrow([[765, 507], [815, 507], [815, 265], [845, 265]], "Store API", { tone: "back", labelAt: [815, 330] })}
    ${arrow([[1050, 315], [1050, 350]], "config", { tone: "front" })}
    ${arrow([[1050, 450], [1050, 485]], "estilo", { tone: "front" })}
    ${arrow([[765, 390], [845, 390]], "URL", { tone: "data", labelAt: [805, 380] })}`,
})

const d16a = canvas({
  id: "D16A", title: "Resolución del efecto: cuatro modos y dos fallbacks", state: "AS-IS · algoritmo",
  question: "¿Qué ocurre cuando falta una URL o cuando una imagen falla en el navegador?",
  note: "El resolver nunca lanza: una entrada inválida cae en zoom. Un error de carga no cambia data-visual; retira la capa swap/overlay o muestra el placeholder de la imagen base.",
  width: 1320, height: 980,
  legendItems: [["front", "Resolución"], ["ok", "Modo final"], ["bad", "Error de render"], ["pending", "Sin recurso"]],
  body: `${node({ id: "parse", x: 60, y: 215, w: 230, h: 82, title: "parseCardVisualOverrides", lines: ["Solo card_hover_* válidas"], tone: "front", tag: "Paso 1" })}
    ${node({ id: "explicit", x: 340, y: 215, w: 220, h: 82, title: "Modo explícito", lines: ["zoom · swap · layered · none"], tone: "front", tag: "Paso 2" })}
    ${diamond({ id: "product", x: 610, y: 205, w: 190, h: 100, title: "¿Preset de producto?", tone: "front" })}
    ${diamond({ id: "family", x: 850, y: 205, w: 190, h: 100, title: "¿Preset de familia?", tone: "front" })}
    ${diamond({ id: "global", x: 1090, y: 205, w: 170, h: 100, title: "¿Global?", tone: "front" })}
    ${node({ id: "zoomBase", x: 1090, y: 360, w: 170, h: 75, title: "Fallback seguro", lines: ["zoom · jovy-default"], tone: "ok", tag: "Resultado" })}
    ${node({ id: "mode", x: 340, y: 390, w: 220, h: 82, title: "Modo efectivo", lines: ["explícito o preset resuelto"], tone: "back", tag: "Paso 3" })}
    ${diamond({ id: "asset", x: 610, y: 380, w: 220, h: 105, title: "¿Recurso requerido?", tone: "pending" })}
    ${node({ id: "safe", x: 870, y: 390, w: 200, h: 82, title: "Cambiar a zoom", lines: ["swap sin URL", "layered sin overlay"], tone: "ok", tag: "Fallback resolución" })}
    ${node({ id: "style", x: 340, y: 540, w: 220, h: 82, title: "cardVisualStyle", lines: ["duración · intensidad · fondo"], tone: "front", tag: "Paso 4" })}
    ${node({ id: "render", x: 610, y: 540, w: 220, h: 82, title: "ProductCardVisual", lines: ["data-visual y capas"], tone: "front", tag: "Paso 5" })}
    ${node({ id: "error", x: 870, y: 540, w: 200, h: 95, title: "onError de capa", lines: ["retira swap/overlay", "data-visual no cambia"], tone: "bad", tag: "Fallback render" })}
    ${node({ id: "placeholder", x: 1090, y: 540, w: 170, h: 82, title: "Base ausente", lines: ["placeholder JOVY"], tone: "bad", tag: "Fallback render" })}
    ${node({ id: "modes", x: 340, y: 700, w: 920, h: 80, title: "Modos finales", lines: ["zoom: escala 1.04 · swap: crossfade · layered: overlay + bolsa · none: sin transición"], tone: "ok", tag: "Salida" })}
    ${arrow([[290, 256], [340, 256]], "normaliza", { tone: "front" })}
    ${arrow([[560, 256], [610, 256]], "si existe", { tone: "front" })}
    ${arrow([[800, 256], [850, 256]], "no", { tone: "front" })}
    ${arrow([[1040, 256], [1090, 256]], "no", { tone: "front" })}
    ${arrow([[1175, 305], [1175, 360]], "sin valor", { tone: "ok" })}
    ${arrow([[450, 297], [450, 390]], "aplica", { tone: "back" })}
    ${arrow([[560, 431], [610, 431]], "evalúa", { tone: "pending" })}
    ${arrow([[830, 431], [870, 431]], "falta", { tone: "pending" })}
    ${arrow([[560, 431], [560, 540]], "ok", { tone: "front" })}
    ${arrow([[720, 472], [720, 540]], "renderiza", { tone: "front" })}
    ${arrow([[830, 581], [870, 581]], "falla", { tone: "bad" })}
    ${arrow([[720, 622], [720, 665], [1180, 665], [1180, 622]], "base falla", { tone: "bad", labelAt: [950, 655] })}
    ${arrow([[450, 622], [450, 700]], "aplica", { tone: "front" })}`,
})

const d17 = canvas({
  id: "D17", title: "Compra B2C: del producto al pedido y sus alternativas", state: "AS-IS · flujo LAB",
  question: "¿Dónde se detiene una compra y cómo se evita confirmar dos veces?",
  note: "El flujo LAB usa pago manual o total cero; Stripe se documenta en D22. Una respuesta incierta no autoriza otro cobro: se consulta el pedido. La creación de carrito y las guardas viven en el backend.",
  width: 1320, height: 1060,
  legendItems: [["front", "Comprador"], ["back", "Next / Medusa"], ["bad", "Rechazo"], ["pending", "Incierto"]],
  body: `${node({ id: "product", x: 60, y: 205, w: 230, h: 80, title: "Producto publicado", lines: ["Store API · canal Jovy"], tone: "front", tag: "Inicio" })}
    ${node({ id: "add", x: 60, y: 330, w: 230, h: 80, title: "Añadir al carrito", lines: ["getOrCreateCart · región MXN"], tone: "front", tag: "Paso 1" })}
    ${diamond({ id: "sellable", x: 340, y: 320, w: 210, h: 100, title: "¿Vendible y con stock?", tone: "pending" })}
    ${node({ id: "error", x: 620, y: 330, w: 220, h: 80, title: "Error comercial", lines: ["No crear línea; informar"], tone: "bad", tag: "Alternativa" })}
    ${node({ id: "cart", x: 60, y: 455, w: 230, h: 80, title: "Carrito vigente", lines: ["Invitado o cliente"], tone: "front", tag: "Paso 2" })}
    ${node({ id: "identity", x: 60, y: 580, w: 230, h: 80, title: "Identidad", lines: ["Token solo si es válido"], tone: "front", tag: "Paso 3" })}
    ${node({ id: "address", x: 340, y: 580, w: 230, h: 80, title: "Dirección y envío", lines: ["POST address · GET options"], tone: "back", tag: "Paso 4" })}
    ${node({ id: "shipping", x: 620, y: 580, w: 230, h: 80, title: "Método de envío", lines: ["POST shipping-method"], tone: "back", tag: "Paso 5" })}
    ${diamond({ id: "payment", x: 900, y: 570, w: 220, h: 100, title: "¿Proveedor y total?", tone: "pending" })}
    ${node({ id: "prepare", x: 340, y: 720, w: 230, h: 82, title: "Preparar pago", lines: ["Manual, Stripe o total cero"], tone: "back", tag: "Paso 6" })}
    ${node({ id: "stale", x: 620, y: 720, w: 220, h: 82, title: "Pago obsoleto", lines: ["409 · revisar total"], tone: "bad", tag: "Alternativa" })}
    ${node({ id: "complete", x: 900, y: 720, w: 220, h: 82, title: "Completar carrito", lines: ["availability + integridad"], tone: "back", tag: "Paso 7" })}
    ${node({ id: "order", x: 900, y: 855, w: 220, h: 82, title: "Pedido creado", lines: ["cookie de pedido · carrito limpio"], tone: "ok", tag: "Resultado" })}
    ${node({ id: "uncertain", x: 620, y: 855, w: 220, h: 82, title: "Resultado incierto", lines: ["503: consultar; no repetir pago"], tone: "pending", tag: "Alternativa" })}
    ${node({ id: "post", x: 340, y: 855, w: 230, h: 82, title: "Posventa", lines: ["GET orders puede fallar 504"], tone: "bad", tag: "Incidencia D19" })}
    ${noteBox(60, 760, 230, 100, "Duplicados", ["El vínculo cart-order de Medusa devuelve el mismo pedido; el BFF reintenta sólo tras 503/504 y consulta el carrito."], "neutral")}
    ${arrow([[175, 285], [175, 330]], "añade", { tone: "front" })}
    ${arrow([[290, 370], [340, 370]], "valida", { tone: "back" })}
    ${arrow([[550, 370], [620, 370]], "no", { tone: "bad" })}
    ${arrow([[445, 420], [175, 455]], "sí", { tone: "front", labelAt: [300, 450] })}
    ${arrow([[175, 535], [175, 580]], "login", { tone: "front" })}
    ${arrow([[290, 620], [340, 620]], "datos", { tone: "back" })}
    ${arrow([[570, 620], [620, 620]], "opción", { tone: "back" })}
    ${arrow([[850, 620], [900, 620]], "total", { tone: "pending" })}
    ${arrow([[790, 620], [790, 700], [450, 700], [450, 720]], "manual/free", { tone: "back" })}
    ${arrow([[570, 761], [620, 761]], "stale", { tone: "bad" })}
    ${arrow([[1010, 670], [1010, 720]], "válido", { tone: "back" })}
    ${arrow([[1010, 802], [1010, 855]], "200", { tone: "ok" })}
    ${arrow([[900, 761], [840, 761], [840, 855]], "503/504", { tone: "pending", labelAt: [870, 790] })}
    ${arrow([[900, 896], [570, 896]], "consulta posterior", { tone: "bad" })}`,
})

const d19 = canvas({
  id: "D19", title: "Checkout 200 y consulta posterior 504", state: "FALLO OBSERVADO · dos laboratorios",
  question: "¿Qué se observó realmente y qué falta para diagnosticar la consulta lenta?",
  note: "Las dos corridas terminaron 11/14: una falla y dos no ejecutadas. El 504 ocurrió a los 12.5 s y 12.1 s. No se capturó pool, locks ni workflow; por tanto no se afirma deadlock ni causa interna.",
  width: 1320, height: 1200,
  legendItems: [["front", "Cliente / BFF"], ["back", "Store API"], ["bad", "504"], ["pending", "Zona no instrumentada"]],
  body: `${lifeline({ x: 170, top: 185, bottom: 680, name: "Navegador", sub: "cuenta", tone: "front" })}
    ${lifeline({ x: 480, top: 185, bottom: 680, name: "Next BFF", sub: "/api/account/orders", tone: "front" })}
    ${lifeline({ x: 800, top: 185, bottom: 680, name: "Medusa Store API", sub: "GET /store/orders", tone: "back" })}
    ${lifeline({ x: 1110, top: 185, bottom: 680, name: "Zona interna", sub: "no instrumentada", tone: "pending" })}
    ${seqRow({ y: 270, fromX: 170, toX: 480, label: "1 POST /api/checkout/complete", tone: "front" })}
    ${seqRow({ y: 310, fromX: 480, toX: 800, label: "2 POST /store/carts/:id/complete", tone: "back" })}
    ${seqRow({ y: 350, fromX: 800, toX: 1110, label: "3 completion", tone: "back" })}
    ${seqRow({ y: 390, fromX: 1110, toX: 800, label: "4 pedido / éxito observado", tone: "ok" })}
    ${seqRow({ y: 430, fromX: 800, toX: 480, label: "5 200 completion", tone: "back" })}
    ${seqRow({ y: 470, fromX: 480, toX: 170, label: "6 200 checkout", tone: "ok" })}
    ${seqRow({ y: 520, fromX: 170, toX: 480, label: "7 GET /api/account/orders?limit=1", tone: "front" })}
    ${seqRow({ y: 560, fromX: 480, toX: 800, label: "8 GET /store/orders?limit=1", tone: "back" })}
    ${seqRow({ y: 600, fromX: 800, toX: 1110, label: "9 consulta", tone: "back" })}
    ${seqRow({ y: 640, fromX: 1110, toX: 800, label: "10 sin estado final", tone: "pending" })}
    ${seqRow({ y: 680, fromX: 480, toX: 170, label: "11 504 · 12.5 s / 12.1 s", tone: "bad" })}
    ${noteBox(60, 730, 390, 190, "HECHOS OBSERVADOS", ["Checkout HTTP 200 antes de la consulta.", "Dos clústeres: 11/14 en cada uno.", "BFF: 504 a 12.5 s y 12.1 s.", "Medusa: /store/orders sin estado final."], "bad")}
    ${noteBox(470, 730, 390, 190, "INFORMACIÓN FALTANTE", ["Estado de pool, locks y transacciones.", "Estado del workflow y de la conexión.", "Correlación request-id BFF ↔ Medusa.", "Tiempo de la consulta SQL, si existió."], "pending")}
    ${noteBox(880, 730, 380, 190, "HIPÓTESIS Y CIERRE", ["Pool, transacción, workflow o socket: no confirmado.", "No usar 'deadlock' como diagnóstico.", "Cerrar con traza concurrente y dos corridas 14/14."], "neutral")}
    ${noteBox(60, 940, 1200, 62, "Alcance de esta campaña", ["No se corrige el defecto funcional. D19 documenta el fallo y el criterio de cierre; D17 separa el checkout exitoso de la lectura posterior."], "neutral")}`,
})

const d22 = canvas({
  id: "D22", title: "Stripe sandbox: estados y recuperación", state: "TO-BE / evidencia histórica",
  question: "¿Qué alternativas debe manejar el pago antes de completar un pedido?",
  note: "El contrato implementado exige claves test, PostgreSQL local aislado y webhook. La evidencia histórica incluyó autorización, captura, reembolso, rechazo y webhook; el 3DS visual y la revalidación sobre la línea base actual siguen pendientes. Producción no está autorizada.",
  width: 1320, height: 900,
  legendItems: [["ok", "Éxito"], ["pending", "Incierto"], ["bad", "Rechazo"], ["back", "Pago"]],
  body: `${node({ id: "cart", x: 60, y: 215, w: 220, h: 82, title: "Carrito listo", lines: ["email · envío · líneas"], tone: "front", tag: "Precondición" })}
    ${node({ id: "provider", x: 330, y: 215, w: 220, h: 82, title: "Proveedor", lines: ["manual · Stripe test · free"], tone: "back", tag: "Decisión" })}
    ${node({ id: "session", x: 600, y: 215, w: 230, h: 82, title: "Sesión de pago", lines: ["amount · currency · cartVersion"], tone: "back", tag: "Pago" })}
    ${node({ id: "action", x: 880, y: 215, w: 210, h: 82, title: "Acción requerida", lines: ["3DS / autenticación"], tone: "pending", tag: "Alternativa" })}
    ${node({ id: "capture", x: 1090, y: 215, w: 170, h: 82, title: "Captura", lines: ["capture:false"], tone: "back", tag: "Pago" })}
    ${node({ id: "manual", x: 330, y: 350, w: 220, h: 82, title: "Manual / total cero", lines: ["no cobra proveedor"], tone: "ok", tag: "LAB" })}
    ${node({ id: "declined", x: 600, y: 350, w: 230, h: 82, title: "Rechazo", lines: ["no completar · informar"], tone: "bad", tag: "Alternativa" })}
    ${node({ id: "uncertain", x: 880, y: 350, w: 210, h: 82, title: "Resultado incierto", lines: ["no repetir cobro", "consultar estado"], tone: "pending", tag: "Alternativa" })}
    ${node({ id: "complete", x: 330, y: 500, w: 220, h: 82, title: "Completar pedido", lines: ["verify + complete"], tone: "back", tag: "Paso" })}
    ${node({ id: "order", x: 600, y: 500, w: 230, h: 82, title: "Pedido único", lines: ["vínculo cart-order"], tone: "ok", tag: "Resultado" })}
    ${node({ id: "reconcile", x: 880, y: 500, w: 210, h: 82, title: "Conciliar", lines: ["webhook · estado · reintento"], tone: "pending", tag: "Recuperación" })}
    ${node({ id: "captured", x: 600, y: 650, w: 230, h: 82, title: "Capturado / reembolsado", lines: ["conciliación histórica"], tone: "ok", tag: "Post-pago" })}
    ${node({ id: "duplicate", x: 880, y: 650, w: 210, h: 82, title: "Evento duplicado", lines: ["idempotencia / no duplicar"], tone: "pending", tag: "Borde" })}
    ${noteBox(60, 500, 220, 150, "Evidencia", ["Histórico: 7 comprobaciones del proveedor.", "E2E conectado parcial: falta 3DS visual.", "Línea base actual: no revalidada."], "neutral")}
    ${arrow([[280, 256], [330, 256]], "elige", { tone: "back" })}
    ${arrow([[550, 256], [600, 256]], "sesión", { tone: "back" })}
    ${arrow([[830, 256], [880, 256]], "requiere", { tone: "pending" })}
    ${arrow([[1090, 256], [1175, 256]], "autoriza", { tone: "back", labelAt: [1130, 205] })}
    ${arrow([[440, 297], [440, 350]], "sin Stripe", { tone: "ok" })}
    ${arrow([[660, 297], [660, 350]], "falla", { tone: "bad" })}
    ${arrow([[945, 297], [945, 350]], "timeout", { tone: "pending" })}
    ${arrow([[440, 432], [440, 500]], "completa", { tone: "back" })}
    ${arrow([[550, 541], [600, 541]], "200", { tone: "ok" })}
    ${arrow([[715, 432], [800, 500]], "conciliar", { tone: "pending" })}
    ${arrow([[990, 432], [990, 500]], "verificar", { tone: "pending" })}
    ${arrow([[830, 541], [880, 541]], "webhook", { tone: "pending" })}
    ${arrow([[715, 582], [715, 650]], "captura", { tone: "ok" })}
    ${arrow([[880, 541], [880, 650]], "duplicado", { tone: "pending" })}`,
})

module.exports = [
  { id: "D16", group: "procesos", title: "Visual Manager: arquitectura", svg: d16 },
  { id: "D16A", group: "procesos", title: "Visual Manager: resolución", svg: d16a },
  { id: "D17", group: "procesos", title: "Compra B2C", svg: d17 },
  { id: "D19", group: "procesos", title: "Incidencia 504", svg: d19 },
  { id: "D22", group: "procesos", title: "Stripe sandbox", svg: d22 },
]
