# Fases y tareas

**Versión:** 1.1 · **Fecha:** 2026-12-12 · **Estado:** propuesto, conciliado con el corte `cf44962`
**Alcance:** importación tentativa al gestor B2C.
**Referencias:** [acta](GESTION.md), [cronograma](CRONOGRAMA.md), [evidencias](../10-evidencias/INDICE-EVIDENCIAS.md).
**Limitaciones:** esquemas de intercambio provisionales; responsable provisional y fechas sin ratificación.
**Historial:** 1.0 — primer plan exportable. · 1.1 — estados conciliados con [ACTUALIZACION-JOVYPROJECTS](ACTUALIZACION-JOVYPROJECTS.md); los identificadores `F01-T01`…`F12-T01` se conservan y el mapeo a las 11 fases reales del gestor está en su tabla de equivalencias.

[JSON completo](plan-proyecto.json) · [Fases UTF-8](fases.csv) · [Tareas UTF-8](tareas.csv). El ID de fase se deriva de su campo Orden: 1 → F01. Todos los campos del gestor están en el CSV/JSON. Las fechas previas al corte son aproximadas; cierre estimado por definir. El responsable provisional de cada fase y propuesto para cada tarea es **Analista De Operaciones y Datos Jr**.

| ID | Fase | Prioridad | Inicio | Estatus |
|---|---|---|---|---|
| F01 | Análisis, auditoría y planificación | Alta | 2026-12-03 | En proceso |
| F02 | Arquitectura y cimientos tecnológicos | Alta | 2026-11-11 | En proceso |
| F03 | Reconstrucción del CMS y plataforma administrativa | Alta | 2026-11-11 | En proceso |
| F04 | Seguridad, autenticación y autorización | Alta | 2026-11-20 | En proceso |
| F05 | Reconstrucción del sitio corporativo y sistema de diseño | Media | 2026-11-21 | En proceso |
| F06 | Implementación del catálogo comercial | Alta | 2026-11-23 | En proceso |
| F07 | Implementación de funcionalidades de compra B2C | Alta | 2026-11-23 | Bloqueada |
| F08 | Operación comercial e inventarios | Alta | 2026-11-23 | En proceso |
| F09 | Integración de servicios externos | Alta | 2026-11-27 | Bloqueada |
| F10 | Infraestructura y preparación de staging | Alta | — | Bloqueada |
| F11 | Pruebas integrales y aseguramiento de calidad | Alta | 2026-11-26 | En proceso |
| F12 | Puesta en producción y estabilización | Alta | — | Pendiente |

| ID | Tarea | Estado técnico | Esfuerzo | Dependencias | Evidencias |
|---|---|---|---|---|---|
| F01-T01 | Expediente consolidado | Implementada | 3–5 DP | — | EV-001, EV-003 |
| F01-T02 | Ratificación de gestión | Diseñada | 1–2 DP | F01-T01 | EV-001 |
| F02-T01 | Base reproducible | Validada en laboratorio | 1–2 DP | — | EV-003, EV-004 |
| F03-T01 | Paridad editorial | Implementada | 3–5 DP | F02-T01 | EV-003, EV-004, EV-014 |
| F04-T01 | Matriz de autorización | Validada en laboratorio | 2–4 DP | F02-T01 | EV-003, EV-004, EV-013 |
| F04-T02 | Exposición y privacidad | Bloqueada | 2–4 DP | F01-T01 | EV-002, EV-006 |
| F05-T01 | Paridad visual corporativa | Implementada | 3–5 DP | F02-T01 | EV-003, EV-008, EV-009, EV-010 |
| F06-T01 | Elegibilidad y catálogo | Validada en laboratorio | 2–4 DP | F02-T01 | EV-003, EV-004, EV-011 |
| F06-T02 | Medios y presentación | Implementada | 2–4 DP | F06-T01 | EV-003, EV-015, EV-016 |
| F07-T01 | Integridad de compra y bloqueo post-orden | Parcialmente implementada | 3–7 DP | F06-T01, F04-T01 | EV-004, EV-005, EV-012, EV-017; causa 504 cerrada, regresión 14/14 sobre `cf44962` pendiente |
| F07-T02 | Cuenta y posventa | Parcialmente implementada | 2–4 DP | F07-T01 | EV-005 |
| F08-T01 | Pedido e inventario | Parcialmente implementada | 3–6 DP | F06-T01 | EV-003, EV-004 |
| F09-T01 | Pagos sandbox conectados | Bloqueada | 3–6 DP | F07-T01 | EV-005 |
| F09-T02 | Logística y fiscal | No iniciada | 3–6 DP | F08-T01 | EV-003 |
| F10-T01 | Staging aislado | Diseñada | 3–6 DP | F02-T01, F04-T02 | EV-003 |
| F10-T02 | Resiliencia operativa | Diseñada | 2–5 DP | F10-T01 | EV-003 |
| F11-T01 | Aceptación comercial | Bloqueada | 2–4 DP | F07-T02 | EV-004, EV-005, EV-007 |
| F11-T02 | Calidad transversal | Parcialmente implementada | 3–6 DP | F05-T01, F06-T02 | EV-003 |
| F12-T01 | Go/no-go y estabilización | No iniciada | 2–4 DP | F01-T02, F09-T01, F09-T02, F10-T02, F11-T01, F11-T02 | EV-005 |
