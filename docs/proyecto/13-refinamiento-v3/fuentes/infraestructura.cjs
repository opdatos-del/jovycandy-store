const { canvas, group, node, noteBox, arrowBetween, arrow } = require("./lib.cjs")

const d10 = canvas({
  id: "D10", title: "Ambientes: qué se ejecutó, validó o solo está preparado", state: "AS-IS / TO-BE · matriz de evidencia",
  question: "¿Qué infraestructura existe y qué nivel de evidencia tiene cada entorno?",
  note: "Esta matriz compara entornos; no representa un flujo entre ellos. Docker de presentación usa el compose raíz y no es staging. Staging y producción están preparados en archivos o pendientes de decisión: ninguno se dibuja como desplegado y validado.",
  width: 1320, height: 960,
  legendItems: [["ok", "Validado"], ["front", "Ejecutado"], ["pending", "Preparado"], ["bad", "No autorizado"]],
  body: `${group({ id: "evidence-scale", x: 40, y: 180, w: 1240, h: 680, title: "ESCALA DE EVIDENCIA · DE LOCAL A PRODUCCIÓN", tone: "neutral" })}
    ${node({ id: "dev", x: 65, y: 225, w: 180, h: 380, title: "DEV local", lines: ["Next dev :3000", "Medusa dev :9000", "PostgreSQL local", "file-local", "Sin Docker ni Redis"], tone: "front", tag: "Ejecutado local", inGroup: "evidence-scale", standalone: true })}
    ${node({ id: "lab", x: 265, y: 225, w: 180, h: 380, title: "Laboratorio efímero", lines: ["PostgreSQL aleatorio", "Backend y Next aislados", "Seed y fixtures DEMO", "Limpieza verificada", "No es staging"], tone: "ok", tag: "Validado LAB", inGroup: "evidence-scale", standalone: true })}
    ${node({ id: "docker", x: 465, y: 225, w: 180, h: 380, title: "Docker local", lines: ["compose.yaml raíz", "Storefront :3000", "Backend/Admin :9000", "PostgreSQL :5433", "Worker shared"], tone: "ok", tag: "Validado demo", inGroup: "evidence-scale", standalone: true })}
    ${node({ id: "ci", x: 665, y: 225, w: 180, h: 380, title: "GitHub CI", lines: ["5 jobs", "PostgreSQL 16 servicio", "Build, tipos, lint", "HTTP y módulos", "No despliega"], tone: "front", tag: "Ejecutado CI", inGroup: "evidence-scale", standalone: true })}
    ${node({ id: "staging", x: 865, y: 225, w: 180, h: 380, title: "Staging objetivo", lines: ["Caddy / TLS interno", "Next + server + worker", "PostgreSQL + Redis", "GHCR por digest", "Sin deploy remoto"], tone: "pending", tag: "Preparado código", inGroup: "evidence-scale", standalone: true })}
    ${node({ id: "prod", x: 1065, y: 225, w: 180, h: 380, title: "Producción objetivo", lines: ["Decisión no tomada", "Sin topología aprobada", "Sin restore/rollback", "Sin autorización", "NO-GO"], tone: "bad", tag: "No autorizado", inGroup: "evidence-scale", standalone: true })}
    ${noteBox(65, 640, 1190, 80, "Lectura correcta de la evidencia", ["DEV ejecuta; laboratorio valida; Docker local valida una demo; CI ejecuta controles; staging está preparado en código; producción no está autorizada.", "Un compose válido no demuestra un host operativo, TLS público, backup ni restauración."], "neutral", "note-evidence")}
    ${arrow([[40, 830], [1280, 830]], "mayor exigencia de evidencia y autorización", { dashed: true, tone: "neutral", labelAt: [660, 818] })}`,
})

