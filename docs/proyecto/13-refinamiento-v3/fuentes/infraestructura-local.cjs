const { canvas, group, node, noteBox, arrow, legend } = require("./lib.cjs")

const d32 = canvas({
  id: "D32", title: "Docker para presentación local", state: "VALIDADO DEMO · compose raíz",
  question: "¿Cómo se sirve la demo local y en qué se diferencia de staging?",
  note: "Compose raíz: puertos publicados en 127.0.0.1 por defecto, HTTP, worker shared, sin Redis, file-local y volúmenes locales. No es un servidor expuesto ni staging.",
  width: 1320, height: 920,
  legendItems: [["front", "Interfaz"], ["back", "Aplicación"], ["data", "Datos"], ["pending", "One-shot / opcional"]],
  body: `${group({ x: 40, y: 180, w: 1240, h: 170, title: "HOST · LOOPBACK 127.0.0.1", tone: "front" })}
    ${node({ id: "browser", x: 70, y: 215, w: 360, h: 90, title: "Navegador del presentador", lines: ["Storefront: http://localhost:3000", "Admin: http://localhost:9000/app"], tone: "front", tag: "Interfaz" })}
    ${noteBox(470, 210, 760, 95, "Publicación", ["Storefront 3000, backend/Admin 9000 y PostgreSQL 5433 se publican sólo en loopback.", "No hay TLS, proxy público, Redis ni backup remoto en esta topología."], "neutral")}
    ${group({ x: 40, y: 390, w: 1240, h: 210, title: "RED INTERNA COMPOSE · SERVICIOS PERMANENTES", tone: "back" })}
    ${node({ id: "front", x: 70, y: 430, w: 240, h: 100, title: "storefront", lines: ["Next.js standalone :3000", "backend:9000"], tone: "front", tag: "Servicio" })}
    ${node({ id: "backend", x: 350, y: 430, w: 260, h: 100, title: "backend + Admin", lines: ["Medusa :9000", "WORKER_MODE=shared", "GET /health/ready"], tone: "back", tag: "Servicio" })}
    ${node({ id: "pg", x: 650, y: 430, w: 220, h: 100, title: "postgres", lines: ["PostgreSQL 16", "pg_isready", ":5433 → :5432"], tone: "data", tag: "Servicio" })}
    ${node({ id: "media", x: 910, y: 430, w: 160, h: 100, title: "media-data", lines: ["/app/static", "file-local"], tone: "data", tag: "Volumen" })}
    ${node({ id: "demo", x: 1110, y: 430, w: 140, h: 100, title: "demo-data", lines: ["publishable key", "lectura storefront"], tone: "data", tag: "Volumen" })}
    ${arrow([[235, 305], [170, 430]], "HTTP :3000", { tone: "front" })}
    ${arrow([[400, 305], [420, 430]], "HTTP :9000/app", { tone: "back" })}
    ${arrow([[310, 480], [350, 480]], "", { tone: "back" })}
    ${arrow([[610, 480], [650, 480]], "SQL :5432", { tone: "data" })}
    ${arrow([[610, 510], [610, 570], [910, 570], [910, 530]], "media URL", { tone: "data", labelAt: [760, 562] })}
    ${group({ x: 40, y: 640, w: 1240, h: 150, title: "ARRANQUE · TAREAS ONE-SHOT", tone: "pending" })}
    ${node({ id: "migrate", x: 65, y: 680, w: 170, h: 78, title: "migrate", lines: ["db:migrate + search"], tone: "pending", tag: "One-shot" })}
    ${node({ id: "key", x: 265, y: 680, w: 170, h: 78, title: "bootstrap-key", lines: ["publishable key"], tone: "pending", tag: "One-shot" })}
    ${node({ id: "seed", x: 465, y: 680, w: 170, h: 78, title: "seed", lines: ["comercio + catálogo"], tone: "pending", tag: "One-shot" })}
    ${node({ id: "admin", x: 665, y: 680, w: 190, h: 78, title: "superadmin", lines: ["profile admin · manual"], tone: "pending", tag: "Opcional" })}
    ${node({ id: "order", x: 905, y: 680, w: 330, h: 78, title: "Secuencia de arranque", lines: ["postgres healthy → migrate → key → seed", "→ backend healthy → storefront"], tone: "neutral", tag: "Orden" })}
    ${arrow([[235, 814], [265, 814]], "1", { tone: "pending" })}
    ${arrow([[435, 814], [465, 814]], "2", { tone: "pending" })}
    ${arrow([[635, 814], [665, 814]], "3", { tone: "pending" })}
    ${arrow([[855, 814], [905, 814]], "luego", { tone: "pending" })}`,
})

