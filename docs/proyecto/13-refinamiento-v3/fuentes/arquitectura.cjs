const { canvas, group, node, noteBox, arrowBetween } = require("./lib.cjs")

const d02 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D02", title: "Contenedores y fronteras de JovyCandy", state: "AS-IS · C4 contenedores",
    question: "¿Dónde termina el navegador, qué ejecuta Next.js y qué comparten Store y Admin?",
    note: "Store API y Admin API son interfaces del mismo proceso Medusa, no microservicios. Ambas pasan por workflows y módulos; sólo los módulos escriben SQL en PostgreSQL. El File Module conserva metadatos y entrega URLs, pero los bytes viven en el almacenamiento de medios.",
    width: 1320, height: 900,
    legendItems: [["front", "Interfaz"], ["back", "Aplicación"], ["data", "Persistencia"], ["pending", "Perfil optativo"]],
    body: `${group({ id: "browser", x: 40, y: 180, w: 1240, h: 120, title: "PERSONAS Y NAVEGADOR", tone: "front" })}
      ${put({ id: "buyer", x: 60, y: 215, w: 240, h: 70, title: "Comprador B2C", lines: ["Catálogo, carrito y cuenta"], tone: "front", tag: "Interfaz", inGroup: "browser" })}
      ${put({ id: "operator", x: 330, y: 215, w: 210, h: 70, title: "Operación Jovy", lines: ["Contenido, pedidos y medios"], tone: "neutral", tag: "Actor", inGroup: "browser" })}
      ${put({ id: "adminui", x: 570, y: 215, w: 250, h: 70, title: "Medusa Admin · /app", lines: ["SPA servida por Medusa"], tone: "front", tag: "Interfaz", inGroup: "browser" })}
      ${noteBox(850, 205, 400, 85, "Lectura de contenedores", ["El navegador no recibe acceso SQL ni al volumen de medios.", "Next.js y Medusa comparten red local, pero son procesos distintos."], "neutral", "note-browser")}
      ${group({ id: "apps", x: 40, y: 330, w: 1240, h: 270, title: "APLICACIONES", tone: "back" })}
      ${group({ id: "next", x: 60, y: 355, w: 330, h: 230, title: "NEXT.JS · PUERTO 3000", tone: "front" })}
      ${put({ id: "pages", x: 80, y: 390, w: 290, h: 80, title: "Páginas y RSC", lines: ["/[locale] · lectura server-side"], tone: "front", tag: "Interfaz", inGroup: "next" })}
      ${put({ id: "bff", x: 80, y: 500, w: 290, h: 80, title: "BFF · Route Handlers", lines: ["/api/cart · checkout · account"], tone: "front", tag: "Aplicación", inGroup: "next" })}
      ${group({ id: "medusa", x: 420, y: 355, w: 840, h: 230, title: "MEDUSA · APLICACIÓN", tone: "back" })}
      ${put({ id: "storeapi", x: 445, y: 390, w: 190, h: 70, title: "Store API", lines: ["Carrito, catálogo y cuenta"], tone: "back", tag: "API", inGroup: "medusa" })}
      ${put({ id: "adminapi", x: 445, y: 490, w: 190, h: 70, title: "Admin API", lines: ["Sesión y RBAC Jovy"], tone: "back", tag: "API", inGroup: "medusa" })}
      ${put({ id: "workflows", x: 700, y: 390, w: 190, h: 170, title: "Workflows", lines: ["Comercio nativo", "y extensiones Jovy", "Orquestan módulos"], tone: "back", tag: "Aplicación", inGroup: "medusa" })}
      ${put({ id: "modules", x: 940, y: 390, w: 150, h: 86, title: "Módulos", lines: ["Product · Order · CMS"], tone: "back", tag: "Aplicación", inGroup: "medusa" })}
      ${put({ id: "file", x: 1110, y: 390, w: 150, h: 80, title: "File Module", lines: ["URL y proveedor"], tone: "data", tag: "Datos", inGroup: "medusa" })}
      ${group({ id: "persistence", x: 40, y: 630, w: 1240, h: 150, title: "PERSISTENCIA COMPARTIDA", tone: "data" })}
      ${put({ id: "storage", x: 250, y: 665, w: 300, h: 85, title: "Almacenamiento de medios", lines: ["Volumen local o proveedor S3"], tone: "data", tag: "Datos", inGroup: "persistence" })}
      ${put({ id: "pg", x: 760, y: 665, w: 330, h: 85, title: "PostgreSQL", lines: ["Comercio, CMS, authz y auditoría"], tone: "data", tag: "Datos", inGroup: "persistence" })}
      ${noteBox(1120, 660, 150, 90, "Redis", ["Opt-in;", "no en demo local"], "pending", "note-redis")}
      ${link("buyer", "pages", { from: "left", to: "left", via: [[48, 250], [48, 430]], label: "HTTPS", labelAt: [100, 318], tone: "front" })}
      ${link("operator", "adminui", { label: "abre", labelAt: [555, 312], tone: "neutral" })}
      ${link("adminui", "adminapi", { from: "bottom", to: "left", via: [[700, 285], [395, 305], [395, 525]], label: "Admin REST", labelAt: [445, 315], tone: "back" })}
      ${link("pages", "storeapi", { label: "REST", labelAt: [407, 368], tone: "back" })}
      ${link("bff", "storeapi", { from: "right", to: "left", toT: 0.75, label: "BFF", labelAt: [407, 480], tone: "back" })}
      ${link("storeapi", "workflows", { label: "workflow", labelAt: [657, 368], tone: "back" })}
      ${link("adminapi", "workflows", { from: "right", to: "left", toT: 0.75, label: "workflow", labelAt: [650, 575], tone: "back" })}
      ${link("workflows", "modules", { from: "right", to: "left", label: "usa", labelAt: [915, 420], tone: "back" })}
      ${link("adminapi", "file", { from: "right", to: "bottom", via: [[660, 525], [660, 620], [1090, 620], [1090, 470]], label: "media", labelAt: [800, 612], tone: "data" })}
      ${link("modules", "pg", { from: "bottom", to: "top", via: [[1015, 610], [900, 610], [900, 665]], label: "SQL", labelAt: [960, 598], tone: "data" })}
      ${link("file", "storage", { from: "bottom", to: "top", via: [[1200, 645], [400, 645], [400, 665]], label: "bytes", labelAt: [700, 662], tone: "data" })}`,
  })
})()

