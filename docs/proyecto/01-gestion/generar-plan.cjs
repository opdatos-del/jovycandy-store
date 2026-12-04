// Genera los tres formatos de intercambio desde las mismas filas. Ejecutar desde cualquier directorio.
const fs = require("node:fs")
const path = require("node:path")
const responsable = "Analista De Operaciones y Datos Jr"
const fecha = "2026-12-03"
const fasesBase = [
  ["Análisis, auditoría y planificación", "Formalizar expediente, alcance y seguimiento.", "Alta", fecha, "En proceso"],
  ["Arquitectura y cimientos tecnológicos", "Consolidar límites, contratos y decisiones del monorepo.", "Alta", "2026-11-11", "En proceso"],
  ["Reconstrucción del CMS y plataforma administrativa", "Verificar paridad editorial y operación administrativa.", "Alta", "2026-11-11", "En proceso"],
  ["Seguridad, autenticación y autorización", "Acreditar control de acceso, privacidad y exposición de repositorio.", "Alta", "2026-11-20", "En proceso"],
  ["Reconstrucción del sitio corporativo y sistema de diseño", "Verificar marca y experiencia multidispositivo.", "Media", "2026-11-21", "En proceso"],
  ["Implementación del catálogo comercial", "Validar catálogo, productos, variantes y presentación visual.", "Alta", "2026-11-23", "En proceso"],
  ["Implementación de funcionalidades de compra B2C", "Cerrar checkout y posventa en laboratorios limpios.", "Alta", "2026-11-23", "Bloqueada"],
  ["Operación comercial e inventarios", "Cerrar controles de stock, pedidos y procedimiento operativo.", "Alta", "2026-11-23", "En proceso"],
  ["Integración de servicios externos", "Validar sandbox y acordar logística y facturación.", "Alta", "2026-11-27", "Bloqueada"],
  ["Infraestructura y preparación de staging", "Preparar un entorno aislado y ensayar recuperación con permiso.", "Alta", null, "Bloqueada"],
  ["Pruebas integrales y aseguramiento de calidad", "Cerrar cobertura funcional, visual, accesibilidad y rendimiento.", "Alta", "2026-11-26", "En proceso"],
  ["Puesta en producción y estabilización", "Formalizar el gate y el soporte posterior.", "Alta", null, "Pendiente"],
]
const fases = fasesBase.map(([nombre, descripcion, prioridad, fechaInicio, estatus], i) => ({
  nombre, descripcion, responsable, prioridad, fechaInicio, fechaFinEstimada: null, estatus, orden: i + 1,
}))
const tareasBase = [
  ["F01-T01","Expediente consolidado","Consolidar evidencia, discrepancias y alcance B2C","Obtener una línea base trazable","Auditoría local y GitHub","Alta","En proceso","Implementada",fecha,"3–5","","Validar enlaces, IDs y línea base","Expediente y manifest","EV-001,EV-003","docs/proyecto; 24a3565","RSK-002"],
  ["F01-T02","Ratificación de gestión","Confirmar patrocinio, responsables y capacidad","Convertir escenario en calendario aprobado","Acta, RACI y reestimación","Alta","Pendiente","Diseñada",null,"1–2","F01-T01","Acta firmada y capacidad por rol","Acta y cronograma aprobado","EV-001","docs/00-PLAN-MAESTRO.md","RSK-007"],
  ["F02-T01","Base reproducible","Documentar runtime, módulos y perfiles","Reproducir baseline desde un commit fijo","Monorepo y PostgreSQL de laboratorio","Alta","En proceso","Validada en laboratorio","2026-11-11","1–2","","Build y pruebas aisladas atribuibles al SHA","Línea base técnica","EV-003,EV-004","medusa-config.ts; 06ce23c; CI 47151044572","RSK-004"],
  ["F03-T01","Paridad editorial","Verificar CMS y permisos en Admin","Acreditar publicación y reversión editorial","Editorial, hero, eventos, marca y contactos","Alta","En proceso","Implementada","2026-11-11","3–5","F02-T01","Borrador oculto; publicación y revalidación comprobadas","Matriz y evidencia Admin","EV-003,EV-004,EV-014","apps/backend/src/admin; 24ba74d; CP-001","RSK-006"],
  ["F04-T01","Matriz de autorización","Contrastar UI y autorización del servidor","Acreditar segregación de funciones","Roles Admin y aislamiento de comprador","Alta","En proceso","Validada en laboratorio","2026-11-20","2–4","F02-T01","Pruebas positivas y negativas por rol/propiedad","Matriz de autorización","EV-003,EV-004,EV-013","apps/backend/src/modules/jovy-authz; 56acad0; CP-010","RSK-002"],
  ["F04-T02","Exposición y privacidad","Validar política de repositorio y secretos","Cerrar alcance de exposición y tratamiento de datos","Visibilidad, Gitleaks, dependencias, PII y retención","Alta","Bloqueada","Bloqueada",fecha,"2–4","F01-T01","Decisión documentada y revisión de alcance de escaneo","Resolución de visibilidad y controles","EV-002,EV-006","CI 45450870051; 04813d7; CP-014","RSK-002,RSK-006"],
  ["F05-T01","Paridad visual corporativa","Contrastar identidad y navegación","Demostrar experiencia adaptativa","Home, catálogo y navegación","Media","En proceso","Implementada","2026-11-21","3–5","F02-T01","Revisar tamaños meta, foco y ausencia de overflow","Inventario visual y capturas","EV-003,EV-008,EV-009,EV-010","apps/storefront/src/app/globals.css; 9a1cb87; CP-002","RSK-008"],
  ["F06-T01","Elegibilidad y catálogo","Verificar surtido, moneda y disponibilidad Jovy","Evitar publicaciones comerciales inconsistentes","Canal, variantes, precios e inventario","Alta","En proceso","Validada en laboratorio","2026-11-23","2–4","F02-T01","Pruebas de canal, precio e inventario exitosas","Matriz del catálogo","EV-003,EV-004,EV-011","4e08b74; apps/backend/integration-tests/http/commerce-operations.spec.ts; CP-003","RSK-005"],
  ["F06-T02","Medios y presentación","Contrastar presets, carga e imagen base","Consolidar banco visual reproducible","Product Card Visual Manager y Rings","Media","En proceso","Implementada","2026-11-24","2–4","F06-T01","Verificar cuatro modos, herencia, fallback y movimiento reducido","Matriz visual y banco de imágenes","EV-003,EV-015,EV-016","672e67d; card-visual.spec.ts; CP-004","RSK-008"],
  ["F07-T01","Integridad de compra y bloqueo post-orden","Diagnosticar el 504 y recuperar el recorrido","Completar pedidos y crear carrito siguiente","Carrito, checkout y pedidos en laboratorio","Alta","Bloqueada","Bloqueada","2026-11-23","3–7","F06-T01,F04-T01","Trazas explican el recurso bloqueado y la regresión pasa","Diagnóstico y expediente de cambios futuro","EV-004,EV-005,EV-012,EV-017","24a3565; apps/storefront/e2e-campaign/campaign.spec.ts; CP-005","RSK-001"],
  ["F07-T02","Cuenta y posventa","Verificar propiedad y ciclo de cuenta","Completar recorrido móvil y cliente alterno","Direcciones, pedidos, reorden, listas, avisos, preferencias, eliminación","Alta","Bloqueada","Parcialmente implementada","2026-11-27","2–4","F07-T01","Recorrido completo y denegaciones verificadas","Evidencia de cuenta","EV-005","34e3fab; campaign.spec.ts; CP-006","RSK-001,RSK-006"],
  ["F08-T01","Pedido e inventario","Formalizar manejo de reservas y excepciones","Acreditar operación comercial consistente","Inventario, promociones, preparación y devoluciones","Alta","En proceso","Parcialmente implementada","2026-11-23","3–6","F06-T01","Consistencia demostrada y reglas ratificadas","Flujo operativo y casos de prueba","EV-003,EV-004","docs/78-INVENTORY-RESERVAS-Y-CONCURRENCIA.md; CP-007","RSK-005"],
  ["F09-T01","Pagos sandbox conectados","Cerrar matriz B2 previa a cualquier uso real","Demostrar conciliación de cobro","Webhook, 3DS, rechazo, retorno y recuperación","Alta","Bloqueada","Bloqueada","2026-11-27","3–6","F07-T01","Evidencia sandbox conectada con autorización y sin dobles cobros","Matriz B2","EV-005","docs/97-MATRIZ-STRIPE-CHECKOUT-CUENTA.md; CP-008","RSK-003"],
  ["F09-T02","Logística y fiscal","Acordar requisitos y proveedor sin contratación en auditoría","Definir integración B2C comprobable","Tarifas, rastreo, emisión y cancelación","Alta","Pendiente","No iniciada",null,"3–6","F08-T01","Negocio aprueba políticas y plan sandbox","Contrato de negocio y aceptación","EV-003","docs/88-DECISIONES-COMERCIALES-PENDIENTES.md; CP-009","RSK-003,RSK-005"],
  ["F10-T01","Staging aislado","Verificar configuración y decisión de topología","Acreditar entorno de aceptación","Identidades, proxy TLS, red, datos sintéticos y secretos","Alta","Bloqueada","Diseñada",null,"3–6","F02-T01,F04-T02","Preflight, smoke y autorización trazables","Runbook y evidencia de entorno","EV-003","deploy/staging; CP-012","RSK-004"],
  ["F10-T02","Resiliencia operativa","Ensayar backup, restauración y rollback","Recuperar servicio y datos con tiempos medidos","PostgreSQL, medios, worker si se habilita","Alta","Pendiente","Diseñada",null,"2–5","F10-T01","Restauración validada y objetivos aprobados","Acta de recuperación","EV-003","deploy/staging/backup.sh; rollback.sh; CP-012","RSK-004"],
  ["F11-T01","Aceptación comercial","Ejecutar dos campañas 14/14","Demostrar repetibilidad y limpieza","Playwright, PostgreSQL efímero y pruebas HTTP de apoyo","Alta","Bloqueada","Bloqueada","2026-11-26","2–4","F07-T02","Dos IDs independientes, 14/14 y limpieza sin excepciones","Reportes QA","EV-004,EV-005,EV-007","docs/93-CAMPANA-COMERCIAL-LABORATORIO.md; CP-011","RSK-001"],
  ["F11-T02","Calidad transversal","Verificar accesibilidad, visuales y rendimiento","Acreditar experiencia y límites locales","Navegación, foco, breakpoints y métricas","Media","En proceso","Parcialmente implementada",fecha,"3–6","F05-T01,F06-T02","Matriz de dispositivos, comparación visual y presupuesto acordado","Reporte transversal","EV-003","docs/100-AUDITORIA-UX-INTEGRAL.md; CP-013","RSK-008"],
  ["F12-T01","Go/no-go y estabilización","Formalizar aceptación, ventana y soporte","Controlar salida y seguimiento","Aprobaciones, reversión, alertas y operación","Alta","Pendiente","No iniciada",null,"2–4","F01-T02,F09-T01,F09-T02,F10-T02,F11-T01,F11-T02","Firma de gates, responsables y plan posterior","Acta de salida y soporte","EV-005","docs/109-CIERRE-RELEASE-ECOMMERCE-CORE-DEV.md","RSK-001,RSK-003,RSK-004"],
]
const tareas = tareasBase.map(([id, nombre, descripcion, objetivo, alcance, prioridad, estatus, estadoTecnico, fechaInicio, esfuerzo, dependencias, aceptacion, entregables, evidencias, referencias, riesgos]) => ({
  id, fase: id.slice(0, 3), nombre, descripcion, objetivo, alcance, responsablePropuesto: responsable,
  prioridad, estatus, estadoTecnico, fechaInicio, fechaFinEstimada: null, esfuerzoEstimado: `${esfuerzo} DP`,
  dependencias: dependencias ? dependencias.split(",") : [], criteriosDeAceptacion: aceptacion,
  entregables, evidencias: evidencias.split(","), referencias, riesgosYBloqueos: riesgos.split(","),
}))
function csv(filas) {
  const esc = (valor) => `"${String(valor ?? "").replaceAll('"', '""')}"`
  return "\ufeff" + [Object.keys(filas[0]), ...filas.map(Object.values)].map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n"
}
function escribir(nombre, contenido) {
  fs.writeFileSync(path.join(__dirname, nombre), contenido, "utf8")
}
escribir("fases.csv", csv(fases))
escribir("tareas.csv", csv(tareas))
escribir("plan-proyecto.json", JSON.stringify({ version: "1.0", fecha, estado: "Propuesto", fases, tareas }, null, 2) + "\n")
const fasesTabla = fases.map((f) => `| F${String(f.orden).padStart(2, "0")} | ${f.nombre} | ${f.prioridad} | ${f.fechaInicio ?? "—"} | ${f.estatus} |`).join("\n")
const tareasTabla = tareas.map((t) => `| ${t.id} | ${t.nombre} | ${t.estadoTecnico} | ${t.esfuerzoEstimado} | ${t.dependencias.join(", ") || "—"} | ${t.evidencias.join(", ")} |`).join("\n")
escribir("FASES-Y-TAREAS.md", `# Fases y tareas\n\n**Versión:** 1.0 · **Fecha:** ${fecha} · **Estado:** propuesto  \n**Alcance:** importación tentativa al gestor B2C.  \n**Referencias:** [acta](GESTION.md), [cronograma](CRONOGRAMA.md), [evidencias](../10-evidencias/INDICE-EVIDENCIAS.md).  \n**Limitaciones:** esquemas de intercambio provisionales; responsable provisional y fechas sin ratificación.  \n**Historial:** 1.0 — primer plan exportable.\n\n[JSON completo](plan-proyecto.json) · [Fases UTF-8](fases.csv) · [Tareas UTF-8](tareas.csv). El ID de fase se deriva de su campo Orden: 1 → F01. Todos los campos del gestor están en el CSV/JSON. Las fechas previas al corte son aproximadas; cierre estimado por definir. El responsable provisional de cada fase y propuesto para cada tarea es **${responsable}**.\n\n| ID | Fase | Prioridad | Inicio | Estatus |\n|---|---|---|---|---|\n${fasesTabla}\n\n| ID | Tarea | Estado técnico | Esfuerzo | Dependencias | Evidencias |\n|---|---|---|---|---|---|\n${tareasTabla}\n`)
