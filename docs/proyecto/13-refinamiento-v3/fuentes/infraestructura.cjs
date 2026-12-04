const { canvas, group, node, noteBox, arrow, legend } = require("./lib.cjs")

const d10 = canvas({
  id: "D10", title: "Ambientes: qué se ejecutó, validó o solo está preparado", state: "AS-IS / TO-BE · matriz de evidencia",
  question: "¿Qué infraestructura existe y qué nivel de evidencia tiene cada entorno?",
  note: "Docker de presentación usa el compose raíz y no es staging. Staging y producción están preparados en archivos o pendientes de decisión; ninguno se representa como desplegado y validado.",
  width: 1320, height: 960,
  legendItems: [["ok", "Validado"], ["front", "Ejecutado"], ["pending", "Preparado"], ["bad", "No autorizado"]],
  body: `${group({ x: 40, y: 180, w: 1240, h: 590, title: "ESCALA DE EVIDENCIA · DE LOCAL A PRODUCCIÓN", tone: "neutral" })}
    ${node({ id: "dev", x: 65, y: 225, w: 180, h: 400, title: "DEV local", lines: ["Next dev :3000", "Medusa dev :9000", "PostgreSQL local", "file-local", "Sin Docker ni Redis"], tone: "front", tag: "Ejecutado local" })}
    ${node({ id: "lab", x: 265, y: 225, w: 180, h: 400, title: "Laboratorio efímero", lines: ["PostgreSQL aleatorio", "Backend y Next aislados", "Seed y fixtures DEMO", "Limpieza verificada", "No es staging"], tone: "ok", tag: "Validado LAB" })}
    ${node({ id: "docker", x: 465, y: 225, w: 180, h: 400, title: "Docker local", lines: ["compose.yaml raíz", "Storefront :3000", "Backend/Admin :9000", "PostgreSQL :5433", "Worker shared"], tone: "ok", tag: "Validado demo" })}
    ${node({ id: "ci", x: 665, y: 225, w: 180, h: 400, title: "GitHub CI", lines: ["5 jobs", "PostgreSQL 16 servicio", "Build, tipos, lint", "HTTP y módulos", "No despliega"], tone: "front", tag: "Ejecutado CI" })}
    ${node({ id: "staging", x: 865, y: 225, w: 180, h: 400, title: "Staging objetivo", lines: ["Caddy / TLS", "Next + server + worker", "PostgreSQL + Redis", "GHCR por digest", "Sin deploy remoto"], tone: "pending", tag: "Preparado código" })}
    ${node({ id: "prod", x: 1065, y: 225, w: 190, h: 400, title: "Producción objetivo", lines: ["Decisión no tomada", "Sin topología aprobada", "Sin restore/rollback", "Sin autorización", "NO-GO"], tone: "bad", tag: "No autorizado" })}
    ${noteBox(65, 650, 1190, 92, "Lectura correcta de la evidencia", ["DEV ejecuta; laboratorio valida; Docker local valida una demo; CI ejecuta controles; staging está preparado en código; producción no está autorizada.", "Un compose válido no demuestra un host operativo, TLS público, backup ni restauración."], "neutral")}
    ${arrow([[245, 800], [1065, 800]], "mayor exigencia de evidencia y autorización", { dashed: true, tone: "neutral", labelAt: [650, 790] })}`,
})