const d03 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D03", title: "Medusa: petición síncrona y trabajo diferido", state: "AS-IS · componentes internos",
    question: "¿Dónde se valida una operación y qué ocurre después de emitir un evento?",
    note: "La respuesta HTTP no espera a subscribers ni jobs. El aviso al cliente y la revalidación CMS son ramas independientes: una puede fallar sin encadenar a la otra. No se declara entrega durable ni atomicidad entre pedido, aviso y caché.",
    width: 1320, height: 1180,
    legendItems: [["front", "Entrada / Next"], ["back", "Lógica"], ["data", "Datos"], ["pending", "Diferido"]],
    body: `${group({ id: "sync", x: 40, y: 180, w: 1240, h: 210, title: "PETICIÓN HTTP · SÍNCRONA", tone: "front" })}
      ${put({ id: "http", x: 65, y: 220, w: 150, h: 80, title: "Entrada HTTP", lines: ["Store o Admin"], tone: "front", tag: "Entrada", inGroup: "sync" })}
      ${put({ id: "mw", x: 245, y: 220, w: 170, h: 80, title: "Middlewares", lines: ["Validación y contexto"], tone: "back", tag: "Aplicación", inGroup: "sync" })}
      ${put({ id: "auth", x: 445, y: 220, w: 170, h: 85, title: "Auth y autorización", lines: ["Customer · user · RBAC"], tone: "back", tag: "Aplicación", inGroup: "sync" })}
      ${put({ id: "wf", x: 645, y: 220, w: 180, h: 85, title: "Workflows", lines: ["Crear, actualizar, completar"], tone: "back", tag: "Aplicación", inGroup: "sync" })}
      ${put({ id: "hooks", x: 855, y: 220, w: 170, h: 80, title: "Hooks Jovy", lines: ["Canal, venta y pago"], tone: "back", tag: "Aplicación", inGroup: "sync" })}
      ${put({ id: "modules", x: 1055, y: 220, w: 200, h: 80, title: "Servicios / módulos", lines: ["Comercio y Jovy"], tone: "back", tag: "Aplicación", inGroup: "sync" })}
      ${link("http", "mw", { label: "HTTP", labelAt: [230, 318], tone: "front" })}
      ${link("mw", "auth", { label: "valida", labelAt: [430, 318], tone: "back" })}
      ${link("auth", "wf", { label: "actor", labelAt: [630, 318], tone: "back" })}
      ${link("wf", "hooks", { label: "ejecuta", labelAt: [840, 318], tone: "back" })}
      ${link("hooks", "modules", { label: "servicios", labelAt: [1040, 318], tone: "back" })}
      ${group({ id: "events-zone", x: 40, y: 430, w: 720, h: 320, title: "EVENTOS · RAMAS INDEPENDIENTES", tone: "pending" })}
      ${put({ id: "events", x: 65, y: 475, w: 170, h: 80, title: "Eventos", lines: ["order.placed · canceled"], tone: "pending", tag: "Diferido", inGroup: "events-zone" })}
      ${put({ id: "subs", x: 265, y: 475, w: 190, h: 80, title: "Subscribers", lines: ["Reciben el evento"], tone: "pending", tag: "Diferido", inGroup: "events-zone" })}
      ${put({ id: "notices", x: 475, y: 455, w: 250, h: 85, title: "Aviso al cliente", lines: ["customer-space · event_key", "Persistencia propia"], tone: "data", tag: "Datos", inGroup: "events-zone" })}
      ${put({ id: "reval", x: 475, y: 610, w: 250, h: 85, title: "Revalidación CMS", lines: ["POST /api/revalidate", "No bloquea la respuesta"], tone: "pending", tag: "Diferido", inGroup: "events-zone" })}
      ${link("events", "subs", { label: "entrega", labelAt: [250, 575], tone: "pending" })}
      ${link("subs", "notices", { from: "right", to: "left", toT: 0.5, label: "rama A", labelAt: [580, 440], tone: "data" })}
      ${link("subs", "reval", { from: "bottom", to: "left", via: [[360, 652.5]], label: "rama B", labelAt: [420, 585], tone: "pending" })}
      ${group({ id: "pg-zone", x: 790, y: 430, w: 490, h: 220, title: "PERSISTENCIA", tone: "data" })}
      ${put({ id: "pg", x: 815, y: 470, w: 440, h: 90, title: "PostgreSQL", lines: ["Pedidos, avisos y auditoría"], tone: "data", tag: "Datos", inGroup: "pg-zone" })}
      ${put({ id: "front", x: 815, y: 690, w: 440, h: 85, title: "Next storefront", lines: ["Caché e ISR si la revalidación llega"], tone: "front", tag: "Interfaz" })}
      ${group({ id: "jobs-zone", x: 40, y: 790, w: 720, h: 180, title: "TAREAS PROGRAMADAS · SIN EVENTO", tone: "pending" })}
      ${put({ id: "cron", x: 65, y: 835, w: 190, h: 80, title: "Scheduler", lines: ["Cada 5 minutos"], tone: "pending", tag: "Diferido", inGroup: "jobs-zone" })}
      ${put({ id: "restock", x: 285, y: 835, w: 190, h: 80, title: "Reposición", lines: ["Lote de 200"], tone: "pending", tag: "Diferido", inGroup: "jobs-zone" })}
      ${put({ id: "reminder", x: 505, y: 835, w: 220, h: 80, title: "Aviso de stock", lines: ["Persiste en customer-space"], tone: "data", tag: "Datos", inGroup: "jobs-zone" })}
      ${link("cron", "restock", { label: "dispara", labelAt: [250, 928], tone: "pending" })}
      ${link("restock", "reminder", { label: "genera", labelAt: [485, 928], tone: "pending" })}
      ${link("modules", "pg", { from: "bottom", to: "top", label: "SQL", labelAt: [1095, 350], tone: "data" })}
      ${link("notices", "pg", { label: "persiste", labelAt: [770, 480], tone: "data" })}
      ${link("reval", "front", { from: "bottom", to: "left", via: [[600, 732.5]], label: "HTTP", labelAt: [700, 745], tone: "pending" })}
      ${link("reminder", "pg", { from: "right", to: "bottom", via: [[750, 875], [750, 600], [900, 600], [900, 560]], label: "persiste", labelAt: [770, 592], tone: "data" })}
      ${noteBox(790, 800, 490, 150, "Límite de las ramas", ["Un fallo del aviso no cancela la revalidación, ni al revés.", "No hay entrega durable demostrada para subscribers o jobs."], "neutral", "note-branches")}`,
  })
})()

module.exports = [
  { id: "D02", group: "arquitectura", title: "Contenedores y fronteras", svg: d02 },
  { id: "D03", group: "arquitectura", title: "Petición y trabajo diferido", svg: d03 },
]
