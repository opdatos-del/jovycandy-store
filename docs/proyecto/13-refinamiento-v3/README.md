# Refinamiento V3.1 · expediente vigente

**Versión 3.1 · 4 de diciembre de 2026 · Estado:** documentación revisada; release **NO-GO**
**Base visual:** `24a35656478993bb759001cf196ddfa5c93f4d83` · **Commit documental:** `e9573e58965377ae5d262fdba3c693c245a21145`
**Árbol de trabajo:** cambios de esta campaña sin commit.
**Alcance:** JovyCandy 3.0 exclusivamente B2C.
**Referencias:** [auditoría](AUDITORIA-V3.md), [revisión semántica](REVISION-SEMANTICA.md), [validación](RESULTADOS-VALIDACION.md), [galería](galeria.html), [manifest](manifest-v3.json).
**Limitaciones:** staging y producción no están desplegados; la cobertura Admin y Visual Manager sigue siendo parcial.
**Historial:** v3.1 — revisión externa, verificador estricto, reconstrucción de D14/D25/D27/D28 y wireflows UX separados.

## Entrada recomendada

Abrir **[galeria.html](galeria.html)**. Es la única colección vigente: **21 diagramas generados desde fuente V3**, **10 wireflows UX** y **11 capturas reales** enlazadas. V1 y V2 quedan como historial.

| Área | Documento |
|---|---|
| Auditoría de defectos y cambios | [AUDITORIA-V3.md](AUDITORIA-V3.md) |
| Informe consolidado | [INFORME-V3.md](../11-seguimiento/INFORME-V3.md) |
| Objetivo, fuentes y supuestos por diagrama | [REVISION-SEMANTICA.md](REVISION-SEMANTICA.md) |
| Inventario de la selección | [INVENTARIO-VIGENTE.md](INVENTARIO-VIGENTE.md) |
| Convenciones gráficas y criterios de rechazo | [SISTEMA-VISUAL.md](SISTEMA-VISUAL.md) |
| Validación automatizada y perceptiva | [RESULTADOS-VALIDACION.md](RESULTADOS-VALIDACION.md) |
| Comparativa antes/después | [reportes/comparativa-antes-despues.md](reportes/comparativa-antes-despues.md) |
| Evidencia real conservada | [evidencias/README.md](evidencias/README.md) |
| Láminas y wireflows | [mockups/README.md](mockups/README.md) |
| Herramientas aisladas | [herramientas/README.md](herramientas/README.md) |

## Dictamen

La colección corrige los defectos de la revisión externa y separa arquitectura actual, infraestructura preparada, simulación y evidencia ejecutada. No cambia el dictamen comercial:

- campaña comercial: **11/14** en dos corridas independientes;
- `GET /api/account/orders?limit=1`: **504** después de checkout 200;
- visibilidad pública del repositorio: **sin autorización documentada**;
- cierre formal de Gitleaks: **abierto**;
- Stripe B2, logística y fiscal: **pendientes**;
- staging, restore y rollback: **no validados**;
- cobertura visual de Admin y algunos estados: **parcial**.

No se modificó código funcional, configuración de aplicaciones, bases productivas ni proyectos históricos. No se asignan calificaciones arbitrarias: la aceptación se basa en el verificador y en la lectura individual.
