# Inventario vigente V3

**Versión 3.0 · 4 de diciembre de 2026 · Estado:** colección recomendada  
**Alcance:** recursos de [galeria.html](galeria.html) y su fuente editable.  
**Referencias:** [manifest-v3.json](manifest-v3.json), [auditoría](AUDITORIA-V3.md).  
**Limitaciones:** las capturas reales y las láminas V2 viven enlazadas desde su ubicación original; no se duplican.  
**Historial:** v3.0 — consolidación de 21 diagramas, 10 UX y 4 fichas EV.

## Diagramas

| Grupo | IDs | Estado |
|---|---|---|
| Arquitectura | D02, D03, D05 | V3 reconstruidos |
| Procesos | D16, D16A, D17, D19, D22 | V3 reconstruidos |
| Datos | D07, D29 | V3 reconstruidos |
| Seguridad | D09, D12 | V3 reconstruidos |
| Infraestructura | D10, D11, D32, D33 | V3 reconstruidos / nuevos |
| Planificación | D26 | V3 reconstruido |
| Conservados | D14, D27, D28, D25 | V2 / referencia; enlazados sin duplicar |
| Archivados | D30, D31 | Fuera de la selección vigente |
| Bloqueados | D23, D24 | Propuesta histórica sin proveedor/contrato |

## Láminas y evidencia

- **UX01–UX10:** representaciones estructurales conservadas desde V2. Clasificación corregida: wireframe/referencia, no alta fidelidad.
- **EV-014:** dashboard autenticado.
- **EV-015:** configuración, medio cargado, swap persistido y borradores zoom/none.
- **EV-016:** reposo, hover y móvil de Rings.
- **EV-017:** checkout invitado con pedido LAB.
- **D30/D31:** historial; D19 y D32/D33 los sustituyen.

## Fuentes editables

`fuentes/arquitectura.cjs`, `fuentes/storefront.cjs`, `fuentes/procesos.cjs`, `fuentes/procesos-compras.cjs`, `fuentes/datos.cjs`, `fuentes/seguridad.cjs`, `fuentes/seguridad-v3.cjs`, `fuentes/infraestructura.cjs`, `fuentes/infraestructura-local.cjs`, `fuentes/planificacion.cjs`, `fuentes/lib.cjs`, `fuentes/catalogo.cjs`, `fuentes/renderizar.cjs`, `fuentes/galeria.cjs`, `fuentes/verificar.cjs`.

## Exclusiones y bloqueos

No se incluyen D23/D24 como arquitectura ejecutada. No se declaran aprobadas las pantallas Admin sin captura actual ni los estados del Visual Manager no reproducidos. El paquete de transferencia incluirá sólo la selección y las exportaciones; videos, trazas y logs quedan fuera de Git.
