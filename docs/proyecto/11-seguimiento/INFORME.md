# Informe consolidado de auditoría

**Actualización gráfica:** [informe de refinamiento V2](INFORME-REFINAMIENTO-V2.md), [auditoría visual](../12-revision-visual/AUDITORIA-VISUAL.md) y [evidencia nueva de Admin/Rings/checkout](../12-revision-visual/REVISION-FINAL.md). No cambian el dictamen comercial del corte.

**Versión:** 1.1 · **Fecha:** 2026-12-03 · **Estado:** expediente para revisión; release NO-GO
**Alcance:** JovyCandy 3.0 exclusivamente B2C en `dev` `24a3565`.
**Referencias:** [línea base](AUDITORIA.md), [resultados](../08-pruebas-calidad/RESULTADOS.md), [evidencias](../10-evidencias/INDICE-EVIDENCIAS.md).
**Limitaciones:** sin autoridad de negocio, staging, producción ni proveedores conectados.
**Historial:** 1.0 — informe de corte.

## Resumen ejecutivo

La base corporativa, CMS, Admin y comercio B2C están implementados en distintos grados y cuentan con evidencia de código, CI y laboratorio. CI 5/5 para el SHA auditado. B1.1 permanece parcial: el carrito nuevo pasó la prueba HTTP de proceso limpio en 171 ms, pero en dos clústeres independientes la campaña obtuvo 11 aprobadas, 1 fallida y 2 no ejecutadas. Ambas fallaron por ausencia de «Tu último pedido» después de completar checkout; el BFF registró 504 de la lista de pedidos. El expediente no atribuye el bloqueo a un deadlock sin trazas concurrentes de PostgreSQL/workflow. No hay dos campañas aprobadas de 14/14 ni evidencia de madurez para operar con clientes reales.

## Estado técnico por capacidad

| Capacidad | Estado | Base / siguiente criterio |
|---|---|---|
| Monorepo y Medusa/Admin | Validada en laboratorio | Build, tipos, unitarias y CI. |
| Contenido corporativo y CMS | Implementada | Módulos y suites en código; consolidar paridad E2E actual. |
| Acceso Admin y límites de canal | Validada en laboratorio | Suites RBAC y de comercio; validar política de entorno. |
| Sitio corporativo y presentación visual | Implementada | Código versionado y referencias visuales; cobertura actual en UX/QA. |
| Catálogo, precio, inventario y promociones | Validada en laboratorio | Medusa nativo, fixtures y suites; no es carga comercial productiva. |
| Carrito y checkout manual/total cero | Validada en laboratorio | Prueba HTTP y escenarios LAB; no acredita todo el ciclo. |
| Posventa, cuenta y reorden | Parcialmente implementada | API/UI y matriz comercial; ejecución integral pendiente. |
| Aceptación integral B1.1 | Bloqueada | Diagnóstico causal y dos campañas limpias. |
| Stripe sandbox conectado / B2 | Bloqueada | Revalidación requiere autorización, webhook, 3DS, rechazo y recuperación. |
| Logística y facturación externas | No iniciada | Propuestas de integración; faltan políticas y contratos. |
| Staging, Redis/S3 y worker separado | Diseñada | Perfiles y workflow; infraestructura y recuperación no acreditadas. |
| Salida y estabilización productivas | No iniciada | Go formal y operación preparada. |
| B2B | Fuera del alcance | Trazabilidad histórica conservada. |

No se declara ninguna capacidad validada en staging o producción.

## Paquete de entrega y trazabilidad

