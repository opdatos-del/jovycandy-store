# Cronograma y dependencias

Ver [D26 V2](../12-revision-visual/svg/D26.svg) para dependencias y gates de F12, y [D25](../03-arquitectura/svg/diagramas-renderizados-25.svg) para el Gantt relativo histórico.

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** estimación preliminar, sin compromiso de calendario
**Alcance:** hitos evidenciados y trabajo futuro para B2C.
**Referencias:** [plan](FASES-Y-TAREAS.md), [fuentes y SVG](../03-arquitectura/DIAGRAMAS.md).
**Limitaciones:** dedicación y tiempos de aprobación desconocidos. Fechas futuras sin asignar; esfuerzos no incluyen espera externa.
**Historial:** 1.0 — secuencia de gates y Gantt relativo.

Las fechas de inicio aproximadas de F02–F09 proceden del primer hito representativo por dominio y no constituyen una fecha de arranque formal. Campos vacíos en CSV/JSON significan por definir. Los plazos propuestos son días-persona (DP), en rangos. No sumar los DP para obtener una fecha final.

**Escenario para el Gantt:** ventana relativa de cinco bloques, con al menos un frente técnico y un frente de auditoría/aceptación capaces de trabajar en paralelo. Cada bloque representa una secuencia, no una semana comprometida. T0 se fija solo tras confirmar capacidad, autorizaciones y fechas de terceros.

| Bloque | Entregas | Condición de entrada |
|---|---|---|
| A | Expediente, arquitectura, seguridad y diagnóstico post-orden | Corte reproducible y propietarios propuestos |
| B | CMS, catálogo, UX, recuperación de campaña y reglas operativas | Evidencia de las áreas base |
| C | QA integral, sandbox y staging aislado | Corrección demostrada; permisos de entorno y negocio |
| D | Aceptación productiva y recuperación | Evidencia técnica y operativa completa |
| E | Ventana y estabilización | Go formal |

**Ruta crítica preliminar:** no calculable como ruta crítica de calendario. Las cadenas candidatas son F07-T01 → F07-T02 → F11-T01 → F12-T01 y F10-T01 → F10-T02 → F12-T01. Los gates de proveedores (F09) y de autorización pueden dominar ambas. Recalcular con capacidad y esperas confirmadas.
