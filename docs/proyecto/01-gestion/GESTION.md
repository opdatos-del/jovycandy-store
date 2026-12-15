# Acta de constitución y gobierno

> **Actualización 2026-12-12:** el plan de 12 fases se mapea a las 11 fases reales de JovyProjects en [ACTUALIZACION-JOVYPROJECTS.md](ACTUALIZACION-JOVYPROJECTS.md); no se modificó el gestor.

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** propuesta de formalización
**Alcance:** gestión de reconstrucción corporativa y comercio B2C.
**Referencias:** [auditoría](../11-seguimiento/AUDITORIA.md), [plan](FASES-Y-TAREAS.md), [requerimientos](../02-requerimientos/REQUERIMIENTOS.md).
**Limitaciones:** patrocinio, presupuesto, capacidad, fechas y asignaciones sin ratificación.
**Historial:** 1.0 — acta, EDT, RACI y criterios.

## Acta

**Antecedentes y justificación.** La presencia corporativa y el CMS originales eran referencias separadas. La plataforma reconstruida conserva identidad y contenidos corporativos e incorpora una fuente comercial y administrativa común, reduciendo duplicación y permitiendo operar una tienda al consumidor con trazabilidad.

**Objetivo general.** Validar y formalizar una plataforma digital corporativa con operación B2C verificable antes de autorizar su salida comercial.

**Objetivos específicos.** Mantener paridad editorial y de marca; centralizar productos, precios e inventario en Medusa; controlar acceso y propiedad; demostrar compra y posventa; habilitar operación recuperable y auditable.

**Alcance.** Sitio corporativo, CMS Admin, catálogo, carrito, checkout invitado y de cliente, cuenta y pedidos, inventarios, operación y la eventual integración autorizada de pagos, logística y facturación. Monorepo Next.js + Medusa + PostgreSQL, CI y entornos separados.

**Exclusiones.** B2B, portales empresariales, mayoristas, cotización empresarial, precios por contrato, crédito y compradores empresariales; mutación de sistemas históricos y dependencia de sus datos/secretos. Para esta campaña se excluyen implementación, despliegue y activación de proveedores.

## EDT / WBS

- 1 Gestión y diseño: F01–F02.
- 2 Plataforma y experiencia: F03–F06.
- 3 Compra y operación: F07–F09.
- 4 Entrega y gobierno de calidad: F10–F12.

La unidad de control es `Fxx-Tyy`, agrupada por resultado verificable en el plan.

## RACI propuesto

R = ejecuta, A = aprueba, C = consultado, I = informado. Ningún rol externo está asignado formalmente.

| Entregable | Operaciones/Datos | Producto/Negocio | Ingeniería | Seguridad/Infraestructura | QA |
|---|---|---|---|---|---|
| Expediente y gestión de alcance | R | A | C | C | C |
| Plataforma y CMS | C | I | R/A técnico | C | C |
| Catálogo, pago, envío, fiscal | C | A | R | C | C |
| Staging, privacidad y continuidad | C | I | C | R/A técnico | C |
| Aceptación y salida | C | A | C | C | R |

## Registro de decisiones

| Decisión | Estado | Evidencia |
|---|---|---|
| B2C exclusivo | Vigente por mandato | Alcance de esta auditoría; trazabilidad en auditoría y ADR-001. |
| Históricos de solo lectura | Vigente | README y AGENTS del repositorio. |
| Autoridad de inventario, precios y pedidos en Medusa | Implementada técnicamente | [ADR](../03-arquitectura/ARQUITECTURA.md). |
| Entrega A | Aprobación técnica histórica reportada | [108](../../108-CIERRE-SEGURIDAD-COMERCIAL-CI-STRIPE-DEV.md); no acredita producción. |
| Stripe B2, transportista, fiscal, retención, publicación de repositorio | Pendiente de decisión o evidencia | [88](../../88-DECISIONES-COMERCIALES-PENDIENTES.md), [riesgos](../06-seguridad/SEGURIDAD.md). |

## Aceptación y cierre

1. Trazar toda capacidad crítica a criterios, pruebas y evidencia con SHA. Completar campaña comercial 14/14 dos veces en laboratorios independientes, con limpieza verificada.
2. Obtener aprobación de reglas de surtido, stock, promociones, privacidad y devolución. Validar pagos sandbox conectados antes de considerar pagos reales; cerrar decisiones de logística y facturación.
3. Acreditar topología aislada, permisos, TLS, secretos, observabilidad, restauración y reversión.
4. Firmar aceptación de negocio, seguridad/infraestructura y QA; registrar responsables operativos, ventana de cambio y estabilización. No cerrar con código o capturas como única evidencia.
