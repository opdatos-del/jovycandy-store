const { canvas, group, node, noteBox, arrow, legend } = require("./lib.cjs")

const d02 = canvas({
  id: "D02", title: "Contenedores y fronteras de JovyCandy", state: "AS-IS · C4 contenedores",
  question: "¿Dónde termina el navegador, qué ejecuta Next.js y qué comparten Store y Admin?",
  note: "El Admin SPA se sirve desde Medusa en /app. Store y Admin son interfaces del mismo proceso Medusa, no microservicios independientes. PostgreSQL solo recibe SQL desde módulos del backend.",
  width: 1320, height: 900,
  legendItems: [["front", "Interfaz"], ["back", "Aplicación"], ["data", "Persistencia"], ["pending", "Perfil optativo"]],
  body: `${group({ x: 40, y: 175, w: 1240, h: 125, title: "PERSONAS Y NAVEGADOR", tone: "front" })}
    ${node({ id: "buyer", x: 60, y: 205, w: 220, h: 75, title: "Comprador B2C", lines: ["Catálogo, carrito y cuenta"], tone: "front", tag: "Interfaz" })}
    ${node({ id: "operator", x: 310, y: 205, w: 220, h: 75, title: "Operación Jovy", lines: ["Contenido, pedidos y medios"], tone: "neutral", tag: "Actor" })}
    ${node({ id: "adminui", x: 620, y: 205, w: 240, h: 75, title: "Medusa Admin · /app", lines: ["SPA servida por Medusa"], tone: "front", tag: "Interfaz" })}
    ${noteBox(830, 200, 420, 82, "Lectura de contenedores", ["El navegador no obtiene acceso SQL ni al volumen de medios.", "Next.js está separado del proceso Medusa, aunque comparte red local."], "neutral")}
    ${group({ x: 40, y: 330, w: 1240, h: 300, title: "APLICACIONES", tone: "back" })}
    ${group({ x: 60, y: 355, w: 290, h: 250, title: "NEXT.JS · PUERTO 3000", tone: "front" })}
    ${node({ id: "pages", x: 80, y: 390, w: 250, h: 82, title: "Páginas y RSC", lines: ["/[locale] · lectura server-side"], tone: "front", tag: "Interfaz" })}
    ${node({ id: "bff", x: 80, y: 500, w: 250, h: 82, title: "BFF · Route Handlers", lines: ["/api/cart · checkout · account"], tone: "front", tag: "Aplicación" })}
    ${node({ id: "storeapi", x: 395, y: 390, w: 190, h: 85, title: "Store API", lines: ["Carrito, catálogo y cuenta"], tone: "back", tag: "API" })}
    ${node({ id: "adminapi", x: 610, y: 390, w: 190, h: 85, title: "Admin API", lines: ["Sesión y RBAC Jovy"], tone: "back", tag: "API" })}
    ${node({ id: "workflows", x: 825, y: 390, w: 200, h: 85, title: "Workflows y módulos", lines: ["Comercio nativo + Jovy"], tone: "back", tag: "Aplicación" })}
    ${node({ id: "file", x: 395, y: 505, w: 190, h: 80, title: "File Module", lines: ["Carril de medios"], tone: "data", tag: "Datos" })}
    ${node({ id: "modules", x: 1050, y: 390, w: 210, h: 85, title: "Módulos de datos", lines: ["Product, Order, Customer, CMS"], tone: "back", tag: "Aplicación" })}
    ${group({ x: 40, y: 650, w: 1240, h: 105, title: "PERSISTENCIA COMPARTIDA", tone: "data" })}
    ${node({ id: "pg", x: 300, y: 675, w: 270, h: 78, title: "PostgreSQL", lines: ["Comercio, CMS, authz y auditoría"], tone: "data", tag: "Datos" })}
    ${node({ id: "storage", x: 780, y: 675, w: 270, h: 78, title: "Almacenamiento de medios", lines: ["Volumen local o proveedor S3"], tone: "data", tag: "Datos" })}
    ${noteBox(1090, 672, 170, 68, "Redis", ["Opt-in; no en demo local"], "pending")}
    ${arrow([[170, 280], [170, 390]], "HTTPS", { tone: "front" })}
    ${arrow([[530, 242], [615, 242]], "abre", { tone: "neutral", labelAt: [572, 232] })}
    ${arrow([[740, 280], [740, 300], [705, 300], [705, 390]], "Admin REST", { tone: "back", labelAt: [757, 327] })}
    ${arrow([[330, 430], [395, 430]], "Store REST", { tone: "back" })}
    ${arrow([[330, 541], [365, 541], [365, 430], [395, 430]], "REST", { tone: "back" })}
    ${arrow([[800, 432], [825, 432]], "workflow", { tone: "back" })}
    ${arrow([[1025, 432], [1050, 432]], "servicios", { tone: "back" })}
    ${arrow([[1155, 475], [1155, 610], [570, 610], [570, 675]], "SQL", { tone: "data" })}
    ${arrow([[905, 475], [905, 505]], "File API", { tone: "data" })}
    ${arrow([[585, 545], [585, 610], [780, 610], [780, 675]], "archivo", { tone: "data" })}`,
})

