# Actualización de JovyProjects — Sprint 2 y expediente 2026-12-12

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** propuesta de actualización; no se modificó el gestor
**Proyecto:** JovyCandy 3.0, alcance B2C.
**Responsable general registrado:** Alberto Aguayo.
**Responsable técnico propuesto:** Analista De Operaciones y Datos Jr.
**Línea base:** `570cda1` → `cf44962` (57 commits).
**Limitaciones:** no se dispone del listado actual de actividades registradas en JovyProjects; la correspondencia queda pendiente de confirmar. No se inventan fechas límite.

## Fases reales (11)

1. Análisis y planificación.
2. Auditoría y adecuación del sistema existente.
3. Infraestructura y arquitectura tecnológica.
4. Implementación del motor comercial.
5. Diseño y desarrollo del storefront.
6. Implementación de funcionalidades comerciales.
7. Integración de pagos, logística y facturación.
8. Integración con sistemas empresariales.
9. Pruebas y aseguramiento de calidad.
10. Despliegue y puesta en producción.
11. Estabilización y mejora continua.

## Equivalencia con el plan anterior de 12 fases

| Fase anterior | Fase real | Tratamiento |
|---|---|---|
| F01 Análisis, auditoría y planificación | 1 y 2 | Se separa planificación de auditoría/adecuación. |
| F02 Arquitectura y cimientos | 3 | Se conserva como arquitectura/infraestructura. |
| F03 CMS y plataforma administrativa | 4 | Motor comercial y Admin. |
| F04 Seguridad, auth y autorización | 4 y 3 | Control transversal; se asocia a motor y arquitectura. |
| F05 Sitio corporativo y diseño | 5 | Storefront. |
| F06 Catálogo comercial | 4 | Motor comercial. |
| F07 Compra B2C | 6 | Funcionalidades comerciales. |
| F08 Operación comercial e inventarios | 6 | Funcionalidades comerciales. |
| F09 Servicios externos | 7 | Pagos, logística y facturación. |
| F10 Infraestructura y staging | 3 y 10 | Arquitectura y despliegue. |
| F11 Pruebas integrales | 9 | QA. |
| F12 Producción y estabilización | 10 y 11 | Despliegue y mejora continua. |

Los identificadores `F01-T01`…`F12-T01` se conservan para trazabilidad; la fase real se añade como campo nuevo.

## Tareas existentes (19)

| ID | Tarea | Fase real | Estado técnico | Evidencia principal |
|---|---|---|---:|---|
| F01-T01 | Expediente consolidado | 1 | Implementada | Este expediente, V3.1, matriz AppSec. |
| F01-T02 | Ratificación de gestión | 1 | Diseñada | Acta/RACI pendiente. |
| F02-T01 | Base reproducible | 3 | Validada en laboratorio | CI, Docker, typechecks. |
| F03-T01 | Paridad editorial | 4 | Implementada | Ficha editorial, D29/D38. |
| F04-T01 | Matriz de autorización | 3/4 | Validada en laboratorio | `GESTION-ACCESOS-ADMIN.md`, D37. |
| F04-T02 | Exposición y privacidad | 3 | Bloqueada | P2-09, Gitleaks histórico. |
| F05-T01 | Paridad visual corporativa | 5 | Implementada | Capturas home/catálogo/producto. |
| F06-T01 | Elegibilidad y catálogo | 4 | Validada en laboratorio | Modelo comercial, calidad de datos. |
| F06-T02 | Medios y presentación | 4 | Implementada | Visual Manager, EV-015/016. |
| F07-T01 | Integridad de compra y bloqueo post-orden | 6 | Parcial | D17/D19/D40; regresión pendiente. |
| F07-T02 | Cuenta y posventa | 6 | Parcial | Identidad, pedidos invitados, correo. |
| F08-T01 | Pedido e inventario | 6 | Parcial | Pruebas HTTP; operación pendiente. |
| F09-T01 | Pagos sandbox conectados | 7 | Bloqueada | Stripe histórico; 3DS actual pendiente. |
| F09-T02 | Logística y fiscal | 7 | No iniciada | Decisión de negocio. |
| F10-T01 | Staging aislado | 3/10 | Diseñada | `deploy/staging`; no desplegado. |
| F10-T02 | Resiliencia operativa | 10/11 | Diseñada | Backup/restore local; staging pendiente. |
| F11-T01 | Aceptación comercial | 9 | Bloqueada | Campañas históricas; regresión actual. |
| F11-T02 | Calidad transversal | 9 | Parcial | QA, responsive, capturas. |
| F12-T01 | Go/no-go y estabilización | 10/11 | No iniciada | Gates abiertos. |

