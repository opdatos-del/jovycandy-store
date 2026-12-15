# Paquete de transferencia de evidencias — 2026-12-12

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Commit:** `cf44962`
**Uso:** carga manual en JovyProjects por fase/actividad. No se modificó el gestor.
**Inventario canónico:** [INVENTARIO.md](INVENTARIO.md) — contiene tamaño y SHA-256 de cada archivo.
**Límites:** los originales con datos sensibles, videos, logs completos y paquetes ZIP se conservan fuera de Git.

## Asignación por actividad

| Fase | Actividad / tarea | Archivos a adjuntar |
|---|---|---|
| 1 | F01-T01 Expediente (incluye la auditoría incremental como actualización de la tarea) | `docs/proyecto/README.md`, `01-gestion/ACTUALIZACION-JOVYPROJECTS.md`, `06-seguridad/MATRIZ-REMEDIACION-APPSEC.md`, `11-seguimiento/AUDITORIA.md`, `08-pruebas-calidad/QA.md`, `08-pruebas-calidad/RESULTADOS.md` |
| 3 | Causa 504 | `08-pruebas-calidad/ANALISIS-CAUSA-RAIZ-504.md`, `13-refinamiento-v3/diagramas/procesos/D40.svg`, `D19.svg` |
| 3 | Docker/WSL/LAN | `07-infraestructura-devops/OPERACION-DOCKER-WSL-LAN.md`, `D39.svg`, `D32.svg`, `D33.svg` |
| 4 | Permisos Admin | `06-seguridad/GESTION-ACCESOS-ADMIN.md`, `D37.svg`, `D09.svg`, `admin-login-1440.png`, `admin-accesos-1440.png`, `admin-welcome-1440.png` |
| 4 | Producto/familia | `05-documentacion-funcional/MODELO-COMERCIAL-PRODUCTO.md`, `D38.svg`, `D29.svg`, `D07.svg` |
| 5 | Storefront | `home-1440.png`, `catalogo-filtros-1440.png`, `producto-1440.png`, `carrito-1440.png`, `../13-refinamiento-v3/mockups/UX11.png`, `../13-refinamiento-v3/mockups/UX13.png` |
| 6 | Pedido invitado | `05-documentacion-funcional/ACCESO-PEDIDOS-INVITADOS.md`, `D34.svg`, `pedido-invitado-1440.png`, `pedido-recuperar-1440.png` |
| 6 | Identidad | `05-documentacion-funcional/CICLO-IDENTIDAD-CLIENTE.md`, `D36.svg`, `../13-refinamiento-v3/mockups/UX12.png` |
| 6 | Correo | `05-documentacion-funcional/CORREOS-TRANSACCIONALES.md`, `D35.svg`, `correo-*.png`, `correos/*.html` |
| 7 | Stripe | `07-infraestructura-devops/VALIDACION-STRIPE-SANDBOX.md`, `D22.svg` |
| 9 | Calidad de datos | `08-pruebas-calidad/CALIDAD-DATOS-CATALOGO.md` |
| 9 | AppSec | `06-seguridad/MATRIZ-REMEDIACION-APPSEC.md`, `../../../seguridad/REMEDIACION-APPSEC-SPRINT-2.md`, `../../../seguridad/REMEDIACION-CRITICA-2026-12-12.md` |
| 9 | CI/QA | `08-pruebas-calidad/QA.md`, `08-pruebas-calidad/RESULTADOS.md`; run `49007711632` |
| 10 | Backup/restore | `07-infraestructura-devops/VALIDACION-BACKUP-RESTORE.md` |
| 11 | Mejora continua | Pendientes Sprint 3; no hay evidencia de implementación |

## Reglas de carga

1. Subir un solo archivo canónico por evidencia; no duplicar PNG en varias carpetas.
2. Adjuntar el SHA-256 del inventario, no recalcularlo en el gestor.
3. Marcar como **histórico** lo que corresponde a `24a3565` o a diciembre 3.
4. No adjuntar tokens, cookies, correos personales, logs completos ni originales sin sanear.
5. El ZIP de transferencia se genera fuera de Git y se verifica antes de entregar.

## Estado

- Capturas nuevas: 15 PNG.
- Plantillas HTML saneadas: 8.
- Diagramas: 28 SVG (7 nuevos).
- Wireflows: 14 (4 nuevos).
- Pruebas: CI `49007711632` PASS; HTTP 125/3 omitidas; módulos 50; unitarias 596; scripts 18.
- No se declara aceptación de negocio, staging ni producción.