const d03 = canvas({
  id: "D03", title: "Medusa: petición síncrona y trabajo diferido", state: "AS-IS · componentes internos",
  question: "¿Dónde se valida una operación y qué ocurre después de emitir un evento?",
  note: "Los subscribers de avisos y revalidación no garantizan entrega durable. El aviso se intenta persistir fuera del workflow con event_key único; la revalidación no bloquea la publicación.",
  width: 1320, height: 1010,
  legendItems: [["front", "Entrada"], ["back", "Lógica"], ["data", "Datos"], ["pending", "Diferido"]],
  body: `${group({ x: 40, y: 170, w: 1240, h: 240, title: "PETICIÓN HTTP · SÍNCRONA", tone: "front" })}
    ${node({ id: "http", x: 65, y: 210, w: 150, h: 82, title: "Entrada HTTP", lines: ["Store o Admin"], tone: "front", tag: "Entrada" })}
    ${node({ id: "mw", x: 245, y: 210, w: 190, h: 82, title: "Middlewares", lines: ["Validación y contexto"], tone: "back", tag: "Aplicación" })}
    ${node({ id: "auth", x: 465, y: 210, w: 180, h: 82, title: "Auth y autorización", lines: ["Customer · user · RBAC"], tone: "back", tag: "Aplicación" })}
    ${node({ id: "wf", x: 675, y: 210, w: 190, h: 82, title: "Workflows", lines: ["Crear, actualizar, completar"], tone: "back", tag: "Aplicación" })}
    ${node({ id: "hooks", x: 895, y: 210, w: 170, h: 82, title: "Hooks Jovy", lines: ["Canal, venta y pago"], tone: "back", tag: "Aplicación" })}
    ${node({ id: "modules", x: 1095, y: 210, w: 160, h: 82, title: "Servicios / módulos", lines: ["Comercio y Jovy"], tone: "back", tag: "Aplicación" })}
    ${arrow([[215, 251], [245, 251]], "HTTP", { tone: "front" })}
    ${arrow([[435, 251], [465, 251]], "valida", { tone: "back" })}
    ${arrow([[645, 251], [675, 251]], "actor", { tone: "back" })}
    ${arrow([[865, 251], [895, 251]], "ejecuta", { tone: "back" })}
    ${arrow([[1065, 251], [1095, 251]], "servicios", { tone: "back" })}
    ${group({ x: 40, y: 450, w: 990, h: 300, title: "DESPUÉS DE LA RESPUESTA · DIFERIDO", tone: "pending" })}
    ${node({ id: "events", x: 65, y: 490, w: 170, h: 82, title: "Eventos", lines: ["order.placed · canceled"], tone: "pending", tag: "Diferido" })}
    ${node({ id: "subs", x: 265, y: 490, w: 190, h: 82, title: "Subscribers", lines: ["Avisos y revalidación"], tone: "pending", tag: "Diferido" })}
    ${node({ id: "notices", x: 485, y: 490, w: 190, h: 82, title: "Aviso al cliente", lines: ["customer-space · event_key"], tone: "data", tag: "Datos" })}
    ${node({ id: "reval", x: 705, y: 490, w: 180, h: 82, title: "Revalidación", lines: ["POST /api/revalidate"], tone: "pending", tag: "Diferido" })}
    ${node({ id: "jobs", x: 485, y: 635, w: 190, h: 82, title: "Job programado", lines: ["Reposición · cada 5 min"], tone: "pending", tag: "Diferido" })}
    ${node({ id: "storefront", x: 1060, y: 490, w: 200, h: 82, title: "Next storefront", lines: ["Caché si la revalidación llega"], tone: "front", tag: "Interfaz" })}
    ${node({ id: "pg", x: 1060, y: 675, w: 200, h: 82, title: "PostgreSQL", lines: ["Datos compartidos"], tone: "data", tag: "Datos" })}
    ${arrow([[1175, 292], [1175, 440], [150, 440], [150, 490]], "publica", { tone: "pending" })}
    ${arrow([[235, 531], [265, 531]], "entrega", { tone: "pending" })}
    ${arrow([[455, 531], [485, 531]], "persiste", { tone: "data" })}
    
    
    ${arrow([[675, 531], [705, 531]], "HTTP", { tone: "pending" })}
    ${arrow([[885, 531], [1060, 531]], "si configurado", { tone: "pending" })}
    ${arrow([[580, 717], [580, 572]], "recordatorio", { tone: "pending", labelAt: [603, 644] })}
    ${arrow([[1175, 292], [1290, 292], [1290, 675], [1260, 675]], "SQL", { tone: "data" })}
    ${noteBox(55, 780, 960, 55, "Alcance", ["La salida de la API no espera la entrega durable de subscribers o jobs. No se declara atomicidad entre pedido, aviso y revalidación."], "neutral")}`,
})

