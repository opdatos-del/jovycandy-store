const { canvas, group, node, noteBox, arrowBetween, diamond, lifeline, seqRow } = require("./lib.cjs")

function build(id, title, state, question, note, width, height, body, legendItems) {
  return canvas({ id, title, state, question, note, width, height, body, legendItems })
}

const d34 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return build(
    "D34", "Pedido invitado: acceso, recuperación y proyección pública", "AS-IS · seguridad",
    "¿Cómo ve un invitado su pedido sin convertirse en cliente autenticado?",
    "El enlace firmado prueba posesión y caduca a los 90 días; la recuperación exige folio/ID y correo, responde 202 genérico y envía un enlace nuevo. La respuesta Store se proyecta sin correo, dirección, pagos ni metadata. No es autenticación general del cliente.",
    1320, 900,
    `${lifeline({ x: 150, top: 190, bottom: 650, name: "Comprador", sub: "navegador", tone: "front" })}
      ${lifeline({ x: 480, top: 190, bottom: 650, name: "Storefront", sub: "BFF + proxy", tone: "front" })}
      ${lifeline({ x: 820, top: 190, bottom: 650, name: "Medusa", sub: "Store API", tone: "back" })}
      ${lifeline({ x: 1130, top: 190, bottom: 650, name: "Correo", sub: "SMTP / Resend", tone: "data" })}
      ${seqRow({ y: 245, fromX: 150, toX: 480, label: "1 abre enlace /es/pedido/:id?token", tone: "front" })}
      ${seqRow({ y: 300, fromX: 480, toX: 820, label: "2 GET /store/orders/:id + token", tone: "back" })}
      ${seqRow({ y: 355, fromX: 820, toX: 480, label: "3 200 proyección pública", tone: "ok" })}
      ${seqRow({ y: 410, fromX: 480, toX: 150, label: "4 estado, importes e items", tone: "ok" })}
      ${seqRow({ y: 465, fromX: 150, toX: 480, label: "5 recuperar: folio + correo", tone: "front" })}
      ${seqRow({ y: 520, fromX: 480, toX: 820, label: "6 POST /store/jovy/orders/recover", tone: "back" })}
      ${seqRow({ y: 575, fromX: 820, toX: 1130, label: "7 enlace nuevo si coincide", tone: "data" })}
      ${seqRow({ y: 630, fromX: 480, toX: 150, label: "8 202 genérico, sin revelar", tone: "pending" })}`,
    [["front", "Comprador / BFF"], ["back", "Medusa"], ["data", "Correo"], ["ok", "Datos públicos"], ["pending", "Respuesta genérica"]],
  )
})()

