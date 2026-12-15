# Inventario vigente V3.1

**Versión 3.1.1 · 12 de diciembre de 2026 · Estado:** colección recomendada
**Alcance:** recursos de [galeria.html](galeria.html) y su fuente editable.
**Referencias:** [manifest-v3.json](manifest-v3.json), [auditoría](AUDITORIA-V3.md), [validación](RESULTADOS-VALIDACION.md).
**Limitaciones:** las capturas reales viven enlazadas desde su ubicación original; no se duplican.
**Historial:** v3.1 — 28 diagramas generados desde fuente V3 y 14 wireflows con pantallas independientes.

## Diagramas

| Grupo | IDs | Estado |
|---|---|---|
| Arquitectura | D02, D03, D05, D27 | Reconstruidos V3 |
| Procesos | D14, D16, D16A, D17, D19, D22, D34, D35, D40 | Reconstruidos V3 / incremento 2026-12-12 |
| Datos | D07, D28, D29, D38 | Reconstruidos V3 / incremento 2026-12-12 |
| Seguridad | D09, D12, D36, D37 | Reconstruidos V3 / incremento 2026-12-12 |
| Infraestructura | D10, D11, D32, D33, D39 | Reconstruidos / nuevos V3 / incremento 2026-12-12 |
| Planificación | D25, D26 | Reconstruidos V3 |

No quedan diagramas vigentes enlazados sólo desde V2. Los originales siguen en `12-revision-visual/` como historial, sin formar parte de la selección recomendada.

## Láminas UX y evidencia

- **UX01–UX14:** wireflows V3 con pantallas independientes, anotaciones numeradas y navegación. UX04, UX07, UX09, UX11 y UX13 usan capturas reales; UX12 y UX14 son wireframes AS-IS.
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