const d11 = canvas({
  id: "D11", title: "CI y liberación: jobs reales frente a gates humanos", state: "CI observado / staging preparado",
  question: "¿Qué demuestra un CI verde y qué sigue siendo una autorización separada?",
  note: "El workflow de staging se dispara manualmente y exige refs/heads/main. Publica imágenes por digest y despliega por SSH; el CI verde del mismo SHA es un requisito, no una aceptación comercial.",
  width: 1320, height: 1060,
  legendItems: [["front", "CI"], ["pending", "Staging futuro"], ["bad", "Gate no aprobado"], ["neutral", "Decisión"]],
  body: `${group({ x: 40, y: 180, w: 650, h: 440, title: "GITHUB ACTIONS · CI.YML", tone: "front" })}
    ${node({ id: "trigger", x: 65, y: 220, w: 170, h: 112, title: "Disparador", lines: ["push main/dev · PR · manual"], tone: "front", tag: "Entrada" })}
    ${node({ id: "build", x: 270, y: 220, w: 170, h: 90, title: "Tipos Medusa y build", lines: ["Publica .medusa/types"], tone: "front", tag: "Job 1" })}
    ${node({ id: "static", x: 475, y: 220, w: 170, h: 90, title: "Tipos, lint y unitarias", lines: ["needs: build"], tone: "front", tag: "Job 2" })}
    ${node({ id: "modules", x: 270, y: 355, w: 170, h: 90, title: "Integración módulos", lines: ["PostgreSQL 16 servicio"], tone: "front", tag: "Job 3" })}
    ${node({ id: "http", x: 475, y: 355, w: 170, h: 90, title: "Integración HTTP", lines: ["Matriz de seguridad"], tone: "front", tag: "Job 4" })}
    ${node({ id: "security", x: 270, y: 490, w: 170, h: 90, title: "Secretos y dependencias", lines: ["Gitleaks + audit prod"], tone: "front", tag: "Job 5" })}
    ${node({ id: "result", x: 70, y: 490, w: 170, h: 90, title: "Resultado CI", lines: ["5/5 para el SHA"], tone: "ok", tag: "Resultado" })}
    ${arrow([[235, 258], [270, 258]], "build", { tone: "front" })}
    ${arrow([[440, 258], [475, 258]], "artefacto", { tone: "front" })}
    ${arrow([[355, 296], [355, 355]], "ejecuta", { tone: "front" })}
    ${arrow([[355, 431], [355, 490]], "ejecuta", { tone: "front" })}
    ${arrow([[440, 393], [475, 393]], "matriz", { tone: "front" })}
    ${arrow([[240, 528], [270, 528]], "converge", { tone: "front" })}
    ${group({ x: 720, y: 180, w: 240, h: 395, title: "EVIDENCIA, NO APROBACIÓN", tone: "bad" })}
    ${node({ id: "accept", x: 745, y: 225, w: 190, h: 90, title: "Aceptación E2E", lines: ["11/14 en dos corridas", "504 post-orden abierto"], tone: "bad", tag: "Gate abierto" })}
    ${node({ id: "commercial", x: 745, y: 380, w: 190, h: 112, title: "Aprobación comercial", lines: ["Precio, stock, envío y fiscal"], tone: "pending", tag: "Negocio" })}
    ${noteBox(745, 500, 190, 55, "Regla", ["CI verde no equivale a release."], "neutral")}
    ${group({ x: 990, y: 180, w: 290, h: 650, title: "STAGING.YML · MANUAL, MAIN", tone: "pending" })}
    ${node({ id: "gate", x: 1015, y: 225, w: 240, h: 78, title: "Condición de entrada", lines: ["CI success del mismo SHA", "refs/heads/main + dispatch"], tone: "pending", tag: "Gate" })}
    ${node({ id: "ghcr", x: 1015, y: 345, w: 240, h: 78, title: "staging-images", lines: ["Build y push por digest"], tone: "pending", tag: "Publicación" })}
    ${node({ id: "ssh", x: 1015, y: 465, w: 240, h: 78, title: "staging · SSH", lines: ["deploy.sh + smoke"], tone: "pending", tag: "Despliegue" })}
    ${node({ id: "rollback", x: 1015, y: 585, w: 240, h: 78, title: "Rollback y restore", lines: ["No ensayados en staging"], tone: "bad", tag: "Pendiente" })}
    ${node({ id: "release", x: 1015, y: 705, w: 240, h: 112, title: "Liberación", lines: ["Requiere aprobación humana"], tone: "bad", tag: "No autorizado" })}
    ${arrow([[980, 315], [1015, 264]], "mismo SHA + main", { tone: "pending", labelAt: [975, 285] })}
    ${arrow([[1135, 303], [1135, 345]], "digest", { tone: "pending" })}
    ${arrow([[1135, 423], [1135, 465]], "SSH", { tone: "pending" })}
    ${arrow([[1135, 543], [1135, 585]], "si falla", { tone: "bad" })}
    ${arrow([[1135, 663], [1135, 705]], "solo tras aprobar", { tone: "bad" })}`,
})

