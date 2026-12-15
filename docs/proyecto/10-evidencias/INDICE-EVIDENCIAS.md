# Índice de evidencias

**Refinamiento V2, 2026-12-03:** [EV-014 · Dashboard autenticado](../12-revision-visual/fichas/EV-014.html) · [EV-015 · Visual Manager y persistencia](../12-revision-visual/fichas/EV-015.html) · [EV-016 · Rings reposo/hover/móvil](../12-revision-visual/fichas/EV-016.html) · [EV-017 · Checkout invitado LAB](../12-revision-visual/fichas/EV-017.html). Los PNG originales permanecen separados de sus anotaciones.

**Refinamiento V3, 2026-12-04:** [validación geométrica y perceptiva](../13-refinamiento-v3/RESULTADOS-VALIDACION.md) · [galería vigente](../13-refinamiento-v3/galeria.html) · [manifest V3](../13-refinamiento-v3/manifest-v3.json). No añade una captura funcional nueva; corrige semántica y presentación.

**Evidencias 2026-12-12:** [EV-018 storefront](actual-2026-12-12/home-1440.png) · [EV-019 pedido invitado](actual-2026-12-12/pedido-invitado-1440.png) · [EV-020 Admin](actual-2026-12-12/admin-accesos-1440.png) · [EV-021 correos](actual-2026-12-12/correo-verificacion.png) · [inventario con SHA-256](actual-2026-12-12/INVENTARIO.md).

**Versión:** 1.2 · **Fecha:** 2026-12-12 · **Estado:** registro de auditoría
**Alcance:** corte de repositorio, CI, QA, arquitectura y visuales.
**Referencias:** [manifest](manifest.json), [resultados QA](../08-pruebas-calidad/RESULTADOS.md).
**Limitaciones:** rutas temporales no son archivo institucional; validar y transferir a un almacenamiento autorizado antes de eliminar recursos de auditoría.
**Historial:** 1.0 — identificación y procedimiento de reproducción.

| Evidencia | Título | Tipo | Localización |
|---|---|---|---|
| EV-001 | Línea base de Git y GitHub | Metadatos | [Auditoría](../11-seguimiento/AUDITORIA.md) |
| EV-002 | Detección histórica de Gitleaks | CI histórico, redactado | [Seguridad](../06-seguridad/SEGURIDAD.md) |
| EV-003 | Inventario técnico y documental | Código | [Inventario](../11-seguimiento/INVENTARIO.md) |
| EV-004 | CI vigente del SHA | CI | [Run 47151044572](https://github.com/opdatos-del/jovycandy-store/actions/runs/47151044572) |
| EV-005 | Límite de aceptación de la campaña | E2E | [Resultados](../08-pruebas-calidad/RESULTADOS.md) y [cierre anterior](../../109-CIERRE-RELEASE-ECOMMERCE-CORE-DEV.md) |
| EV-006 | Auditoría de dependencias | Resultado agregado | [Seguridad](../06-seguridad/SEGURIDAD.md) |
| EV-007 | Verificación local por workspace | QA local | [Resultados](../08-pruebas-calidad/RESULTADOS.md) |
| EV-008 | Láminas y diagramas | Representación visual | [Diagramas](../03-arquitectura/DIAGRAMAS.md), [mockups y wireframes](../04-diseno-ux-ui/mockups.html) |
| EV-009 | Capturas de laboratorio | Evidencia visual | [Registro de capturas](CAPTURAS.md) |
| EV-010 | Portada móvil | Captura real revisada | [Muestra](muestras/inicio-390.png) |
| EV-011 | Ficha móvil con recurso externo bloqueado | Captura real revisada | [Muestra](muestras/producto.png) |
| EV-012 | Carga inicial del checkout | Captura real revisada | [Muestra](muestras/checkout-lab.png) |
| EV-013 | Acceso a Medusa Admin | Captura real revisada | [Muestra](muestras/admin-acceso-1280.png) |
| EV-014 | Dashboard Jovy autenticado | Captura real | [Ficha V2](../12-revision-visual/fichas/EV-014.html) |
| EV-015 | Configuración y persistencia del Visual Manager | Captura real | [Ficha V2](../12-revision-visual/fichas/EV-015.html) |
| EV-016 | Jovy Rings: reposo, hover y móvil | Captura real comparativa | [Ficha V2](../12-revision-visual/fichas/EV-016.html) |
| EV-017 | Checkout invitado con pedido LAB | Captura real secuencial | [Ficha V2](../12-revision-visual/fichas/EV-017.html) |
| EV-018 | Storefront actual: home, catálogo, ficha y carrito | Captura real | [Inventario 2026-12-12](actual-2026-12-12/INVENTARIO.md) |
| EV-019 | Pedido invitado y recuperación | Captura real | [Inventario 2026-12-12](actual-2026-12-12/INVENTARIO.md) |
| EV-020 | Admin: login, accesos, welcome y productos | Captura real | [Inventario 2026-12-12](actual-2026-12-12/INVENTARIO.md) |
| EV-021 | Plantillas transaccionales renderizadas | Plantilla real saneada | [Inventario 2026-12-12](actual-2026-12-12/INVENTARIO.md) |

Cada fila del manifest declara ambiente, SHA, alcance y reproducción. Una evidencia puede contribuir a una tarea sin cumplir todos sus criterios; el plan no propone ninguna tarea como «Terminada» en este corte. No se distribuyen trazas con cuerpos de petición ni logs completos.
