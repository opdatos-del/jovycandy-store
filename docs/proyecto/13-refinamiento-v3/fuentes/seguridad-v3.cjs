const { canvas, group, node, noteBox, arrowBetween, diamond } = require("./lib.cjs")

const d09 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  const putD = (spec) => { n[spec.id] = spec; return diamond(spec) }
  return canvas({
    id: "D09", title: "Admin: identidad, permiso y recurso", state: "AS-IS · flujo de autorización",
    question: "¿Qué se comprueba antes de permitir una lectura o escritura administrativa?",
    note: "`authenticate` escribe el actor en auth_context. `authorizeJovyAdmin` deniega por defecto: rutas ambiguas, shell no público y usuarios sin regla. Los contactos por ID resuelven su tipo y bandeja en el handler. La auditoría es por dominio y no cubre toda lectura.",
    width: 1320, height: 1000,
    legendItems: [["front", "Entrada"], ["back", "Política"], ["ok", "Permitido"], ["bad", "Denegado"]],
    body: `${put({ id: "request", x: 60, y: 220, w: 200, h: 80, title: "Petición Admin", lines: ["/admin o /admin/jovy"], tone: "front", tag: "Entrada" })}
      ${put({ id: "auth", x: 300, y: 220, w: 220, h: 80, title: "authenticate", lines: ["auth_context · actor user"], tone: "back", tag: "Identidad" })}
      ${putD({ id: "ambiguous", x: 560, y: 210, w: 180, h: 100, title: "¿Ruta ambigua?", tone: "pending" })}
      ${put({ id: "deny-amb", x: 780, y: 180, w: 190, h: 70, title: "403 · denegar", lines: ["sin evaluar reglas"], tone: "bad", tag: "Denegado" })}
      ${putD({ id: "public", x: 560, y: 345, w: 180, h: 100, title: "¿Shell público?", tone: "pending" })}
      ${put({ id: "allow-shell", x: 780, y: 345, w: 190, h: 70, title: "Permitir shell", lines: ["feature flags, sin negocio"], tone: "ok", tag: "Permitido" })}
      ${putD({ id: "user", x: 560, y: 480, w: 180, h: 100, title: "¿actor_type user?", tone: "pending" })}
      ${put({ id: "deny-user", x: 780, y: 480, w: 190, h: 70, title: "401 · sin sesión", lines: ["actor inválido"], tone: "bad", tag: "Denegado" })}
      ${put({ id: "snapshot", x: 300, y: 600, w: 220, h: 110, title: "resolveSnapshot", lines: ["usuario existe", "roles y políticas", "caché con TTL"], tone: "back", tag: "Política" })}
      ${putD({ id: "permission", x: 560, y: 615, w: 180, h: 100, title: "¿Regla y permiso?", tone: "pending" })}
      ${put({ id: "allow", x: 780, y: 615, w: 200, h: 80, title: "Ejecutar operación", lines: ["comercio o CMS"], tone: "ok", tag: "Permitido" })}
      ${put({ id: "deny-perm", x: 780, y: 760, w: 190, h: 70, title: "403 · denegar", lines: ["sin coincidencia"], tone: "bad", tag: "Denegado" })}
      ${put({ id: "contacts", x: 1020, y: 470, w: 230, h: 90, title: "Handler de contactos", lines: ["tipo real + bandeja", "alcance por contacto"], tone: "back", tag: "Caso especial" })}
      ${put({ id: "audit", x: 1020, y: 760, w: 230, h: 80, title: "Auditoría de dominio", lines: ["según el módulo"], tone: "data", tag: "Registro" })}
      ${noteBox(60, 760, 470, 80, "Límites", ["Superadmin no se infiere. El menú no autoriza.", "No toda lectura deja auditoría."], "neutral", "note-limits")}
      ${link("request", "auth", { label: "HTTP", labelAt: [280, 205], tone: "front" })}
      ${link("auth", "ambiguous", { label: "evalúa", labelAt: [540, 200], tone: "back" })}
      ${link("ambiguous", "deny-amb", { from: "right", to: "left", via: [[760, 260], [760, 215]], label: "sí", labelAt: [760, 195], tone: "bad" })}
      ${link("ambiguous", "public", { from: "bottom", to: "top", label: "no", labelAt: [650, 327], tone: "back" })}
      ${link("public", "allow-shell", { from: "right", to: "left", via: [[760, 395], [760, 380]], label: "sí", labelAt: [760, 420], tone: "ok" })}
      ${link("public", "user", { from: "bottom", to: "top", label: "no", labelAt: [650, 462], tone: "back" })}
      ${link("user", "deny-user", { from: "right", to: "left", via: [[760, 530], [760, 515]], label: "no", labelAt: [760, 550], tone: "bad" })}
      ${link("user", "snapshot", { from: "bottom", to: "top", via: [[650, 590], [410, 590]], label: "sí", labelAt: [530, 585], tone: "back" })}
      ${link("snapshot", "permission", { label: "", tone: "back" })}
      ${link("permission", "allow", { from: "right", to: "left", via: [[760, 665], [760, 655]], label: "sí", labelAt: [760, 600], tone: "ok" })}
      ${link("permission", "deny-perm", { from: "bottom", to: "left", via: [[650, 795]], label: "no", labelAt: [710, 785], tone: "bad" })}
      ${link("allow", "contacts", { from: "right", to: "left", via: [[1000, 655], [1000, 515]], label: "contactos", labelAt: [990, 575], tone: "back" })}
      ${link("allow", "audit", { from: "right", to: "left", via: [[1000, 655], [1000, 800]], label: "audita", labelAt: [990, 720], tone: "data" })}`,
  })
})()

