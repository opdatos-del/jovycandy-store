# Auditoría del repositorio y reconstrucción histórica

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** verificado en el corte
**Alcance:** archivos versionados de `dev`, metadatos remotos consultables y evidencia histórica.
**Referencias:** [inventario](INVENTARIO.md), [plan original](../../00-PLAN-MAESTRO.md), [estado DEV](../../109-CIERRE-RELEASE-ECOMMERCE-CORE-DEV.md).
**Limitaciones:** el inventario cubre el corpus; la revisión semántica fue dirigida por dominio y riesgo. GitHub no acredita aprobación corporativa.
**Historial:** 1.0 — línea base y discrepancias.

## Línea base

Árbol limpio al inicio. `dev`, `origin/dev` y consulta directa a GitHub coinciden en `24a35656478993bb759001cf196ddfa5c93f4d83`. `main`, rama predeterminada, está en `c61edc8`; `feat/campaign-2-stabilization` en `5d4d32c`. No se listaron tags, releases ni PRs en la consulta; el endpoint de reglas aplicables a `main` devolvió una lista vacía, sin certificar la configuración administrativa. Los archivos de este expediente son locales. `private: true` del manifiesto npm no controla la visibilidad de GitHub.

El corpus versionado en `24a3565` contiene 93 Markdown y 7 activos de paridad en `docs/`. Los 93 Markdown tienen título y no se detectaron duplicados exactos por SHA-256; 59 contienen una fecha con formato ISO, que no implica aprobación. Se conservan documentos con alcance superpuesto como evidencia temporal. El expediente enlaza esa documentación y registra discrepancias sin reescribir el historial.

## Hitos a partir de Git

| Fecha de commit | Evidencia | Resultado histórico |
|---|---|---|
| 11 nov | `06ce23c`, `e0b8eb4` | Arranque independiente y primer CMS editorial. Los históricos `web-jovycandy` y `admin-webjovy` sirven de referencia de paridad; revisar [auditoría histórica](../../13-AUDITORIA-ADMIN-ORIGINAL.md) e [inventario de recursos](../../58-INVENTARIO-ASSETS-HISTORICOS.md). |
| 12–20 nov | `829b9e5`, `24ba74d`, `5332578`, `56acad0` | CMS/Medusa Admin, consolidación de paridad y autorización administrativa explícita. |
| 21–24 nov | `9a1cb87`, `5cac967`, `672e67d`, `c61edc8` | Migración visual corporativa, comercio B2C de laboratorio, visuales configurables y perfiles runtime. |
| 25–28 nov | `04813d7`, `63c6ca9`, `99cc2cc`, `c822eeb`, `5d4d32c` | Configuración segura de plantilla, retiro del subsistema de catálogo oficial, promociones nativas, Stripe sandbox y evolución de cuenta. |
| 30 nov–3 dic | `677a1cd`, `4e08b74`, `a20e590`, `34e3fab`, `24a3565` | CI en `dev`, identidad Jovy, integridad de pago, avisos y regresión HTTP post-pedido. |

Las fechas son marcas de Git, no actas de inicio, aprobaciones ni fechas de puesta en servicio.

**Punto de partida corroborado en los directorios hermanos (solo lectura):** `web-jovycandy` contiene el sitio público React/Vite e i18next; `admin-webjovy` contiene un frontend React/Mantine y un backend Express con `mysql2`, autenticación y medios. Se consultaron manifiestos y estructura; no se ejecutaron sus aplicaciones, bases, respaldos ni uploads. El nuevo flujo de CMS y comercio usa Medusa/PostgreSQL, como decisión de reconstrucción independiente.

## Discrepancias

| Fuente histórica | Estado del corte | Tratamiento |
|---|---|---|
| [76](../../76-AUDITORIA-CONFIGURACION-MEDUSA.md) y [88](../../88-DECISIONES-COMERCIALES-PENDIENTES.md), corte 24 nov: canal empresarial no definido/futuro | Fuera del alcance por mandato de esta auditoría | Mantener referencias históricas; sin fase ni requisito asociado. |
| [Plan Maestro inicial](../../00-PLAN-MAESTRO.md#arquitectura-aprobada), incorporado 11 nov (`06ce23c`): remoto privado bajo «Arquitectura aprobada» | API de GitHub devuelve `PUBLIC` | No se encontró autorización posterior; escalar al propietario. |
| [84](../../84-STAGING-Y-CI-CD.md), 25 nov: staging autorizado para pruebas y, más adelante, staging no autorizado | Configuración versionada en `dev`; sin despliegue ni autorización vigente comprobada | Separar infraestructura preparada, permiso y ejecución. |
| [44](../../44-VALIDACION-PREPRODUCTIVA-MEDUSA.md) y [84](../../84-STAGING-Y-CI-CD.md), cambios del 25 nov: corrección local/CI por confirmar | `04813d7` es ancestro de `dev`; run `47151044572` verde en este SHA | Hallazgo histórico y alcance del escaneo actual se evalúan por separado. |
| [26](../../26-RETENCION-CONTACTOS.md), anterior al RBAC del 20 nov: acceso para cualquier usuario Admin y exportación descrita como CSV | Rutas actuales verifican acceso por bandeja; existe CSV/XLSX y exportación consolidada con control de bandejas | Usar [seguridad](../06-seguridad/SEGURIDAD.md) y código para controles; conservar la política de retención histórica como propuesta. |
| [74](../../74-PRODUCT-CARD-VISUAL-MANAGER.md), última edición de Git 26 nov: 30/30 y 1/1 Admin | Resultados de una ejecución previa | Conservar como histórico; ver QA actual. |
| [94](../../94-CIERRE-CAMPANAS-COMERCIALES.md), corte 26 nov: campañas de laboratorio anteriores | [109](../../109-CIERRE-RELEASE-ECOMMERCE-CORE-DEV.md), actualizado 3 dic: B1.1 parcial en cierre DEV | No trasladar un aprobado anterior a este corte. |
| [109](../../109-CIERRE-RELEASE-ECOMMERCE-CORE-DEV.md): instantáneas de dependencias con altas durante la estabilización | Auditoría ejecutada en el corte: 0 altas/críticas y 4 moderadas de producción | Conservar resultados intermedios; no describirlos como avisos vigentes. |
| Catálogo oficial/legacy en documentos iniciales | `63c6ca9`: centro comercial en entidades nativas de Medusa; el importador sigue siendo herramienta controlada | Mantener legado solo como referencia. |
| `main` y `dev` | En GitHub, `main` es predeterminada pero no contiene la línea base comercial auditada | No asumir que un enlace sin rama muestra el mismo producto. |