const d32 = canvas({
  id: "D32", title: "Docker para presentación local", state: "VALIDADO DEMO · compose raíz",
  question: "¿Cómo se sirve la demo local y en qué se diferencia de staging?",
  note: "Compose raíz: puertos publicados en 127.0.0.1 por defecto, HTTP, worker shared, sin Redis, file-local y volúmenes locales. No es un servidor expuesto ni staging.",
  width: 1320, height: 900,
  legendItems: [["front", "Interfaz"], ["back", "Aplicación"], ["data", "Datos"], ["pending", "One-shot / opcional"]],
  body: `${group({ x: 40, y: 180, w: 1240, h: 180, title: "HOST · LOOPBACK 127.0.0.1", tone: "front" })}
    ${node({ id: "browser", x: 70, y: 215, w: 300, h: 78, title: "Navegador del presentador", lines: ["http://localhost:3000", "http://localhost:9000/app"], tone: "front", tag: "Interfaz" })}
    ${noteBox(410, 210, 820, 100, "Publicación de puertos", ["Storefront 3000, backend/Admin 9000 y PostgreSQL 5433 se publican sólo en loopback.", "No hay TLS, proxy público, Redis ni backup remoto en esta topología."], "neutral")}
    ${group({ x: 40, y: 390, w: 1240, h: 330, title: "RED INTERNA COMPOSE · SERVICIOS PERMANENTES", tone: "back" })}
    ${node({ id: "front", x: 70, y: 430, w: 220, h: 95, title: "storefront", lines: ["Next.js standalone :3000", "MEDUSA_BACKEND_URL=http://backend:9000"], tone: "front", tag: "Servicio" })}
    ${node({ id: "backend", x: 330, y: 430, w: 250, h: 95, title: "backend + Admin", lines: ["Medusa :9000", "WORKER_MODE=shared", "GET /health/ready"], tone: "back", tag: "Servicio" })}
    ${node({ id: "pg", x: 620, y: 430, w: 230, h: 95, title: "postgres", lines: ["PostgreSQL 16", "healthcheck pg_isready", ":5433 → :5432"], tone: "data", tag: "Servicio" })}
    ${node({ id: "media", x: 890, y: 430, w: 170, h: 95, title: "media-data", lines: ["/app/static", "file-local"], tone: "data", tag: "Volumen" })}
    ${node({ id: "demo", x: 1090, y: 430, w: 150, h: 95, title: "demo-data", lines: ["publishable key", "lectura storefront"], tone: "data", tag: "Volumen" })}
    ${arrow([[220, 293], [180, 430]], "HTTP :3000", { tone: "front" })}
    ${arrow([[370, 293], [455, 430]], "HTTP :9000/app", { tone: "back" })}
    ${arrow([[290, 477], [330, 477]], "backend:9000", { tone: "back" })}
    ${arrow([[580, 477], [620, 477]], "SQL :5432", { tone: "data" })}
    ${arrow([[580, 500], [890, 500]], "media URL", { tone: "data" })}
    ${arrow([[450, 525], [450, 610]], "seed/key", { tone: "pending" })}
    ${group({ x: 40, y: 750, w: 1240, h: 112, title: "ARRANQUE · TAREAS ONE-SHOT", tone: "pending" })}
    ${node({ id: "migrate", x: 65, y: 780, w: 180, h: 50, title: "migrate", lines: ["db:migrate + search"], tone: "pending", tag: "One-shot" })}
    ${node({ id: "key", x: 275, y: 780, w: 180, h: 50, title: "bootstrap-key", lines: ["publishable key"], tone: "pending", tag: "One-shot" })}
    ${node({ id: "seed", x: 485, y: 780, w: 180, h: 50, title: "seed", lines: ["comercio + catálogo"], tone: "pending", tag: "One-shot" })}
    ${node({ id: "admin", x: 695, y: 780, w: 190, h: 50, title: "superadmin", lines: ["profile admin · manual"], tone: "pending", tag: "Opcional" })}
    ${noteBox(925, 766, 330, 68, "Secuencia", ["postgres healthy → migrate → bootstrap-key → seed → backend healthy → storefront."], "neutral")}`,
})