const d35 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return build(
    "D35", "Correo transaccional: transporte, plantillas y marca de envío", "AS-IS · operación",
    "¿Qué transporte se elige y qué ocurre si el envío falla?",
    "SMTP tiene prioridad si SMTP_HOST existe; si falla, no hay fallback automático a Resend. Sin SMTP se intenta Resend; sin clave, no se entrega. La marca de deduplicación se escribe antes de enviar, por lo que un fallo no se reintenta solo. No se promete entrega exactamente una vez.",
    1320, 760,
    `${put({ id: "event", x: 60, y: 220, w: 240, h: 90, title: "Evento Medusa", lines: ["order.placed", "verification / invite / reset"], tone: "back", tag: "Disparador" })}
      ${put({ id: "subscriber", x: 350, y: 220, w: 240, h: 90, title: "Subscriber", lines: ["resuelve datos", "compone plantilla"], tone: "front", tag: "Aplicación" })}
      ${put({ id: "mailer", x: 640, y: 220, w: 240, h: 90, title: "sendMail", lines: ["SMTP si existe", "si no, Resend"], tone: "front", tag: "Transporte" })}
      ${put({ id: "smtp", x: 960, y: 220, w: 240, h: 90, title: "SMTP", lines: ["Mailpit local", "o proveedor real"], tone: "data", tag: "Salida" })}
      ${put({ id: "resend", x: 640, y: 400, w: 240, h: 90, title: "Resend", lines: ["solo sin SMTP", "requiere API key"], tone: "data", tag: "Salida" })}
      ${link("event", "subscriber", { tone: "back" })}
      ${link("subscriber", "mailer", { tone: "front" })}
      ${link("mailer", "smtp", { tone: "data" })}
      ${link("mailer", "resend", { from: "bottom", to: "top", tone: "data" })}`,
    [["front", "Aplicación"], ["back", "Evento"], ["data", "Transporte"]],
  )
})()
const d36 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return build(
    "D36", "Identidad del cliente: registro, verificación y sesión", "AS-IS · estados",
    "¿Cuándo existe una sesión de cliente y cuándo solo una verificación pendiente?",
    "El registro puede devolver un token sin actor y una verificación pendiente. Ese token no es sesión: solo permite pedir/confirmar el código. La confirmación por enlace exige un POST explícito para que un escáner no consuma el token. La cookie de verificación dura 15 minutos; la sesión, 7 días.",
    1320, 760,
    `${put({ id: "register", x: 60, y: 220, w: 250, h: 90, title: "Registro", lines: ["email + password + nombre", "cookie de verificación 15 min"], tone: "front", tag: "Entrada" })}
      ${put({ id: "pending", x: 350, y: 220, w: 250, h: 90, title: "Verificación pendiente", lines: ["token sin actor", "no es sesión"], tone: "pending", tag: "Estado" })}
      ${put({ id: "email", x: 640, y: 220, w: 250, h: 90, title: "Correo", lines: ["token aleatorio largo", "enlace + código"], tone: "data", tag: "Salida" })}
      ${put({ id: "confirm", x: 930, y: 220, w: 250, h: 90, title: "Confirmación", lines: ["POST explícito", "código o enlace"], tone: "front", tag: "Acción" })}
      ${put({ id: "session", x: 930, y: 420, w: 250, h: 90, title: "Sesión cliente", lines: ["cookie HttpOnly", "7 días; SameSite Lax"], tone: "ok", tag: "Estado" })}
      ${put({ id: "reset", x: 640, y: 420, w: 250, h: 90, title: "Reset de contraseña", lines: ["token de un solo uso", "15 minutos"], tone: "front", tag: "Recuperación" })}
      ${put({ id: "newpass", x: 350, y: 420, w: 250, h: 90, title: "Nueva contraseña", lines: ["mínimo 8", "aviso al correo"], tone: "ok", tag: "Resultado" })}
      ${put({ id: "backfill", x: 60, y: 420, w: 250, h: 90, title: "Backfill histórico", lines: ["solo customer + emailpass", "no toca Admin"], tone: "data", tag: "Migración" })}
      ${link("register", "pending", { tone: "pending" })}
      ${link("pending", "email", { tone: "data" })}
      ${link("email", "confirm", { tone: "front" })}
      ${link("confirm", "session", { from: "bottom", to: "top", tone: "ok" })}
      ${link("session", "reset", { from: "left", to: "right", tone: "front" })}
      ${link("reset", "newpass", { from: "left", to: "right", tone: "ok" })}
      ${link("newpass", "backfill", { from: "left", to: "right", tone: "data" })}`,
    [["front", "Acción"], ["pending", "Pendiente"], ["data", "Correo / datos"], ["ok", "Sesión"], ["bad", "Límite"]],
  )
})()
const d37 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return build(
    "D37", "Permisos efectivos: sesión, roles, políticas y ruta", "AS-IS · autorización",
    "¿Dónde se decide el acceso administrativo y qué no protege el sidebar?",
    "Medusa autentica; Jovy resuelve snapshot, roles, políticas y denegaciones. El backend deniega por defecto y evalúa cada ruta. El sidebar oculta enlaces y redirige por UX, pero no es la frontera de seguridad. Un usuario sin roles recibe 403 en el shell nativo.",
    1320, 760,
    `${put({ id: "request", x: 50, y: 220, w: 210, h: 90, title: "Petición Admin", lines: ["cookie / bearer", "ruta y método"], tone: "front", tag: "Entrada" })}
      ${put({ id: "authenticate", x: 300, y: 220, w: 210, h: 90, title: "authenticate", lines: ["actor user", "sesión válida"], tone: "back", tag: "Medusa" })}
      ${put({ id: "snapshot", x: 550, y: 220, w: 210, h: 90, title: "Snapshot Jovy", lines: ["roles + políticas", "allow / deny"], tone: "back", tag: "Jovy Authz" })}
      ${put({ id: "permission", x: 800, y: 220, w: 210, h: 90, title: "Permiso efectivo", lines: ["recurso:operación", "deny gana"], tone: "front", tag: "Decisión" })}
      ${put({ id: "allow", x: 1050, y: 220, w: 220, h: 90, title: "Resultado", lines: ["handler + auditoría", "o 401/403/404"], tone: "ok", tag: "Salida" })}
      ${link("request", "authenticate", { tone: "back" })}
      ${link("authenticate", "snapshot", { tone: "back" })}
      ${link("snapshot", "permission", { tone: "front" })}
      ${link("permission", "allow", { tone: "ok" })}`,
    [["front", "Acción / Jovy"], ["back", "Medusa"], ["ok", "Resultado"]],
  )
})()
const d38 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return build(
    "D38", "Producto, familia y publicación editorial", "AS-IS · ciclo",
    "¿Qué se guarda en el Product Module, qué es Module Link y qué exige publicar?",
    "Producto, variante, SKU, precio, inventario e imágenes son del Product Module. La familia vive en jovy-catalogue y se une por Module Link; no es FK física del producto. El alta HTTP exige familia y la ficha editorial exige familia activa para publicar. La regla de una familia por producto se aplica en workflow, no en PostgreSQL.",
    1320, 900,
    `${put({ id: "product", x: 60, y: 220, w: 240, h: 100, title: "Product Module", lines: ["producto, variante, SKU", "precio, stock, imágenes"], tone: "back", tag: "Medusa" })}
      ${put({ id: "link", x: 360, y: 220, w: 240, h: 100, title: "Module Link", lines: ["product ↔ family", "una familia por workflow"], tone: "data", tag: "Relación" })}
      ${put({ id: "family", x: 660, y: 220, w: 240, h: 100, title: "Familia Jovy", lines: ["slug, nombre, orden", "activa / inactiva"], tone: "back", tag: "jovy-catalogue" })}
      ${put({ id: "editorial", x: 960, y: 220, w: 280, h: 100, title: "Ficha editorial", lines: ["gramaje, certificaciones", "modo comercial, orden"], tone: "front", tag: "jovy-product-editorial" })}
      ${put({ id: "category", x: 60, y: 420, w: 240, h: 90, title: "Categoría", lines: ["Product Category", "familias por categoría"], tone: "data", tag: "Medusa" })}
      ${put({ id: "store", x: 660, y: 420, w: 240, h: 90, title: "Store API", lines: ["solo publicado y vendible", "proyección pública"], tone: "back", tag: "Salida" })}
      ${put({ id: "gate", x: 960, y: 420, w: 280, h: 90, title: "Gate de publicación", lines: ["familia activa", "imagen principal"], tone: "pending", tag: "Regla" })}
      ${link("product", "link", { tone: "data" })}
      ${link("link", "family", { tone: "data" })}
      ${link("family", "editorial", { tone: "front" })}
      ${link("category", "product", { from: "top", to: "bottom", tone: "data" })}
      ${link("editorial", "gate", { from: "bottom", to: "top", tone: "pending" })}
      ${link("gate", "store", { from: "left", to: "right", tone: "back" })}`,
    [["front", "Jovy"], ["back", "Medusa"], ["data", "Relación"], ["pending", "Regla"], ["ok", "Publicado"]],
  )
})()
const d39 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return build(
    "D39", "Demo LAN: gateway único y servicios internos", "VALIDADO DEMO · topología",
    "¿Qué publica la demo compartida y qué queda fuera del host?",
    "El perfil compartido publica solo el gateway Caddy. PostgreSQL, backend y storefront quedan en la red interna; el perfil local/nativo publica puertos distintos. La demo no es staging ni producción, y el smoke desde un dispositivo físico adicional sigue pendiente.",
    1320, 900,
    `${put({ id: "lan", x: 60, y: 220, w: 240, h: 90, title: "LAN / navegador", lines: ["http://10.110.110.19:8080", "solo gateway"], tone: "front", tag: "Cliente" })}
      ${put({ id: "gateway", x: 380, y: 220, w: 260, h: 90, title: "Caddy gateway", lines: ["X-Real-IP / XFF", "una sola URL"], tone: "back", tag: "Borde" })}
      ${put({ id: "storefront", x: 720, y: 220, w: 240, h: 90, title: "Storefront", lines: ["Next.js 3000", "sin puerto host"], tone: "front", tag: "Aplicación" })}
      ${put({ id: "media", x: 60, y: 400, w: 240, h: 90, title: "Media", lines: ["volumen media-data", "provider local"], tone: "data", tag: "Persistencia" })}
      ${put({ id: "backend", x: 380, y: 400, w: 260, h: 90, title: "Medusa", lines: ["API + Admin 9000", "sin puerto host"], tone: "back", tag: "Aplicación" })}
      ${put({ id: "postgres", x: 720, y: 400, w: 240, h: 90, title: "PostgreSQL", lines: ["16.10", "red interna"], tone: "data", tag: "Datos" })}
      ${link("lan", "gateway", { tone: "back" })}
      ${link("gateway", "storefront", { tone: "front" })}
      ${link("gateway", "backend", { from: "bottom", to: "top", tone: "back" })}
      ${link("media", "backend", { tone: "data" })}
      ${link("backend", "postgres", { tone: "data" })}`,
    [["front", "Aplicación"], ["back", "Borde / Medusa"], ["data", "Datos"], ["pending", "Otro ambiente"]],
  )
})()
const d40 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return build(
    "D40", "Causa raíz 504: runner con pipes frente a logs directos", "CERRADO LOCAL · comparativa",
    "¿Por qué el 504 variaba de endpoint y desapareció al cambiar los logs?",
    "El padre ejecutaba Playwright con spawnSync y no drenaba stdout/stderr de Medusa/Next. Los pipes se llenaban y el hijo se bloqueaba al escribir; el endpoint congelado dependía del volumen de logs. Redirigir ambos streams a un descriptor de archivo eliminó la causa en el runner. No fue un deadlock de PostgreSQL ni se generaliza a servidores remotos.",
    1320, 760,
    `${group({ id: "before", x: 40, y: 180, w: 600, h: 300, title: "ANTES · pipes sin lector", tone: "bad" })}
      ${put({ id: "parentA", x: 70, y: 230, w: 220, h: 90, title: "Padre", lines: ["spawnSync(Playwright)", "no drena pipes"], tone: "front", tag: "Runner", inGroup: "before" })}
      ${put({ id: "childA", x: 350, y: 230, w: 250, h: 90, title: "Medusa / Next", lines: ["escribe stdout/stderr", "hijo activo"], tone: "back", tag: "Servicio", inGroup: "before" })}
      ${put({ id: "pipeA", x: 70, y: 360, w: 530, h: 80, title: "Pipe lleno", lines: ["sin lector → el hijo se bloquea", "504 variable según volumen de logs"], tone: "bad", tag: "Causa", inGroup: "before" })}
      ${group({ id: "after", x: 680, y: 180, w: 600, h: 300, title: "DESPUÉS · descriptor de archivo", tone: "ok" })}
      ${put({ id: "parentB", x: 710, y: 230, w: 220, h: 90, title: "Padre", lines: ["spawnSync(Playwright)", "sin pipes"], tone: "front", tag: "Runner", inGroup: "after" })}
      ${put({ id: "childB", x: 990, y: 230, w: 250, h: 90, title: "Medusa / Next", lines: ["escribe al archivo", "no se bloquea"], tone: "back", tag: "Servicio", inGroup: "after" })}
      ${put({ id: "fileB", x: 710, y: 360, w: 530, h: 80, title: "Log directo", lines: ["fd abierto + stdio: [ignore, fd, fd]", "3 campañas 14/14; limpieza verificada"], tone: "ok", tag: "Corrección", inGroup: "after" })}
      ${link("parentA", "childA", { tone: "bad" })}
      ${link("childA", "pipeA", { from: "bottom", to: "top", tone: "bad" })}
      ${link("parentB", "childB", { tone: "front" })}
      ${link("childB", "fileB", { from: "bottom", to: "top", tone: "ok" })}`,
    [["front", "Runner"], ["back", "Servicio"], ["bad", "Antes"], ["ok", "Después"]],
  )
})()
module.exports = [
  { id: "D34", group: "procesos", title: "Pedido invitado", svg: d34 },
  { id: "D35", group: "procesos", title: "Correo transaccional", svg: d35 },
  { id: "D36", group: "seguridad", title: "Identidad del cliente", svg: d36 },
  { id: "D37", group: "seguridad", title: "Permisos efectivos", svg: d37 },
  { id: "D38", group: "datos", title: "Producto y familia", svg: d38 },
  { id: "D39", group: "infraestructura", title: "Demo LAN", svg: d39 },
  { id: "D40", group: "procesos", title: "Causa raíz 504", svg: d40 },
]
