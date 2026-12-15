# Informe consolidado del incremento 2026-12-12

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** documentación actualizada; release NO-GO
**Línea base:** `570cda1` → `cf44962` (57 commits). **HEAD/origin/dev:** `cf44962`.
**Alcance:** JovyCandy 3.0 exclusivamente B2C.
**Árbol:** cambios documentales sin commit; `docs/.obsidian/workspace.json` preservado.

## 1. Línea base auditada

`git status` solo muestra el cambio ajeno de Obsidian. No se modificó código funcional, bases de demo ni pedidos #39/#40. Los commits funcionales del Sprint 2 llegan hasta `b411e20`; los posteriores son pruebas, CI y documentación.

## 2. Avances desde el 4 de diciembre

- Familia obligatoria en alta de producto y edición por Module Link.
- Pedido invitado con proyección pública, recuperación genérica y 404 real.
- Correo transaccional con SMTP/Resend, plantillas y deduplicación previa.
- Identidad de cliente con verificación, cookie pendiente y backfill.
- Autorización Admin por roles, políticas, snapshot y navegación filtrada.
- AppSec Sprint 1 y 2: P0/P1 cerrados, P2/P3 mitigados o cerrados.
- CI recuperado: 5 jobs verdes en `cf44962`.

## 3. Cambios funcionales

| Capacidad | Cambio | Evidencia |
|---|---|---|
| Producto/familia | Alta exige `additional_data.family_id`; link y compensación | `MODELO-COMERCIAL-PRODUCTO.md`, D38 |
| Pedido invitado | Token 90 días, recuperación 202, sin PII | `ACCESO-PEDIDOS-INVITADOS.md`, D34 |
| Correo | SMTP > Resend; marca antes de enviar | `CORREOS-TRANSACCIONALES.md`, D35 |
| Identidad | Verificación, reset, backfill | `CICLO-IDENTIDAD-CLIENTE.md`, D36 |
| Admin | Permisos efectivos, welcome, sidebar UX | `GESTION-ACCESOS-ADMIN.md`, D37 |
| Catálogo | Filtros URL persistentes, familia/peso/búsqueda | `MODELO-COMERCIAL-PRODUCTO.md` |
| 504 | Causa local del runner cerrada | `ANALISIS-CAUSA-RAIZ-504.md`, D40 |
| Infra | Demo LAN solo gateway | `OPERACION-DOCKER-WSL-LAN.md`, D39 |
| Backup | Laboratorio local validado | `VALIDACION-BACKUP-RESTORE.md` |
| Stripe | Histórico 7/7; actual pendiente | `VALIDACION-STRIPE-SANDBOX.md` |

## 4. Hallazgos cerrados

P0-01, P0-02, P1-03, P1-04, P2-05, P2-06, P2-07, P2-10, P3-13, P3-14, P3-15, P3-16 y P3-17 están **CERRADOS** con evidencia. P2-08 está **MITIGADO** (5 moderadas). Detalle: [MATRIZ-REMEDIACION-APPSEC.md](../06-seguridad/MATRIZ-REMEDIACION-APPSEC.md).

## 5. Hallazgos abiertos

- P2-09: visibilidad/protecciones GitHub, propietario.
- P2-11: backups cifrados y off-site.
- P3-12: TLS, CSP, HSTS, XFO y cookies `Secure`.
- MFA administrativa.
- Rate limiting distribuido.
- Stripe sandbox sobre la línea base actual.
- ASVS formal.

## 6. Documentos nuevos

- `08-pruebas-calidad/ANALISIS-CAUSA-RAIZ-504.md`
- `05-documentacion-funcional/ACCESO-PEDIDOS-INVITADOS.md`
- `05-documentacion-funcional/CORREOS-TRANSACCIONALES.md`
- `05-documentacion-funcional/CICLO-IDENTIDAD-CLIENTE.md`
- `06-seguridad/GESTION-ACCESOS-ADMIN.md`
- `05-documentacion-funcional/MODELO-COMERCIAL-PRODUCTO.md`
- `08-pruebas-calidad/CALIDAD-DATOS-CATALOGO.md`
- `07-infraestructura-devops/VALIDACION-STRIPE-SANDBOX.md`
- `07-infraestructura-devops/OPERACION-DOCKER-WSL-LAN.md`
- `07-infraestructura-devops/VALIDACION-BACKUP-RESTORE.md`
- `06-seguridad/MATRIZ-REMEDIACION-APPSEC.md`
- `01-gestion/ACTUALIZACION-JOVYPROJECTS.md`