const d12 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D12", title: "Fronteras de confianza y controles de entrada", state: "AS-IS · mapa de zonas",
    question: "¿Qué cruza cada frontera y qué control se aplica antes de llegar a los datos?",
    note: "HTTPS, CORS, cookies y validación de origen deben revalidarse en el proxy real. El BFF no decide la propiedad de un pedido: la Store API la verifica. El File Module sólo recibe escrituras por carriles administrativos; el navegador no escribe en el volumen.",
    width: 1320, height: 900,
    legendItems: [["front", "Borde"], ["back", "Medusa"], ["data", "Datos"], ["pending", "Control por verificar"]],
    body: `${group({ id: "internet", x: 40, y: 180, w: 280, h: 480, title: "INTERNET · NO CONFIABLE", tone: "front" })}
      ${put({ id: "buyer", x: 65, y: 220, w: 230, h: 80, title: "Comprador", lines: ["Catálogo y cuenta"], tone: "front", tag: "Actor", inGroup: "internet" })}
      ${put({ id: "staff", x: 65, y: 350, w: 230, h: 80, title: "Operación Jovy", lines: ["Admin en /app"], tone: "neutral", tag: "Actor", inGroup: "internet" })}
      ${noteBox(65, 500, 230, 140, "Controles de borde", ["HTTPS en staging; loopback HTTP en demo.", "CORS exacto y cookies HttpOnly.", "No se asume confianza por red local."], "pending", "note-edge")}
      ${group({ id: "edge", x: 350, y: 180, w: 330, h: 480, title: "BORDE NEXT · BFF", tone: "front" })}
      ${put({ id: "bff", x: 375, y: 220, w: 280, h: 90, title: "Route Handlers", lines: ["Origen, esquema y errores"], tone: "front", tag: "Aplicación", inGroup: "edge" })}
      ${put({ id: "session", x: 375, y: 360, w: 280, h: 90, title: "Sesión y cookies", lines: ["Token y carrito firmado"], tone: "data", tag: "Datos", inGroup: "edge" })}
      ${noteBox(375, 500, 280, 120, "Límite del BFF", ["No decide la propiedad de un pedido; la Store API la verifica."], "neutral", "note-bff")}
      ${group({ id: "app", x: 720, y: 180, w: 300, h: 480, title: "MEDUSA · APLICACIÓN", tone: "back" })}
      ${put({ id: "store", x: 745, y: 220, w: 250, h: 90, title: "Store API", lines: ["Canal, propiedad y disponibilidad"], tone: "back", tag: "API", inGroup: "app" })}
      ${put({ id: "admin", x: 745, y: 350, w: 250, h: 90, title: "Admin API", lines: ["Sesión y RBAC Jovy"], tone: "back", tag: "API", inGroup: "app" })}
      ${put({ id: "policy", x: 745, y: 480, w: 250, h: 90, title: "Política y auditoría", lines: ["recurso · acción · bandeja"], tone: "back", tag: "Aplicación", inGroup: "app" })}
      ${group({ id: "data", x: 1060, y: 180, w: 220, h: 480, title: "DATOS", tone: "data" })}
      ${put({ id: "pg", x: 1085, y: 220, w: 170, h: 100, title: "PostgreSQL", lines: ["Datos de negocio", "sólo desde Medusa"], tone: "data", tag: "Datos", inGroup: "data" })}
      ${put({ id: "file", x: 1085, y: 370, w: 170, h: 100, title: "File Module", lines: ["Medios y URLs", "local / S3"], tone: "data", tag: "Datos", inGroup: "data" })}
      ${noteBox(1085, 520, 170, 100, "Carril de medios", ["Escritura por Admin API; lectura por URL."], "neutral", "note-media")}
      ${link("buyer", "bff", { label: "HTTPS", labelAt: [335, 248], tone: "front" })}
      ${link("staff", "admin", { from: "bottom", to: "left", via: [[180, 465], [700, 465], [700, 395]], label: "HTTPS /app", labelAt: [500, 475], tone: "back" })}
      ${link("bff", "store", { label: "REST", labelAt: [700, 253], tone: "back" })}
      ${link("bff", "admin", { from: "right", to: "left", toT: 0.5, label: "Admin REST", labelAt: [700, 393], tone: "back" })}
      ${link("session", "bff", { from: "top", to: "bottom", label: "cookie", labelAt: [530, 332], tone: "data" })}
      ${link("admin", "policy", { from: "bottom", to: "top", label: "RBAC", labelAt: [885, 460], tone: "back" })}
      ${link("store", "pg", { label: "SQL", labelAt: [1040, 253], tone: "data" })}
      ${link("admin", "pg", { from: "right", to: "bottom", via: [[1035, 395], [1035, 345], [1120, 345], [1120, 320]], label: "SQL", labelAt: [1055, 345], tone: "data" })}
      ${link("admin", "file", { from: "right", to: "left", toT: 0.5, label: "media", labelAt: [1040, 408], tone: "data" })}`,
  })
})()

module.exports = [
  { id: "D09", group: "seguridad", title: "Autorización administrativa", svg: d09 },
  { id: "D12", group: "seguridad", title: "Fronteras de confianza", svg: d12 },
]
