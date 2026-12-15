# Seguridad, exposición y matriz de riesgos

> **Actualización 2026-12-12:** matriz consolidada en [MATRIZ-REMEDIACION-APPSEC.md](MATRIZ-REMEDIACION-APPSEC.md) y autorización Admin en [GESTION-ACCESOS-ADMIN.md](GESTION-ACCESOS-ADMIN.md).

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** revisión defensiva; gates abiertos
**Alcance:** fronteras web, API, datos, GitHub y supply chain.
**Referencias:** [modelo de amenazas histórico](../../41-MODELO-AMENAZAS-ADMIN-MEDUSA.md), [matriz histórica](../../43-MATRIZ-PRUEBAS-SEGURIDAD.md), [infraestructura](../07-infraestructura-devops/INFRAESTRUCTURA.md).
**Limitaciones:** sin prueba intrusiva, consulta de credenciales ni auditoría de una infraestructura desplegada.
**Historial:** 1.0 — análisis del incidente y registro de riesgos.

## CI 45450870051 y visibilidad

El [job de GitHub](https://github.com/opdatos-del/jovycandy-store/actions/runs/45450870051/job/138647280880) en `c61edc8`, 24 de noviembre, registró una coincidencia `generic-api-key` en `apps/backend/.env.example:36`. El paso falló y no se ejecutó el audit de dependencias de ese job. Se extrajeron únicamente regla, ubicación y metadatos; el campo `Finding` del log estaba redactado. La línea está comentada y corresponde al nombre de una variable S3; el cambio `04813d7` dejó vacía esa entrada de plantilla y está presente en la ascendencia de `dev`.

**Clasificación:** compatible con el falso positivo de marcador de plantilla documentado en [84](../../84-STAGING-Y-CI-CD.md); no fue un fallo de configuración del escáner. La procedencia en un proveedor nunca se probó y queda indeterminada fuera de la evidencia disponible; no se confirma una credencial real ni se declara cerrado el incidente histórico. El run posterior `47151044572` pasó el job en el SHA auditado, lo cual no acredita un barrido independiente de todas las referencias históricas ni revocación alguna.

**Visibilidad: discrepancia confirmada.** GitHub devolvió `PUBLIC`, mientras que el [Plan Maestro, «Arquitectura aprobada»](../../00-PLAN-MAESTRO.md#arquitectura-aprobada), documenta un remoto privado. No se encontró autorización posterior de publicación. La decisión de confianza del DevKit se refiere a ejecución local y no justifica la visibilidad. Registrar decisión del propietario del repositorio y revisar alcance de exposición de logs/historial mediante un procedimiento autorizado. No se cambió la visibilidad.

La rama predeterminada consultada sigue en `c61edc8`; la corrección de plantilla observada en `dev` no demuestra corrección en `main`. El proyecto no tiene tags ni releases listados en el corte.

## Controles y límites

| Frontera | Control observado | Pendiente |
|---|---|---|
| Comprador → Next | Cookies `HttpOnly`, `SameSite=Lax`, opciones seguras por ambiente; `assertSameOrigin` en mutaciones BFF; validación y errores controlados | Verificar flags efectivos, orígenes y proxies en TLS real. |
| Next → Medusa | Publishable key, token servidor cuando aplica; identidad de canal y propiedad | Acreditar campaña móvil y cross-customer completa. |
| Operación → Admin | Sesión Medusa y autorización Jovy server-side; roles, asignaciones, política, auditoría de dominios | Confirmar altas/bajas, mínimo privilegio y política de logs/retención aprobada. |
| Subidas y contenido | Permiso, carriles separados, límites, MIME/firma y `sharp` en el carril visual | Verificar política de cuenta/bucket, retención, enlaces, volúmenes y huérfanos. |
| Contacto | Validación y rate limiting en rutas de contacto probadas históricamente | No extender a todo el gateway; medir límites según proxy real y disponibilidad. |
| Pago | Guardas de modo, canal e integridad de carrito; secretos fuera de repo | Validar evento autenticado, reconciliación y separación de sandbox. |
| PII | Acceso a cuenta con propiedad; política histórica de contactos | Aprobar minimización, clasificación, retención, respuesta a derechos y acceso a backups. |
| Dependencias | `pnpm audit --prod`: 4 moderadas, 0 altas/críticas; CI y lockfile | Revisar exposición efectiva de `ajv`, `uuid`, `i18next`, `glob`; disponer remediación o aceptación. |

### Controles decisivos y verificación

- `apps/storefront/src/lib/medusa/http.ts`: compara `Origin` si está presente y rechaza `Sec-Fetch-Site` ajeno si existe. La ausencia de esos encabezados no sustituye una decisión de sesión/propiedad; antes de staging comprobar protocolo y `Host` resultantes del proxy.
- `apps/backend/src/api/middlewares.ts`: `GET /store/orders/:id` autentica al actor `customer` y llama a `ensureOwnedStoreOrder`. Separar esa verificación de la página de lista que devolvió 504 en campaña.
- `apps/backend/src/workflows/hooks/jovy-commercial-mode.ts`: añadir y actualizar líneas valida elegibilidad; completar añade integridad de pago; actualizar carrito valida que el canal no cambie. Los controles deben sobrevivir cualquier corrección del bloqueo.
- `apps/backend/src/subscribers/jovy-customer-order-notice.ts`: fuera del workflow principal, comprueba que exista una cuenta y evita duplicar por `event_key`. Persistencia local y unicidad no implican entrega durable ante caída del proceso.
- Exportación de contactos: `export/route.ts` verifica permiso por bandeja; `export-all/route.ts` verifica que todas las seleccionadas sean exportables. Separar auditoría operativa de acceso a PII en el XLSX/CSV y en sus copias. La [retención histórica](../../26-RETENCION-CONTACTOS.md) sigue como propuesta; no hay aprobación acreditada de plazos aplicables a cuenta, pedido o backup.

## Matriz de riesgos

| ID | Prob. / impacto preliminares | Riesgo | Criterio de cierre / responsable propuesto |
|---|---|---|---|
| RSK-001 | Alta / crítico | Bloqueo intermitente tras operaciones de compra | Diagnóstico causal y dos campañas limpias; Ingeniería/QA. |
| RSK-002 | Indeterminada / alto | Repositorio público sin autorización acreditada; alcance histórico de secretos sin confirmar | Decisión documentada y revisión independiente de exposición; propietario y Seguridad. |
| RSK-003 | Alta / crítico | Pago/logística/fiscal sin validación conectada | Contratos, sandbox y conciliación; Negocio e Ingeniería. |
| RSK-004 | Alta / crítico | Staging, recuperación y aislamiento sin evidencia operativa | Smoke, restore y rollback en staging aprobado; Infraestructura. |
| RSK-005 | Alta / alto | Stock, reglas comerciales, entregas y devoluciones sin ratificar | Políticas y prueba operativa; Operación/Negocio. |
| RSK-006 | Media / alto | Retención, permisos efectivos y PII operativa sin aceptación | Matriz y programa de retención aprobados; Seguridad/Legal. |
| RSK-007 | Alta / medio | Cronograma sin capacidad ni compromisos de terceros | Patrocinio y capacidad confirmados; Gestión. |
| RSK-008 | Media / alto | Cobertura visual y accesibilidad incompleta | Revisar estados, viewports, teclado y movimiento reducido; Diseño/QA. |