- **Gestor:** [doce fases y tareas](../01-gestion/FASES-Y-TAREAS.md), CSV y JSON; [cronograma](../01-gestion/CRONOGRAMA.md) con fechas de inicio aproximadas y esfuerzo en días-persona, sin prometer calendario.
- **Arquitectura:** [AS-IS/TO-BE y ADR](../03-arquitectura/ARQUITECTURA.md); [19 diagramas V2](../12-revision-visual/galeria.html#arquitectura) en SVG y [26 originales](../03-arquitectura/DIAGRAMAS.md) preservados, incluidos C4, secuencias, Gantt y dependencias.
- **Diseño:** [sistema e inventario](../04-diseno-ux-ui/UX-UI.md); [10 láminas V2](../12-revision-visual/galeria.html#storefront) con representación desktop/móvil, wireframes y fuentes editables, además de 30 láminas originales conservadas. Capturas reales y límites en el [índice](../10-evidencias/INDICE-EVIDENCIAS.md).
- **Gobierno y funcional:** [acta, WBS y RACI](../01-gestion/GESTION.md), [requerimientos y trazabilidad](../02-requerimientos/REQUERIMIENTOS.md), [casos de uso](../05-documentacion-funcional/FUNCIONAL.md).
- **Seguridad y operación:** [Gitleaks, visibilidad y riesgos](../06-seguridad/SEGURIDAD.md), [plan de staging](../07-infraestructura-devops/INFRAESTRUCTURA.md), [manuales](../09-manuales/MANUALES.md).
- **Verificación:** [QA y ejecuciones](../08-pruebas-calidad/QA.md), [inventario de corpus](INVENTARIO.md), [manifest](../10-evidencias/manifest.json).

Los archivos de entrega se crean bajo `docs/proyecto/`; los reportes extensos y PNG de exportación se ubican en el directorio temporal de auditoría. La auditoría no cambia el código funcional ni la historia Git. Ver dictamen y limitaciones de ejecución en QA.

### Validación del expediente

Se abrieron 89 recursos originales en Chromium y se revisó la selección V2 completa: 19 diagramas, 10 láminas UX y cuatro fichas de evidencia, con 43 exportaciones individuales y ocho hojas de contacto. El verificador documental completó 47 comprobaciones de hashes, imágenes, enlaces, anclas, límites de texto y desbordamiento; la inspección de legibilidad y propósito se realizó aparte. También se comprobaron consistencia de claves, ausencia de ciclos en el plan y equivalencia de CSV UTF-8 y JSON. La búsqueda local de patrones comunes de credenciales fue complementaria; no acredita ausencia histórica de secretos. `dev` se mantiene en el mismo SHA que `origin/dev`; no se efectuaron operaciones de escritura remota. Los resultados históricos se identifican por fecha o fuente y no se contabilizan como ejecuciones de este laboratorio.

## Riesgos y decisiones

Prioridad: RSK-001 (post-orden), RSK-002 (visibilidad y exposición), RSK-003 (pagos y terceros), RSK-004 (aislamiento y recuperación). Negocio debe ratificar surtido, stock, devolución, envío, facturación, retención y aceptación. Propietario del repositorio debe acreditar la decisión de visibilidad. El responsable del plan es provisional y la capacidad de otras áreas no está comprometida.

## Recomendación

Abrir en una campaña técnica separada el diagnóstico del primer request lento de Medusa con trazas correlacionadas, estado de pool/SQL/workflow y dos validaciones independientes 14/14. Tramitar en paralelo la autorización de visibilidad y el entorno aislado de staging; mantener pago externo, publicación y salida comercial detrás de sus gates.

## Actividades pendientes por restricción o resultado

| Actividad | Motivo |
|---|---|
| Cambiar visibilidad/protecciones de GitHub o cerrar búsqueda histórica de exposición | Requiere autorización administrativa y decisión del propietario; no se aplicaron cambios. |
| Corregir el bloqueo post-orden | La campaña es documental; la causa exacta no queda demostrada con los logs disponibles. |
| Completar aceptación administrativa y Visual Manager con Rings | El fixture visual necesita producto/familia/medios en aislado y una sesión Admin reproducible; se obtuvo formulario de acceso y verificación del resolver, no persistencia de widget. |
| Certificar accesibilidad, rendimiento y regresión visual | Cobertura parcial; el sondeo de rendimiento local no concluyó y faltan línea base, umbrales y recorridos de accesibilidad. |
| Ejecutar staging, restore, rollback o salida a producción | Sin entorno ni autorización vigente acreditados. |
| Validar integraciones de negocio | Stripe B2 permanece diferido; logística y facturación sin contrato aprobado. |