const d33 = canvas({
  id: "D33", title: "Arquitectura de staging preparada en código", state: "TO-BE · NO DESPLEGADO",
  question: "¿Cómo se enrutan las peticiones y qué servicios separa el compose de staging?",
  note: "Caddy usa TLS interno; no equivale a un certificado público confiable. Redis está configurado en Compose pero no se acreditó ejecución remota. El almacenamiento activo del compose es local, no S3.",
  width: 1320, height: 980,
  legendItems: [["front", "Borde / frontend"], ["back", "Medusa"], ["data", "Persistencia"], ["pending", "Pipeline"]],
  body: `${group({ x: 40, y: 180, w: 300, h: 560, title: "INTERNET / CLIENTE", tone: "front" })}
    ${node({ id: "client", x: 65, y: 220, w: 250, h: 85, title: "Cliente HTTPS", lines: ["Storefront público", "Admin vía /api/medusa/app"], tone: "front", tag: "Interfaz" })}
    ${noteBox(65, 340, 250, 120, "TLS", ["Caddy: tls internal.", "El certificado interno necesita confianza explícita; no se declara CA pública."], "pending")}
    ${group({ x: 370, y: 180, w: 610, h: 700, title: "HOST STAGING · RED INTERNA", tone: "back" })}
    ${node({ id: "caddy", x: 395, y: 220, w: 220, h: 92, title: "Caddy :80/:443", lines: ["handle_path /api/medusa/*", "quita el prefijo"], tone: "front", tag: "Proxy" })}
    ${node({ id: "front", x: 395, y: 355, w: 220, h: 92, title: "storefront", lines: ["Next.js standalone :3000", "/api/revalidate"], tone: "front", tag: "Servicio" })}
    ${node({ id: "server", x: 650, y: 355, w: 150, h: 92, title: "Medusa server", lines: ["WORKER_MODE=server"], tone: "back", tag: "Servicio" })}
    ${node({ id: "worker", x: 820, y: 355, w: 135, h: 92, title: "worker", lines: ["WORKER_MODE=worker"], tone: "back", tag: "Servicio" })}
    ${node({ id: "pg", x: 650, y: 520, w: 150, h: 92, title: "PostgreSQL", lines: ["volumen", "healthcheck"], tone: "data", tag: "Servicio" })}
    ${node({ id: "redis", x: 820, y: 520, w: 135, h: 92, title: "Redis 7.4", lines: ["5 DB lógicas", "AOF + password"], tone: "data", tag: "Servicio" })}
    ${node({ id: "media", x: 395, y: 520, w: 220, h: 92, title: "media-data", lines: ["FILE_STORAGE_PROVIDER=local", "STAGING_ALLOW_LOCAL_STORAGE=true"], tone: "data", tag: "Volumen" })}
    ${node({ id: "data", x: 650, y: 650, w: 305, h: 75, title: "staging-data", lines: ["publishable key y bootstrap"], tone: "data", tag: "Volumen" })}
    ${arrow([[315, 263], [395, 263]], "HTTPS", { tone: "front" })}
    ${arrow([[615, 260], [650, 355]], "/api/medusa/* → :9000", { tone: "back", labelAt: [650, 320] })}
    ${arrow([[615, 280], [615, 355]], "default → :3000", { tone: "front", labelAt: [610, 330] })}
    ${arrow([[450, 447], [650, 400]], "backend:9000", { tone: "back" })}
    ${arrow([[725, 447], [725, 520]], "SQL", { tone: "data" })}
    ${arrow([[887, 447], [887, 520]], "Redis", { tone: "data" })}
    ${arrow([[800, 447], [800, 520]], "jobs", { tone: "pending" })}
    ${arrow([[505, 447], [505, 520]], "media", { tone: "data" })}
    ${group({ x: 1000, y: 180, w: 280, h: 520, title: "PIPELINE / ARTEFACTOS", tone: "pending" })}
    ${node({ id: "ghcr", x: 1025, y: 225, w: 230, h: 78, title: "GHCR", lines: ["backend/storefront @digest"], tone: "pending", tag: "Imagen" })}
    ${node({ id: "ssh", x: 1025, y: 345, w: 230, h: 78, title: "Deploy SSH", lines: ["deploy.sh + smoke"], tone: "pending", tag: "Workflow" })}
    ${node({ id: "bootstrap", x: 1025, y: 465, w: 230, h: 78, title: "bootstrap", lines: ["migrate · key · seed"], tone: "pending", tag: "Perfil" })}
    ${node({ id: "pending", x: 1025, y: 585, w: 230, h: 78, title: "Operación remota", lines: ["No desplegada/validada"], tone: "bad", tag: "Límite" })}
    ${arrow([[910, 264], [1025, 264]], "publica", { tone: "pending" })}
    ${arrow([[1130, 303], [1130, 345]], "SSH", { tone: "pending" })}
    ${arrow([[1130, 423], [1130, 465]], "bootstrap", { tone: "pending" })}
    ${arrow([[1130, 543], [1130, 585]], "pendiente", { tone: "bad" })}
    ${arrow([[1025, 384], [980, 384]], "artefacto", { tone: "pending" })}`,
})

module.exports = [
  { id: "D10", group: "infraestructura", title: "Ambientes y evidencia", svg: d10 },
  { id: "D11", group: "infraestructura", title: "CI y gates de liberación", svg: d11 },
  { id: "D32", group: "infraestructura", title: "Docker local", svg: d32 },
  { id: "D33", group: "infraestructura", title: "Staging preparado", svg: d33 },
]
