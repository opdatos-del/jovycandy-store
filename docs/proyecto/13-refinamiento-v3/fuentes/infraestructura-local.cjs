const { canvas, group, node, noteBox, arrowBetween, arrow } = require("./lib.cjs")

const d32 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  const g = (spec) => { n[spec.id] = spec; return group(spec) }
  return canvas({
    id: "D32", title: "Docker para presentación local", state: "VALIDADO DEMO · compose raíz",
    question: "¿Cómo se sirve la demo local y en qué se diferencia de staging?",
    note: "Compose raíz: puertos publicados en 127.0.0.1 por defecto, HTTP, worker shared, sin Redis, file-local y volúmenes locales. Las tareas one-shot encadenan migración, clave, seed y arranque; superadmin es un perfil opcional y no bloquea backend ni storefront. No es un servidor expuesto ni staging.",
    width: 1320, height: 980,
    legendItems: [["front", "Interfaz"], ["back", "Aplicación"], ["data", "Datos"], ["pending", "One-shot / opcional"]],
    body: `${noteBox(400, 145, 880, 36, "PUBLICACIÓN: LOOPBACK 127.0.0.1 · 3000 / 9000 / 5433 · HTTP", [], "neutral", "note-loopback")}
      ${group({ id: "oneshot", x: 40, y: 180, w: 330, h: 700, title: "ARRANQUE · TAREAS ONE-SHOT", tone: "pending" })}
      ${put({ id: "migrate", x: 65, y: 220, w: 280, h: 80, title: "migrate", lines: ["db:migrate + search"], tone: "pending", tag: "One-shot", inGroup: "oneshot" })}
      ${put({ id: "key", x: 65, y: 340, w: 280, h: 80, title: "bootstrap-key", lines: ["publishable key → demo-data"], tone: "pending", tag: "One-shot", inGroup: "oneshot" })}
      ${put({ id: "seed", x: 65, y: 460, w: 280, h: 80, title: "seed", lines: ["comercio + catálogo"], tone: "pending", tag: "One-shot", inGroup: "oneshot" })}
      ${put({ id: "superadmin", x: 65, y: 600, w: 280, h: 80, title: "superadmin", lines: ["perfil admin · opcional"], tone: "pending", tag: "Opcional", dashed: true, inGroup: "oneshot" })}
      ${noteBox(65, 720, 280, 100, "Fuera de la cadena", ["El perfil admin no es requisito de backend ni storefront."], "neutral", "note-optional")}
      ${group({ id: "services", x: 400, y: 180, w: 880, h: 700, title: "RED INTERNA COMPOSE · SERVICIOS Y VOLÚMENES", tone: "back" })}
      ${put({ id: "postgres", x: 430, y: 220, w: 240, h: 100, title: "postgres", lines: ["PostgreSQL 16", "pg_isready", ":5433 → :5432"], tone: "data", tag: "Servicio", inGroup: "services" })}
      ${put({ id: "backend", x: 740, y: 220, w: 260, h: 100, title: "backend + Admin", lines: ["Medusa :9000", "WORKER_MODE=shared", "GET /health/ready"], tone: "back", tag: "Servicio", inGroup: "services" })}
      ${put({ id: "front", x: 1050, y: 220, w: 210, h: 100, title: "storefront", lines: ["Next.js standalone :3000", "backend:9000"], tone: "front", tag: "Servicio", inGroup: "services" })}
      ${put({ id: "pgdata", x: 430, y: 400, w: 240, h: 90, title: "postgres-data", lines: ["volumen de PostgreSQL"], tone: "data", tag: "Volumen", inGroup: "services", standalone: true })}
      ${put({ id: "media", x: 740, y: 400, w: 250, h: 90, title: "media-data", lines: ["/app/static · file-local"], tone: "data", tag: "Volumen", inGroup: "services" })}
      ${put({ id: "demo", x: 1050, y: 400, w: 210, h: 90, title: "demo-data", lines: ["publishable key", "lectura storefront :ro"], tone: "data", tag: "Volumen", inGroup: "services" })}
      ${link("postgres", "migrate", { from: "left", to: "right", label: "healthy", labelAt: [387, 253], tone: "pending" })}
      ${link("migrate", "key", { from: "bottom", to: "top", label: "1", labelAt: [220, 320], tone: "pending" })}
      ${link("key", "seed", { from: "bottom", to: "top", label: "2", labelAt: [220, 440], tone: "pending" })}
      ${link("seed", "backend", { from: "right", to: "left", via: [[380, 500], [380, 690], [720, 690], [720, 300]], label: "seed", labelAt: [700, 678], tone: "pending" })}
      ${link("seed", "superadmin", { from: "bottom", to: "top", dashed: true, label: "opcional", labelAt: [220, 570], tone: "pending" })}
      ${link("backend", "postgres", { from: "left", to: "right", label: "SQL :5432", labelAt: [705, 340], tone: "data" })}
      ${link("backend", "front", { from: "right", to: "left", label: "HTTP", labelAt: [1025, 250], tone: "front" })}
      ${link("postgres", "pgdata", { from: "bottom", to: "top", label: "datos", labelAt: [565, 360], tone: "data" })}
      ${link("backend", "media", { from: "bottom", to: "top", label: "static", labelAt: [885, 360], tone: "data" })}
      ${link("backend", "demo", { from: "right", to: "left", via: [[1020, 300], [1020, 445]], label: "rw", labelAt: [1030, 380], tone: "data" })}
      ${link("front", "demo", { from: "right", to: "right", via: [[1275, 270], [1275, 445]], label: "ro", labelAt: [1270, 360], tone: "data" })}`,
  })
})()