## 7. Documentos actualizados

`README.md`, `01-gestion/GESTION.md`, `03-arquitectura/ARQUITECTURA.md`, `03-arquitectura/DIAGRAMAS.md`, `04-diseno-ux-ui/UX-UI.md`, `05-documentacion-funcional/FUNCIONAL.md`, `06-seguridad/SEGURIDAD.md`, `07-infraestructura-devops/INFRAESTRUCTURA.md`, `08-pruebas-calidad/QA.md`, `08-pruebas-calidad/RESULTADOS.md`, `09-manuales/MANUALES.md`, `10-evidencias/CAPTURAS.md`, `10-evidencias/INDICE-EVIDENCIAS.md`, `10-evidencias/manifest.json`, `11-seguimiento/INFORME-V3.md`, y la colección `13-refinamiento-v3`.

## 8. Diagramas nuevos y corregidos

- Nuevos: D34 pedido invitado, D35 correo, D36 identidad, D37 permisos, D38 producto/familia, D39 demo LAN, D40 causa 504.
- Corregidos: D19 (incidente histórico con causa local), D11/D26 (referencias al 504) y D29 (cardinalidad `variants` alineada a 1..N, consistente con D07 y con 60 productos/120 variantes).
- Wireflows nuevos: UX11 pedido invitado, UX12 identidad, UX13 accesos Admin, UX14 alta con familia.
- Verificador: **32 recursos, 0 fallos** (tras regenerar manifest y galería por la corrección de D29).

## 9. Capturas recuperadas

Se conservan EV-014 a EV-017 y las capturas V2/V3. No se recrearon. La colección V3.1.1 mantiene 11 capturas históricas enlazadas.

## 10. Capturas nuevas obtenidas con Browse

15 PNG: home, catálogo filtrado, ficha, carrito, pedido #40, recuperación, login Admin, accesos, welcome, productos y cinco correos. Inventario y SHA-256 en `10-evidencias/actual-2026-12-12/INVENTARIO.md`. No se capturaron datos personales ni tokens válidos.

## 11. Pruebas ejecutadas

CI `49007711632`, commit `cf44962`: 5/5 jobs. Unitarias 596; scripts 18; módulos 50; HTTP 125 aprobadas/3 omitidas; builds correctos; audit high exit 0. Typechecks correctos.

### 11.1 Consolidación responsive

- **Ejecutadas (automatizadas E2E):** ninguna. La suite `test:e2e:responsive` (storefront 320–1440; Admin autenticado 375/768/1440) no se ejecutó en este corte y el workflow opcional no se activó (sin `JOVY_RUN_RESPONSIVE_E2E=true`).
- **Ejecutadas (emulación manual):** revisión documental V2 con Chromium a 1440 y 390 px (47 comprobaciones sobre 19 diagramas, 10 láminas y 4 fichas) y galería a 1440/390 px; capturas del corte en 1440 px. El sondeo QA-04 de rendimiento a 390 px no produjo métricas válidas.
- **Dispositivos emulados:** Chromium escritorio 1440 px y móvil 390 px en laboratorio. No se recorrió la matriz completa 320–1920 ni pantallas táctiles reales.
- **Dispositivos físicos:** ninguno; el smoke en dispositivo físico permanece pendiente.
- **Pruebas omitidas:** la suite responsive completa; los casos del Admin responsive se omitirían por diseño sin credenciales por entorno.
- **Validaciones pendientes:** ejecución local o en CI de la matriz responsive, revisión manual en 320 px de banners con imágenes externas, CP-013 (teclado, foco y rendimiento con umbral ratificado), smoke físico y prueba con red aislada.

## 12. Pruebas históricas reutilizadas

Campañas 14/14 del runner (`bdeda3d1`, `54f38845`, `c9b5879d`), Stripe 7/7, backup local, campañas comerciales 11/14 y HTTP local 128/128. Se identifican por fecha y no se suman al corte actual.

## 13. Pruebas bloqueadas

- HTTP local en Windows por launcher `win32`; CI es autoritativo.
- Regresión 14/14 sobre `cf44962`.
- Stripe conectado/3DS actual.
- Staging, restore remoto y smoke desde dispositivo físico.
- Usuario Admin restringido nuevo.

## 14. Actividades de JovyProjects actualizables

