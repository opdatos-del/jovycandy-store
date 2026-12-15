# Arquitectura verificada y objetivo

> **Actualización 2026-12-12:** el incremento agrega D34–D40 (pedido invitado, correo, identidad, permisos, producto/familia, demo LAN y causa 504) en la [galería V3.1](../13-refinamiento-v3/galeria.html).

La [galería vigente V3](../13-refinamiento-v3/galeria.html#arquitectura) corrige contenedores, componentes, datos y ambientes. El [inventario original](DIAGRAMAS.md) y la [colección V2](../12-revision-visual/galeria.html) se conservan para trazabilidad.

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** AS-IS verificado en código; TO-BE propuesto
**Alcance:** monorepo, aplicaciones, persistencia y límites de confianza B2C.
**Referencias:** [diagramas](DIAGRAMAS.md), [inventario exacto](../11-seguimiento/INVENTARIO.md), [modelo CMS histórico](../../16-MODELO-DATOS-CMS.md).
**Limitaciones:** ER conceptual, no esquema SQL completo de Medusa; perfiles no acreditan despliegue.
**Historial:** 1.0 — composición y ADR.

## AS-IS

- **Toolchain:** pnpm 11.17.0; Node `>=22.23.4 <25`, observado 24.16.0; TypeScript 5.9.3 en lockfile. Storefront Next 16.4.6, React/React DOM 19.3.1 y Tailwind 4.3.5. Backend Medusa 2.22.6, Admin UI 4.2.13 y React 18 en el workspace Admin. Playwright 1.64.1; Jest 30.5.x para backend. PostgreSQL 16 en CI y 18 instalado en host de laboratorio.
- **Storefront:** App Router `[locale]`, `features/`, Route Handlers `app/api/`, adapters server-side `lib/medusa`. Páginas públicas pueden consultar backend server-side; las mutaciones del navegador se intermedian en BFF. La navegación corporativa usa secciones y recursos versionados. El proxy redirige al idioma predeterminado y deja fuera API y recursos; existen diccionarios `es`/`en`. El sitemap genera portada, catálogo, colecciones y fichas públicas; el área de cuenta declara `noindex`. `next.config.ts`: standalone, Cache Components, partial prefetch y supresión del log de entrada para retorno de checkout.
- **Backend:** Admin nativo con extensiones en `src/admin`, API Store/Admin nativas y personalizadas, `middlewares.ts`, workflows, hooks, subscribers, jobs, links y Search. Módulos Jovy registrados: `content`, `marketing`, `events`, `brand`, `contacts`, `catalogue`, `launches`, `product-editorial`, `authz`, `customer-space`. Comercio nativo: producto, variantes, precio, inventario, carrito, promociones, pedidos, cliente, fulfillment y pago. El catálogo comercial no usa una base de un sistema histórico.
- **Persistencia:** PostgreSQL; 21 archivos de migración Jovy `Migration*.ts` en el corte. Links en código para producto–familia, producto–hero y lista–cliente/variante. El ER marca referencias lógicas mediante IDs, sin inferir constraints SQL. Archivos de runtime en `static/` por defecto; File Module opcional S3. Redis optativo para caching, eventos, workflow y locking; sesiones con configuración independiente; locking PostgreSQL sin Redis.
- **Publicación:** contenido/modelos y estado editorial en backend; subscriber de revalidación usa Route Handler protegido cuando está habilitado. Cambios comerciales conservan las restricciones de canal y la integridad al completar. Avisos persistidos fuera del workflow de evento, deduplicados por `event_key`; esta decisión no acredita entrega de mensajería externa.
- **Programación:** `jovy-restock-notifications.ts` registra una conciliación cada cinco minutos con lote de 200. Eso acredita la configuración del job, no su salud, latencia ni la entrega de notificaciones en un worker desplegado.
- **Presentación local:** el `compose.yaml` raíz valida una demo Docker en loopback (PostgreSQL, Medusa/Admin, Next y tareas one-shot de migración, clave y seed). Es una topología de presentación, no staging; ver [D32](../13-refinamiento-v3/diagramas/infraestructura/D32.svg) y [D33](../13-refinamiento-v3/diagramas/infraestructura/D33.svg).

### Titularidad de datos Jovy

| Módulo | Datos identificados en modelos |
|---|---|
| `jovy-content` | Página editorial y su auditoría. |
| `jovy-marketing` | Configuración de anuncios/hero, ítems hero, banners y auditoría. |
| `jovy-events` | Eventos, tipos y auditoría. |
| `jovy-brand` | Galería, logos, familias de logos y auditoría. |
| `jovy-contacts` | Solicitud de contacto y auditoría. |
| `jovy-catalogue` | Categoría editorial y familia de productos; enlace a producto nativo. |
| `jovy-launches` | Lanzamiento y configuración. |
| `jovy-product-editorial` | Ficha editorial del producto. |
| `jovy-authz` | Roles, asignaciones, políticas, política por usuario y auditoría. |
| `jovy-customer-space` | Preferencias, avisos, suscripción de reposición y listas con ítems; links de lectura al identificador de cliente/variante donde corresponde. |

La relación modelada con `hasMany`/`belongsTo` es lista–ítem. Los otros vínculos se distinguen en el inventario entre enlaces Medusa y referencias por ID. Las migraciones son la autoridad de claves y restricciones físicas.

## TO-BE

La base Next + Medusa + PostgreSQL ya existe. Staging objetivo requiere ingreso HTTPS, aislamiento de datos, permisos y credenciales por ambiente, almacenamiento persistente y operación medida. Redis, S3 y separación de worker dependen de la topología aprobada y de pruebas. Pagos, logística y facturación quedan condicionados a contratos y validación externa; las secuencias futuras no definen API definitiva.

La documentación upstream de [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers) y [despliegue de Medusa](https://docs.medusajs.com/learn/deployment/general) se consultó como referencia de los marcos. Las versiones exactas y los perfiles de este expediente proceden del lockfile, configuración y ejecutables locales.

## ADR

| ADR | Contexto y alternativas | Decisión | Consecuencias | Estado / evidencia |
|---|---|---|---|---|
| ADR-001 | Separar nuevo comercio de sitios históricos o reutilizarlos como runtime | Monorepo independiente, B2C exclusivo, históricos de lectura | Paridad visual con trazabilidad; sin dependencia de datos históricos | Vigente por alcance; `06ce23c`, README, auditoría |
| ADR-002 | Catálogo propio paralelo o autoridad nativa | Medusa como autoridad; Jovy mantiene datos editoriales y visuales | Precio y stock consistentes en plataforma; validar identidad y canal | Implementado; `63c6ca9`, `4e08b74` |
| ADR-003 | Solo permisos del navegador o política de backend | Autorización propia Medusa/Jovy en API; UI acompaña | Requiere cobertura positiva/negativa; bootstrap explícito | Implementado; `5332578`, `56acad0`, [decisión histórica](../../36-DECISION-ARQUITECTURA-AUTORIZACION.md) |
| ADR-004 | Efecto por handle o contrato de datos | Metadata de producto y preset de familia; motor visual común | Gestión sin editar storefront por producto; fallback indispensable | Implementado; `672e67d`, [74](../../74-PRODUCT-CARD-VISUAL-MANAGER.md) |
| ADR-005 | Runtime compartido o server/worker separado | Perfiles configurados; separación futura condicionada a Redis y pruebas | Complejidad operativa y recuperación por demostrar | Propuesta de despliegue; `c61edc8`, `deploy/staging/` |
| ADR-006 | Confirmar desde el retorno o usar estado verificable | Aplicar integridad del carrito y no tomar retorno como confirmación | Laboratorio parcial; sandbox conectado y recuperación pendientes | Implementado en código; `a20e590`, [108](../../108-CIERRE-SEGURIDAD-COMERCIAL-CI-STRIPE-DEV.md) |
