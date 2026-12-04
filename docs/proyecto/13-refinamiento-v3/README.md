# Refinamiento V3 · expediente vigente

**Versión 3.0 · 4 de diciembre de 2026 · Estado:** documentación revisada; release **NO-GO**  
**Base visual:** `24a35656478993bb759001cf196ddfa5c93f4d83` · **Commit documental:** `ede989a`  
**Árbol de trabajo:** sin commits de esta campaña.  
**Alcance:** JovyCandy 3.0 exclusivamente B2C.  
**Referencias:** [auditoría](AUDITORIA-V3.md), [revisión semántica](REVISION-SEMANTICA.md), [validación](RESULTADOS-VALIDACION.md), [galería](galeria.html), [manifest](manifest-v3.json).  
**Limitaciones:** los mockups V2 son referencias estructurales, no capturas. Staging y producción no están desplegados.  
**Historial:** v3.0 — corrección de semántica, herramientas y galería única.

## Entrada recomendada

Abrir **[galeria.html](galeria.html)**. Es la única colección vigente. Incluye los 17 diagramas V3, cuatro recursos V2 conservados, las 10 láminas UX/UI revisadas y las cuatro fichas de evidencia real. V1 y V2 quedan como historial enlazado, no como selección a descubrir.

| Área | Documento |
|---|---|
| Auditoría de defectos y cambios | [AUDITORIA-V3.md](AUDITORIA-V3.md) |
| Informe consolidado | [INFORME-V3.md](../11-seguimiento/INFORME-V3.md) |
| Objetivo, fuentes y supuestos por diagrama | [REVISION-SEMANTICA.md](REVISION-SEMANTICA.md) |
| Inventario de la selección | [INVENTARIO-VIGENTE.md](INVENTARIO-VIGENTE.md) |
| Convenciones gráficas y criterios de rechazo | [SISTEMA-VISUAL.md](SISTEMA-VISUAL.md) |
| Validación automatizada y perceptiva | [RESULTADOS-VALIDACION.md](RESULTADOS-VALIDACION.md) |
| Evidencia real conservada | [evidencias/README.md](evidencias/README.md) y fichas V2 |
| Láminas y wireframes | [mockups/README.md](mockups/README.md) |
| Herramientas aisladas | [herramientas/README.md](herramientas/README.md) |

## Dictamen

La colección V3 corrige los defectos de los diagramas identificados en la revisión externa y separa arquitectura actual, infraestructura preparada, simulación y evidencia ejecutada. No cambia el dictamen comercial:

- campaña comercial: **11/14** en dos corridas independientes;
- `GET /api/account/orders?limit=1`: **504** después de checkout 200;
- visibilidad pública del repositorio: **sin autorización documentada**;
- cierre formal de Gitleaks: **abierto**;
- Stripe B2, logística y fiscal: **pendientes**;
- staging, restore y rollback: **no validados**;
- cobertura visual de Admin y algunos estados: **parcial**.

No se modificó código funcional, configuración de aplicaciones, bases productivas ni proyectos históricos.