## Actividades nuevas propuestas

Conciliación: **19 tareas existentes + 13 actividades nuevas = 32 actividades propuestas** al gestor. Tres propuestas iniciales no se cuentan como actividades nuevas porque son actualizaciones de tareas ya registradas: la auditoría incremental corresponde a F01-T01 (expediente consolidado), la evidencia visual del storefront a F05-T01 (paridad visual) y QA/CI a F11-T02 (calidad transversal). Los identificadores históricos se conservan con la tabla de equivalencias de fases.

| Fase | Actividad | Checklist | Evidencia | Criterio de aceptación |
|---|---|---|---|---|
| 3 | Cerrar causa raíz 504 del runner | Reproducir, instrumentar, corregir logs, 3×14/14, limpieza | `ANALISIS-CAUSA-RAIZ-504.md`, D40 | Causa local documentada; regresión actual separada. |
| 3 | Operación Docker/WSL/LAN | Perfiles, puertos, gateway, health, contención, staging | `OPERACION-DOCKER-WSL-LAN.md`, D39 | Demo operativa; staging no declarado. |
| 4 | Permisos efectivos y Admin | Snapshot, roles, políticas, navegación, welcome, auditoría | `GESTION-ACCESOS-ADMIN.md`, D37, capturas | Backend deniega; sidebar no es frontera; MFA pendiente. |
| 4 | Producto, familia y publicación | Alta obligatoria, link, compensación, ficha, gate | `MODELO-COMERCIAL-PRODUCTO.md`, D38 | Una familia por workflow; publicación documentada. |
| 6 | Pedido invitado y posventa | Token, 404, recuperación, PII, idioma, importes | `ACCESO-PEDIDOS-INVITADOS.md`, D34 | Contrato público sin PII. |
| 6 | Identidad del cliente | Registro, verificación, cookies, reset, backfill | `CICLO-IDENTIDAD-CLIENTE.md`, D36 | Flujo y límites documentados. |
| 6 | Correo transaccional | Transporte, plantillas, dedup, fallos, Mailpit | `CORREOS-TRANSACCIONALES.md`, D35, 5 capturas | Selección de transporte y límites comprobados. |
| 7 | Stripe sandbox histórico | Autorización, captura, rechazo, webhook, reembolso | `VALIDACION-STRIPE-SANDBOX.md`, D22 | Histórico separado de la línea base actual. |
| 8 | Integración con sistemas empresariales | Contratos, datos, facturación, logística | Pendiente de negocio | No iniciado. |
| 9 | Calidad de datos del catálogo | Conteos, duplicados, pesos, familias, logos | `CALIDAD-DATOS-CATALOGO.md` | 60/120/39/6; 8 pesos pendientes. |
| 9 | Matriz AppSec | P0–P3, evidencia, residual, dependencias | `MATRIZ-REMEDIACION-APPSEC.md` | Cierre/mitigación/abierto explícitos. |
| 10 | Backup/restore | pg_dump, medios, hashes, destino aislado | `VALIDACION-BACKUP-RESTORE.md` | Laboratorio local; staging pendiente. |
| 11 | Mejora continua | MFA, rate limit distribuido, dependencias, ASVS | Pendientes Sprint 3 | No implementado. |

## Evidencias por actividad

Cada actividad debe adjuntar:

- documento Markdown canónico;
- SVG del diagrama cuando exista;
- captura PNG saneada;
- reporte técnico o JSON de CI;
- commit relacionado (`b411e20`, `cf44962`, etc.);
- criterio de aceptación y limitaciones.

La tabla de inventario y hashes está en `docs/proyecto/10-evidencias/actual-2026-12-12/INVENTARIO.md`.

## Correspondencia y avance

No se calcula porcentaje de avance: solo se conoce el estado de tareas, no el esfuerzo real. La correspondencia con actividades ya registradas en JovyProjects queda **pendiente de confirmar** por el propietario. No se crean fechas límite ni se modifica el gestor desde este repositorio.

## Actividades que pueden actualizarse ya

- F01-T01 con el expediente incremental.
- F03-T01 con D38 y la ficha editorial.
- F04-T01 con D37 y la captura de accesos.
- F05-T01 con las capturas nuevas.
- F06-T01/F06-T02 con modelo y calidad de datos.
- F07-T01/F07-T02 con 504, pedido invitado, identidad y correo.
- F09-T01 con la matriz Stripe histórica.
- F10-T01/F10-T02 con Docker/LAN y backup.
- F11-T01/F11-T02 con QA/CI.