const d11 = (() => {
  const n = {}
  const put = (spec) => { n[spec.id] = spec; return node(spec) }
  const link = (a, b, opts = {}) => arrowBetween(n[a], n[b], opts)
  return canvas({
    id: "D11", title: "CI y liberación: jobs reales frente a gates humanos", state: "CI observado / staging preparado",
    question: "¿Qué demuestra un CI verde y qué sigue siendo una autorización separada?",
    note: "Cinco jobs: `build` publica tipos; `static` depende de `build`; integración de módulos, integración HTTP y seguridad corren en paralelo. Un CI 5/5 del mismo SHA es requisito de staging, no aceptación comercial. El despliegue, el smoke, el rollback y la liberación son decisiones distintas.",
    width: 1320, height: 1260,
    legendItems: [["front", "CI"], ["pending", "Staging futuro"], ["bad", "Gate no aprobado"], ["neutral", "Decisión"]],
    body: `${group({ id: "ci", x: 40, y: 180, w: 900, h: 520, title: "GITHUB ACTIONS · CI.YML", tone: "front" })}
      ${put({ id: "trigger", x: 65, y: 215, w: 160, h: 80, title: "Disparador", lines: ["push · PR · manual"], tone: "front", tag: "Entrada", inGroup: "ci" })}
      ${put({ id: "build", x: 65, y: 330, w: 160, h: 110, title: "Tipos Medusa y build", lines: ["Job 1", "Publica .medusa/types"], tone: "front", tag: "Job 1", inGroup: "ci" })}
      ${put({ id: "static", x: 245, y: 330, w: 160, h: 110, title: "Tipos, lint y unitarias", lines: ["Job 2", "needs: build"], tone: "front", tag: "Job 2", inGroup: "ci" })}
      ${put({ id: "modules", x: 425, y: 330, w: 160, h: 116, title: "Integración módulos", lines: ["Job 3", "PostgreSQL 16 servicio"], tone: "front", tag: "Job 3", inGroup: "ci" })}
      ${put({ id: "http", x: 605, y: 330, w: 160, h: 110, title: "Integración HTTP", lines: ["Job 4", "Matriz de seguridad"], tone: "front", tag: "Job 4", inGroup: "ci" })}
      ${put({ id: "security", x: 780, y: 330, w: 155, h: 116, title: "Secretos y dependencias", lines: ["Job 5", "Gitleaks + audit prod"], tone: "front", tag: "Job 5", inGroup: "ci" })}
      ${put({ id: "result", x: 425, y: 560, w: 260, h: 80, title: "CI 5/5 del SHA", lines: ["Convergencia de los cinco jobs"], tone: "ok", tag: "Resultado", inGroup: "ci" })}
      ${link("build", "static", { label: "", tone: "front" })}
      ${arrow([[145, 295], [145, 305], [145, 330]], "", { tone: "front" })}
      ${arrow([[145, 295], [145, 305], [325, 305], [325, 330]], "", { tone: "front" })}
      ${arrow([[145, 295], [145, 305], [505, 305], [505, 330]], "", { tone: "front" })}
      ${arrow([[145, 295], [145, 305], [685, 305], [685, 330]], "", { tone: "front" })}
      ${arrow([[145, 295], [145, 305], [865, 305], [865, 330]], "", { tone: "front" })}
      ${arrow([[145, 440], [145, 500], [555, 500], [555, 560]], "", { tone: "front" })}
      ${arrow([[325, 440], [325, 500], [555, 500], [555, 560]], "", { tone: "front" })}
      ${arrow([[505, 446], [505, 500], [555, 500], [555, 560]], "", { tone: "front" })}
      ${arrow([[685, 440], [685, 500], [555, 500], [555, 560]], "", { tone: "front" })}
      ${arrow([[865, 446], [865, 500], [555, 500], [555, 560]], "", { tone: "front" })}
      ${group({ id: "evidence", x: 960, y: 180, w: 320, h: 220, title: "EVIDENCIA, NO APROBACIÓN", tone: "bad" })}
      ${put({ id: "accept", x: 985, y: 225, w: 270, h: 70, title: "Aceptación E2E", lines: ["504 local cerrado; regresión pendiente"], tone: "bad", tag: "Gate abierto", inGroup: "evidence", standalone: true })}
      ${put({ id: "commercial", x: 985, y: 310, w: 270, h: 75, title: "Aprobación comercial", lines: ["precio, stock, envío y fiscal"], tone: "pending", tag: "Negocio", inGroup: "evidence", standalone: true })}
      ${group({ id: "staging", x: 960, y: 420, w: 320, h: 740, title: "STAGING.YML · MANUAL, MAIN", tone: "pending" })}
      ${put({ id: "gate", x: 985, y: 460, w: 270, h: 84, title: "Condición de entrada", lines: ["CI success del mismo SHA", "refs/heads/main + dispatch"], tone: "pending", tag: "Gate", inGroup: "staging" })}
      ${put({ id: "ghcr", x: 985, y: 570, w: 270, h: 80, title: "staging-images", lines: ["Build y push por digest"], tone: "pending", tag: "Publicación", inGroup: "staging" })}
      ${put({ id: "deploy", x: 985, y: 680, w: 270, h: 70, title: "staging · SSH", lines: ["deploy.sh + smoke"], tone: "pending", tag: "Despliegue", inGroup: "staging" })}
      ${put({ id: "deploy-ok", x: 985, y: 780, w: 270, h: 70, title: "Despliegue OK", lines: ["smoke responde"], tone: "ok", tag: "Éxito", inGroup: "staging" })}
      ${put({ id: "smoke-fail", x: 985, y: 880, w: 270, h: 70, title: "Smoke falla", lines: ["salud o rutas"], tone: "bad", tag: "Fallo", inGroup: "staging" })}
      ${put({ id: "rollback", x: 985, y: 980, w: 270, h: 70, title: "Rollback", lines: ["restaura digest anterior"], tone: "pending", tag: "Pendiente", inGroup: "staging" })}
      ${put({ id: "release", x: 985, y: 1080, w: 270, h: 70, title: "Liberación", lines: ["requiere aprobación humana"], tone: "bad", tag: "No autorizado", inGroup: "staging" })}
      ${link("result", "gate", { from: "right", to: "left", via: [[900, 600], [900, 500]], label: "mismo SHA + main", labelAt: [900, 560], tone: "pending" })}
      ${link("gate", "ghcr", { from: "bottom", to: "top", label: "digest", labelAt: [1140, 560], tone: "pending" })}
      ${link("ghcr", "deploy", { from: "bottom", to: "top", label: "SSH", labelAt: [1140, 668], tone: "pending" })}
      ${link("deploy", "deploy-ok", { from: "bottom", to: "top", label: "smoke ok", labelAt: [1140, 762], tone: "ok" })}
      ${link("deploy", "smoke-fail", { from: "bottom", to: "left", toT: 0.75, via: [[980, 750], [900, 750], [900, 932]], label: "smoke falla", labelAt: [930, 850], tone: "bad" })}
      ${link("smoke-fail", "rollback", { from: "bottom", to: "top", label: "revierte", labelAt: [1140, 962], tone: "pending" })}
      ${link("deploy-ok", "release", { from: "left", to: "left", via: [[960, 815], [960, 1115], [985, 1115]], label: "solicita", labelAt: [950, 1000], tone: "ok" })}`,
  })
})()

module.exports = [
  { id: "D10", group: "infraestructura", title: "Ambientes y evidencia", svg: d10 },
  { id: "D11", group: "infraestructura", title: "CI y gates de liberación", svg: d11 },
]