Conciliación final: **11 fases reales y 32 actividades propuestas** (19 tareas existentes + 13 nuevas; tres propuestas iniciales se recategorizaron como actualizaciones de F01-T01, F05-T01 y F11-T02). Los IDs históricos `F01-T01`…`F12-T01` se conservan con tabla de equivalencias. Actualizables con evidencia: F01-T01, F03-T01, F04-T01, F05-T01, F06-T01, F06-T02, F07-T01 (causa 504), F07-T02, F09-T01 (histórico), F10-T01, F10-T02, F11-T01, F11-T02. Detalle y correspondencia en [ACTUALIZACION-JOVYPROJECTS.md](../01-gestion/ACTUALIZACION-JOVYPROJECTS.md).

## 15. Nuevas tareas pendientes

P2-09, P2-11, P3-12, MFA, rate limiting distribuido, dependencias moderadas, Stripe actual, ASVS, regresión 504, gitleaks histórico y smoke físico.

## 16. Inventario de evidencias por tarea

[PAQUETE-TRANSFERENCIA.md](../10-evidencias/actual-2026-12-12/PAQUETE-TRANSFERENCIA.md) asigna archivos por fase/actividad. [INVENTARIO.md](../10-evidencias/actual-2026-12-12/INVENTARIO.md) contiene tamaño y SHA-256 de 23 archivos.

## 17. Dictamen por ambiente

| Ambiente | Dictamen |
|---|---|
| Desarrollo funcional | Avanzado; CI verde en `cf44962`. |
| Laboratorio | Validado para flujos documentados. |
| Demo local/LAN | Operativa; no es staging ni producción. |
| Stripe Sandbox | Histórico parcial; no revalidado actual. |
| Staging | No desplegado. |
| Producción | **NO-GO**. |

## 18. Riesgos y decisiones de negocio

Visibilidad/protecciones GitHub, backups cifrados/off-site, TLS y cabeceras, MFA, rate limit distribuido, Stripe conectado, logística/fiscal, autoridad de inventario, taxonomía/pesos, aceptación de usuarios y ASVS.

## 19. Archivos modificados

Cambios solo en `docs/proyecto/**` y `docs/.obsidian/workspace.json` (ajeno preservado). No se modificó `apps/`, `compose*.yaml`, `deploy/` ni workflows. El detalle exacto está en `git status --short`.

## 20. Paquete de transferencia y SHA-256

El paquete se organiza por fase/actividad/checklist; los ZIP, videos y originales restringidos se generan fuera de Git. Los hashes canónicos están en el inventario. No se creó commit, push, tag, PR ni despliegue.

## 21. Cierre documental incremental (revisión final)

- **Consistencia de documentos base:** REQUERIMIENTOS (v1.1: RF-011 a RF-014, RNF-007/RNF-008), FASES-Y-TAREAS (v1.1: estados conciliados) y VARIABLES (v1.1: bloque de correo SMTP/Resend y variables de demo/MFA) incorporan el corte `cf44962`.
- **Responsive:** consolidado en §11.1; suite E2E sin ejecutar, emulación 1440/390, sin dispositivos físicos, smoke físico pendiente.
- **Diagramas contrastados:** D02, D03, D05, D07, D09, D10, D12, D17, D22, D28, D29 y D32 revisados contra fuentes y código; única corrección D29. Inspección individual de los 28 SVG, 14 wireflows y 15 capturas nuevas: composición, legibilidad, conectores y ausencia de datos sensibles sin hallazgos.
- **Clasificación de correo:** plantilla renderizada acreditada; correo recibido, flujo completo y entrega externa no ejecutados; enlace de pedido invitado usado en navegador (tabla en CORREOS-TRANSACCIONALES.md).
- **Procedencia Admin/welcome:** observados con el superadministrador de la demo; no se reprodujo el flujo con un usuario restringido nuevo (prueba bloqueada).
- **Ruta corregida:** PAQUETE-TRANSFERENCIA apuntaba a `proyecto/seguridad/` inexistente; ahora `../../../seguridad/` (docs/seguridad). Fila de auditoría recategorizada como actualización de F01-T01.
- **Validación:** enlaces relativos 43 ok / 0 rotos; inventario canónico 23/23 hashes íntegros; verificador estricto 32 recursos / 0 fallos; galería y manifest regenerados y consistentes con fuentes editables.
- **ZIP:** `transferencia-jovyprojects-2026-12-12.zip` (≈3.1 MB, fuera de Git), organizado por fase/actividad/checklist con Markdown, SVG, PNG, reportes, INDICE de 32 actividades e inventario SHA-256 interno. Por contener este informe, el SHA-256 del paquete se registra en el archivo lateral `transferencia-jovyprojects-2026-12-12.zip.sha256` (junto al ZIP) y se transcribe al gestor al momento de la carga.
