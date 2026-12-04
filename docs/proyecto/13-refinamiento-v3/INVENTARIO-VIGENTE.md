# Inventario vigente V3.1

**Versión 3.1 · 4 de diciembre de 2026 · Estado:** colección recomendada
**Alcance:** recursos de [galeria.html](galeria.html) y su fuente editable.
**Referencias:** [manifest-v3.json](manifest-v3.json), [auditoría](AUDITORIA-V3.md), [validación](RESULTADOS-VALIDACION.md).
**Limitaciones:** las capturas reales viven enlazadas desde su ubicación original; no se duplican.
**Historial:** v3.1 — 21 diagramas generados desde fuente V3 y 10 wireflows con pantallas independientes.

## Diagramas

| Grupo | IDs | Estado |
|---|---|---|
| Arquitectura | D02, D03, D05, D27 | Reconstruidos V3 |
| Procesos | D14, D16, D16A, D17, D19, D22 | Reconstruidos V3 |
| Datos | D07, D28, D29 | Reconstruidos V3 |
| Seguridad | D09, D12 | Reconstruidos V3 |
| Infraestructura | D10, D11, D32, D33 | Reconstruidos / nuevos V3 |
| Planificación | D25, D26 | Reconstruidos V3 |

No quedan diagramas vigentes enlazados sólo desde V2. Los originales siguen en `12-revision-visual/` como historial, sin formar parte de la selección recomendada.

## Láminas UX y evidencia

- **UX01–UX10:** wireflows V3 con pantallas independientes, anotaciones numeradas y navegación. Las capturas reales se usan en UX04, UX07 y UX09 cuando existen; el resto son wireframes de estructura.
- **EV-014:** dashboard autenticado.
- **EV-015:** configuración, medio cargado, swap persistido y borradores zoom/none.
- **EV-016:** reposo, hover y móvil de Rings.
- **EV-017:** checkout invitado con pedido LAB.
- **D30/D31:** historial; D19 y D32/D33 los sustituyen.
- **D23/D24:** bloqueados por depender de logística/fiscal no aprobados.

## Fuentes editables

`fuentes/arquitectura.cjs`, `fuentes/storefront.cjs`, `fuentes/procesos.cjs`, `fuentes/procesos-compras.cjs`, `fuentes/datos.cjs`, `fuentes/seguridad-v3.cjs`, `fuentes/infraestructura.cjs`, `fuentes/infraestructura-local.cjs`, `fuentes/planificacion.cjs`, `fuentes/referencia.cjs`, `fuentes/lib.cjs`, `fuentes/modelos.cjs`, `fuentes/catalogo.cjs`, `fuentes/renderizar.cjs`, `fuentes/ux.cjs`, `fuentes/galeria.cjs`, `fuentes/verificar.cjs`.

## Exclusiones y bloqueos

No se incluyen D23/D24 como arquitectura ejecutada. No se declaran aprobadas las pantallas Admin sin captura actual ni los estados del Visual Manager no reproducidos. El paquete de transferencia incluye sólo la selección y las exportaciones; videos, trazas y logs quedan fuera de Git.
