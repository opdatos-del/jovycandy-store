# Refinamiento V3.1 · expediente vigente

**Versión 3.1.1 · 12 de diciembre de 2026 · Estado:** documentación revisada; release **NO-GO**
**Base funcional:** `cf44962b84034e2af37fe9022e683d339c688d39` · **Incremento:** 2026-12-12
**Árbol de trabajo:** cambios de esta campaña sin commit.
**Alcance:** JovyCandy 3.0 exclusivamente B2C.
**Referencias:** [auditoría](AUDITORIA-V3.md), [revisión semántica](REVISION-SEMANTICA.md), [validación](RESULTADOS-VALIDACION.md), [galería](galeria.html), [manifest](manifest-v3.json).
**Limitaciones:** staging y producción no están desplegados; la cobertura Admin y Visual Manager sigue siendo parcial.
**Historial:** v3.1 — revisión externa y verificador estricto; v3.1.1 — incremento 2026-12-12 con D34–D40 y UX11–UX14.

## Entrada recomendada

Abrir **[galeria.html](galeria.html)**. Es la única colección vigente: **28 diagramas generados desde fuente V3**, **14 wireflows UX** y **11 capturas reales** enlazadas. V1 y V2 quedan como historial.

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

## Incremento 2026-12-12

- **D34** pedido invitado, **D35** correo transaccional y **D40** causa raíz 504.
- **D36** identidad del cliente y **D37** permisos efectivos.
- **D38** producto/familia y **D39** demo LAN.
- **UX11** pedido invitado, **UX12** identidad, **UX13** accesos Admin y **UX14** alta con familia.
- La colección mantiene 11 capturas reales V2/V3 y añade capturas nuevas en [10-evidencias](../10-evidencias/actual-2026-12-12/INVENTARIO.md).

## Dictamen

La colección corrige los defectos de la revisión externa y separa arquitectura actual, infraestructura preparada, simulación y evidencia ejecutada. No cambia el dictamen comercial:

- campaña comercial histórica: **11/14**; causa local del runner cerrada; regresión actual pendiente.
- 504 post-orden histórico: causa en el runner, no deadlock de PostgreSQL; regresión actual pendiente.
- visibilidad pública del repositorio: **sin autorización documentada**;
- cierre formal de Gitleaks: **abierto**;
- Stripe B2, logística y fiscal: **pendientes**;
- staging, restore y rollback: **no validados**;
- cobertura visual de Admin y algunos estados: **parcial**.

No se modificó código funcional, configuración de aplicaciones, bases productivas ni proyectos históricos. No se asignan calificaciones arbitrarias: la aceptación se basa en el verificador y en la lectura individual.