const d33 = canvas({
  id: "D33", title: "Arquitectura de staging preparada en código", state: "TO-BE · NO DESPLEGADO",
  question: "¿Cómo se enrutan las peticiones y qué servicios separa el compose de staging?",
  note: "Caddy usa TLS interno; no equivale a un certificado público confiable. Redis está configurado en Compose pero no se acreditó ejecución remota. El almacenamiento activo del compose es local, no S3.",
  width: 1320, height: 1050,
  legendItems: [["front", "Borde / frontend"], ["back", "Medusa"], ["data", "Persistencia"], ["pending", "Pipeline"]],
  body: `${group({ x: 40, y: 180, w: 300, h: 160, title: "INTERNET / CLIENTE", tone: "front" })}
    ${node({ id: "client", x: 65, y: 215, w: 250, h: 90, title: "Cliente HTTPS", lines: ["Storefront público", "Admin: /api/medusa/app"], tone: "front", tag: "Interfaz" })}
    ${group({ x: 40, y: 370, w: 800, h: 560, title: "HOST STAGING · RED INTERNA", tone: "back" })}
    ${node({ id: "caddy", x: 70, y: 410, w: 230, h: 95, title: "Caddy :80/:443", lines: ["tls internal", "handle_path /api/medusa/*"], tone: "front", tag: "Proxy" })}
    ${node({ id: "front", x: 330, y: 410, w: 240, h: 95, title: "storefront", lines: ["Next.js :3000", "/api/revalidate"], tone: "front", tag: "Servicio" })}
    ${node({ id: "server", x: 600, y: 410, w: 210, h: 95, title: "Medusa server", lines: ["WORKER_MODE=server", "API + Admin"], tone: "back", tag: "Servicio" })}
    ${node({ id: "worker", x: 840, y: 410, w: 180, h: 95, title: "worker", lines: ["WORKER_MODE=worker"], tone: "back", tag: "Servicio" })}
    ${node({ id: "data", x: 70, y: 590, w: 220, h: 100, title: "staging-data", lines: ["publishable key", "bootstrap"], tone: "data", tag: "Volumen" })}
    ${node({ id: "media", x: 320, y: 590, w: 220, h: 100, title: "media-data", lines: ["FILE_STORAGE_PROVIDER=local", "local storage permitido"], tone: "data", tag: "Volumen" })}
    ${node({ id: "pg", x: 570, y: 590, w: 220, h: 100, title: "PostgreSQL", lines: ["postgres:16-alpine", "volumen + healthcheck"], tone: "data", tag: "Servicio" })}
    ${node({ id: "redis", x: 820, y: 590, w: 200, h: 100, title: "Redis 7.4", lines: ["5 DB lógicas", "AOF + password"], tone: "data", tag: "Servicio" })}
    ${noteBox(70, 730, 950, 80, "TLS y límites", ["Caddy usa TLS interno: el visitante necesita confianza explícita; no se declara CA pública.", "El compose activo usa file-local; S3 no forma parte de esta topología."], "pending")}
    ${arrow([[200, 305], [185, 410]], "HTTPS", { tone: "front" })}
    ${arrow([[300, 457], [330, 457]], "default", { tone: "front" })}
    ${arrow([[300, 470], [315, 470], [315, 550], [705, 550], [705, 505]], "/api/medusa/*", { tone: "back", labelAt: [480, 540] })}
    ${arrow([[570, 457], [600, 457]], "", { tone: "back" })}
    ${arrow([[450, 505], [450, 590]], "media URL", { tone: "data", labelAt: [395, 570] })}
    ${arrow([[705, 505], [705, 590]], "SQL", { tone: "data" })}
    ${arrow([[930, 505], [930, 590]], "Redis", { tone: "data" })}
    ${group({ x: 870, y: 180, w: 410, h: 160, title: "PIPELINE / ARTEFACTOS", tone: "pending" })}
    ${node({ id: "ghcr", x: 895, y: 215, w: 170, h: 85, title: "GHCR", lines: ["backend/storefront @digest"], tone: "pending", tag: "Imagen" })}
    ${node({ id: "ssh", x: 1090, y: 215, w: 170, h: 85, title: "Deploy SSH", lines: ["deploy.sh + smoke"], tone: "pending", tag: "Workflow" })}
    ${node({ id: "bootstrap", x: 895, y: 330, w: 365, h: 70, title: "Bootstrap remoto", lines: ["migrate · key · seed; operación no desplegada"], tone: "pending", tag: "Perfil" })}
    ${arrow([[1065, 258], [1090, 258]], "digest", { tone: "pending" })}
    ${arrow([[1175, 300], [1175, 330]], "SSH", { tone: "pending" })}`,
})

module.exports = [
  { id: "D32", group: "infraestructura", title: "Docker local", svg: d32 },
  { id: "D33", group: "infraestructura", title: "Staging preparado", svg: d33 },
]