const d05 = canvas({
  id: "D05", title: "Storefront: lectura p?blica, mutaci?n y sesi?n", state: "AS-IS ? C4 componentes",
  question: "?Qu? parte del storefront renderiza, cu?l muta y d?nde se guarda la identidad?",
  note: "Las p?ginas leen cat?logo y CMS desde el servidor. Las mutaciones pasan por Route Handlers; las cookies HttpOnly y la validaci?n de origen no sustituyen la autorizaci?n de Medusa.",
  width: 1320, height: 900,
  legendItems: [["front", "Next"], ["back", "Store API"], ["data", "Cookie"]],
  body: `${group({ x: 40, y: 180, w: 280, h: 500, title: "NAVEGADOR", tone: "front" })}
    ${node({ id: "public", x: 65, y: 230, w: 230, h: 80, title: "P?ginas p?blicas", lines: ["Inicio, cat?logo y ficha"], tone: "front" })}
    ${node({ id: "account", x: 65, y: 365, w: 230, h: 80, title: "Cuenta y carrito", lines: ["Formularios y acciones"], tone: "front" })}
    ${group({ x: 350, y: 180, w: 450, h: 500, title: "NEXT.JS ? SERVIDOR", tone: "front" })}
    ${node({ id: "render", x: 375, y: 225, w: 400, h: 82, title: "App Router / RSC", lines: ["Render y consultas de cat?logo y CMS"], tone: "front", tag: "Interfaz" })}
    ${node({ id: "bff", x: 375, y: 345, w: 400, h: 82, title: "Route Handlers / BFF", lines: ["Mutaci?n, origen y sesi?n"], tone: "front", tag: "Aplicaci?n" })}
    ${node({ id: "api", x: 375, y: 465, w: 400, h: 82, title: "lib/medusa ? adaptadores", lines: ["Cliente server-side y cookies"], tone: "back", tag: "Aplicaci?n" })}
    ${node({ id: "cookies", x: 375, y: 585, w: 400, h: 66, title: "Cookies HttpOnly", lines: ["carrito ? sesi?n ? pedido completado"], tone: "data", tag: "Datos" })}
    ${group({ x: 830, y: 180, w: 450, h: 500, title: "MEDUSA ? STORE API", tone: "back" })}
    ${node({ id: "store", x: 855, y: 225, w: 400, h: 82, title: "Store API ? cat?logo y carrito", lines: ["Regi?n, precio, disponibilidad y mutaciones"], tone: "back", tag: "API" })}
    ${node({ id: "auth", x: 855, y: 345, w: 400, h: 82, title: "Customer Auth", lines: ["Token, identidad y propiedad"], tone: "back", tag: "API" })}
    ${node({ id: "cms", x: 855, y: 465, w: 400, h: 82, title: "Contenido publicado", lines: ["Store Jovy: home, hero y p?ginas"], tone: "back", tag: "API" })}
    ${noteBox(855, 575, 400, 80, "Lectura", ["La cach? es una optimizaci?n; no concede acceso", "ni reemplaza la comprobaci?n de canal."], "neutral")}
    ${arrow([[295, 270], [375, 270]], "GET", { tone: "front" })}
    ${arrow([[295, 405], [375, 386]], "fetch", { tone: "front" })}
    ${arrow([[575, 307], [575, 345]], "delega", { tone: "front" })}
    ${arrow([[575, 427], [575, 465]], "usa", { tone: "back" })}
    ${arrow([[575, 507], [575, 585]], "firma", { tone: "data" })}
    ${arrow([[775, 270], [855, 266]], "REST", { tone: "back" })}
    ${arrow([[575, 507], [820, 507], [820, 386], [855, 386]], "sesi?n", { tone: "back" })}
    ${arrow([[575, 507], [820, 507], [820, 266], [855, 266]], "REST", { tone: "back" })}
    ${arrow([[575, 507], [820, 507], [820, 506], [855, 506]], "contenido", { tone: "back" })}
  `,
})

module.exports = [
  { id: "D02", group: "arquitectura", title: "Contenedores y fronteras", svg: d02 },
  { id: "D03", group: "arquitectura", title: "Petición y trabajo diferido", svg: d03 },
  { id: "D05", group: "arquitectura", title: "Storefront y BFF", svg: d05 },
]