const d33 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  const g = (spec) => { n[spec.id] = spec; return group(spec) }
  return canvas({
    id: "D33", title: "Arquitectura de staging preparada en código", state: "TO-BE · NO DESPLEGADO",
    question: "¿Cómo se enrutan las peticiones y qué servicios separa el compose de staging?",
    note: "Caddy usa TLS interno; no equivale a un certificado público confiable. Server y worker comparten PostgreSQL, Redis, media-data y staging-data; el storefront no monta el volumen de medios. Redis está configurado pero no se acreditó ejecución remota. GHCR, SSH y bootstrap apuntan a un host que no se declara desplegado.",
    width: 1320, height: 1000,
    legendItems: [["front", "Borde / frontend"], ["back", "Medusa"], ["data", "Persistencia"], ["pending", "Pipeline"]],
    body: `${group({ id: "client", x: 40, y: 180, w: 260, h: 160, title: "INTERNET / CLIENTE", tone: "front" })}
      ${put({ id: "browser", x: 65, y: 215, w: 210, h: 90, title: "Cliente HTTPS", lines: ["Storefront público", "Admin: /api/medusa/app"], tone: "front", tag: "Interfaz", inGroup: "client" })}
      ${g({ id: "host", x: 340, y: 180, w: 620, h: 700, title: "HOST STAGING · RED INTERNA", tone: "back" })}
      ${put({ id: "caddy", x: 365, y: 220, w: 220, h: 90, title: "Caddy :80/:443", lines: ["tls internal", "handle_path /api/medusa/*"], tone: "front", tag: "Proxy", inGroup: "host" })}
      ${put({ id: "front", x: 365, y: 350, w: 220, h: 90, title: "storefront", lines: ["Next.js :3000", "/api/revalidate"], tone: "front", tag: "Servicio", inGroup: "host" })}
      ${put({ id: "server", x: 620, y: 350, w: 150, h: 90, title: "Medusa server", lines: ["WORKER_MODE=server", "API + Admin"], tone: "back", tag: "Servicio", inGroup: "host" })}
      ${put({ id: "worker", x: 790, y: 350, w: 150, h: 90, title: "worker", lines: ["WORKER_MODE=worker"], tone: "back", tag: "Servicio", inGroup: "host" })}
      ${g({ id: "volumes", x: 365, y: 500, w: 560, h: 120, title: "VOLÚMENES COMPARTIDOS", tone: "data" })}
      ${put({ id: "media", x: 385, y: 535, w: 240, h: 70, title: "media-data", lines: ["/app/static · file-local"], tone: "data", tag: "Volumen", inGroup: "volumes", standalone: true })}
      ${put({ id: "stagingdata", x: 650, y: 535, w: 255, h: 70, title: "staging-data", lines: ["publishable key · bootstrap"], tone: "data", tag: "Volumen", inGroup: "volumes", standalone: true })}
      ${g({ id: "datastore", x: 365, y: 670, w: 560, h: 130, title: "POSTGRESQL Y REDIS · DENTRO DEL HOST", tone: "data" })}
      ${put({ id: "pg", x: 385, y: 705, w: 240, h: 70, title: "PostgreSQL", lines: ["volumen + healthcheck"], tone: "data", tag: "Servicio", inGroup: "datastore", standalone: true })}
      ${put({ id: "redis", x: 650, y: 705, w: 255, h: 70, title: "Redis 7.4", lines: ["5 DB lógicas · AOF"], tone: "data", tag: "Servicio", inGroup: "datastore", standalone: true })}
      ${group({ id: "pipeline", x: 1000, y: 180, w: 280, h: 620, title: "PIPELINE / ARTEFACTOS", tone: "pending" })}
      ${put({ id: "ghcr", x: 1025, y: 220, w: 230, h: 80, title: "GHCR", lines: ["backend/storefront @digest"], tone: "pending", tag: "Imagen", inGroup: "pipeline" })}
      ${put({ id: "ssh", x: 1025, y: 340, w: 230, h: 80, title: "Deploy SSH", lines: ["deploy.sh + smoke"], tone: "pending", tag: "Workflow", inGroup: "pipeline" })}
      ${put({ id: "bootstrap", x: 1025, y: 460, w: 230, h: 80, title: "bootstrap", lines: ["migrate · key · seed"], tone: "pending", tag: "Perfil", inGroup: "pipeline" })}
      ${put({ id: "pending", x: 1025, y: 580, w: 230, h: 80, title: "Operación remota", lines: ["no desplegada/validada"], tone: "bad", tag: "Límite", inGroup: "pipeline" })}
      ${link("browser", "caddy", { label: "HTTPS", labelAt: [320, 248], tone: "front" })}
      ${link("caddy", "front", { from: "bottom", to: "top", label: "default", labelAt: [495, 330], tone: "front" })}
      ${link("caddy", "server", { from: "right", to: "left", via: [[600, 245], [600, 395]], label: "/api/medusa", labelAt: [600, 330], tone: "back" })}
      ${link("front", "server", { label: "backend", labelAt: [602, 455], tone: "back" })}
      ${link("server", "volumes", { from: "bottom", to: "top", toId: "", label: "media + staging", labelAt: [710, 480], tone: "data" })}
      ${link("worker", "volumes", { from: "bottom", to: "top", toId: "", label: "media + staging", labelAt: [880, 480], tone: "data" })}
      ${link("server", "datastore", { from: "bottom", to: "right", toId: "", via: [[700, 450], [950, 450], [950, 700]], label: "SQL/Redis", labelAt: [825, 462], tone: "data" })}
      ${link("worker", "datastore", { from: "bottom", to: "top", toId: "", via: [[900, 480], [920, 480], [920, 700]], label: "SQL/Redis", labelAt: [955, 470], tone: "data" })}
      ${link("ghcr", "ssh", { from: "bottom", to: "top", label: "digest", labelAt: [1140, 320], tone: "pending" })}
      ${link("ssh", "bootstrap", { from: "bottom", to: "top", label: "perfil", labelAt: [1140, 440], tone: "pending" })}
      ${link("bootstrap", "pending", { from: "bottom", to: "top", label: "pendiente", labelAt: [1140, 560], tone: "bad" })}
      ${link("ghcr", "host", { from: "left", to: "right", toId: "", toT: 0.4, label: "digest", labelAt: [990, 248], tone: "pending" })}
      ${link("ssh", "host", { from: "left", to: "right", toId: "", toT: 0.6, label: "SSH", labelAt: [990, 368], tone: "pending" })}
      ${link("bootstrap", "host", { from: "left", to: "right", toId: "", toT: 0.8, label: "bootstrap", labelAt: [985, 488], tone: "pending" })}`,
  })
})()

module.exports = [
  { id: "D32", group: "infraestructura", title: "Docker local", svg: d32 },
  { id: "D33", group: "infraestructura", title: "Staging preparado", svg: d33 },
]
