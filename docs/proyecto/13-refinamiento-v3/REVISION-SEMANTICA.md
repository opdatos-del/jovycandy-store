# Revisión semántica de la colección V3

**Versión 3.1.1 · 12 de diciembre de 2026 · Estado:** revisión de fuentes y límites
**Alcance:** 28 diagramas vigentes, todos generados desde fuente V3, y su vínculo con el código.
**Referencias:** [galería](galeria.html), [auditoría](AUDITORIA-V3.md), [sistema visual](SISTEMA-VISUAL.md).
**Limitaciones:** el ER es un extracto de modelos/migraciones, no un volcado del esquema nativo completo de Medusa.
**Historial:** v3.0 — fichas por diagrama; v3.1 — D14/D25/D27/D28 reconstruidos y verificación estricta.

| ID | Propósito / decisión | Fuente principal | Supuestos y límite |
|---|---|---|---|
| D02 | Mostrar contenedores y persistencia compartida sin inventar microservicios | `medusa-config.ts`, `app/api`, `medusa-config` modules, `deploy/staging/Caddyfile` | Store y Admin son interfaces del mismo proceso local; staging puede separar server/worker. |
| D03 | Separar petición síncrona de eventos, subscribers y jobs | `src/api/middlewares.ts`, workflows/hooks, subscribers, `jobs/jovy-restock-notifications.ts` | No se garantiza entrega durable ni atomicidad entre pedido, aviso y revalidación. |
| D05 | Explicar render, BFF, sesión y lectura de Store API | `apps/storefront/src/app/[locale]`, `app/api`, `lib/medusa` | La caché no se representa como autorización. |
| D07 | ER de claves Jovy y vínculos lógicos | modelos de `jovy-customer-space`, `jovy-authz`, `jovy-catalogue`; migración de wishlist | FK de `wishlist_item → wishlist`; producto–familia y variante son Module Links/ID. |
| D09 | Decisiones de autorización Admin | `api/middlewares.ts`, `jovy-authz`, `jovy-contacts` | RBAC/bandeja; no toda lectura deja auditoría. |
| D10 | Distinguir ambientes por nivel de evidencia | `compose.yaml`, `deploy/staging/compose.yaml`, workflows, docs 110 | Docker local es loopback HTTP, no staging. Ningún entorno remoto se declara desplegado. |
| D11 | Mostrar jobs CI reales y gates de release | `.github/workflows/ci.yml`, `.github/workflows/staging.yml` | `static` depende de `build`; staging exige `main`, manual, CI success y SSH. |
| D12 | Mapear zonas de confianza y controles | `lib/medusa/http.ts`, middlewares, Caddy, cookies | CORS/TLS requieren revalidación en proxy real; el BFF no decide propiedad de pedido. |
| D14 | Publicación CMS con ramas alternativas | `jovy-content-revalidation`, Admin API, Store API | `alt` autorizado y `else` rechazado; la caché TTL es respaldo, no autorización. |
| D16 | Arquitectura del Visual Manager | `card-visual.ts`, `product-card-visual.tsx`, widget, API de medios, familia | URL de medios y metadata; la vista previa Admin no es el componente de tienda. |
| D16A | Algoritmo de cuatro modos y dos fallbacks | `resolveCardVisual`, `parseCardVisualOverrides`, `ProductCardVisual` | Falta URL obligatoria → zoom; error de carga retira capa, no cambia `data-visual`. |
| D17 | Flujo B2C con decisiones y duplicados | `api/cart`, `api/checkout`, `cart-session.ts`, `store.ts`, hooks | Pago manual/total cero es LAB; Stripe va en D22; el 504 de posventa se separa. |
| D19 | Incidencia observada post-orden | `RESULTADOS.md` QA-01, dos clústeres, logs BFF/Medusa | No se capturó pool/locks/workflow; no se declara deadlock. |
| D22 | Estados Stripe y recuperación | `stripe-sandbox.ts`, `payment-integrity.ts`, `store.ts`, docs 97/108 | Evidencia conectada histórica; 3DS visual y revalidación actual pendientes; producción no autorizada. |
| D25 | Secuencia relativa de trabajo | `CRONOGRAMA.md` | Sin fechas, capacidad ni responsables; la duración gráfica es ilustrativa. |
| D26 | Dependencias de fases y gates | `plan-proyecto.json`, `FASES-Y-TAREAS.md` | Agrupa fases; no inventa fechas, capacidad ni responsables; D26 no es calendario. |
| D27 | Evolución desde referencias históricas | `AUDITORIA.md`, docs 00/13/58 | Históricos de lectura; sin red, código ni secretos compartidos. |
| D28 | Propiedad de datos editoriales | modelos y docs de módulos Jovy | Matriz de autoridad; no es un flujo ni sustituye el ER D07/D29. |
| D29 | Autoridad editorial frente al catálogo | `jovy-product-editorial`, `jovy-catalogue`, `jovy-marketing`, Store API | Precio/stock siguen en Medusa; `product_id` y `media_file_id` son referencias lógicas. |
| D32 | Topología Docker de presentación | `compose.yaml` raíz, `docs/110`, Dockerfiles | Loopback, worker shared, file-local, sin Redis/TLS. No es staging. |
| D33 | Topología de staging preparada | `deploy/staging/compose.yaml`, `Caddyfile`, `staging.yml`, runbook 89 | Caddy TLS interno, `/api/medusa/*` sin prefijo, Redis configurado pero no validado; no desplegado. |

## Verificaci?n V3.1

Cada diagrama se contrasta con su fuente y con el verificador: anclaje de conectores, cruces sobre nodos o notas, pertenencia a grupos, IDs duplicados, consistencia SVG/fuente y hashes de manifest. Las excepciones no se ignoran; el proceso falla si aparece una.

## Relaciones rechazadas o marcadas

- No se dibuja una FK de `jovy_product_editorial.product_id`, `jovy_hero_item.media_file_id` ni `jovy_customer_notice.order_id`: son referencias por ID.
- No se dibuja una FK de `jovy_wishlist_item.product_variant_id`: es un Module Link de lectura.
- No se dibuja PostgreSQL como causa del 504 ni un deadlock confirmado.
- No se dibuja staging como desplegado ni S3 como activo en el compose actual.
- No se dibuja un checkout único que mezcle éxito, rechazo e incertidumbre: D17/D19/D22 separan esos caminos.
- No se dibuja la UI Admin como autorización: D09 exige decisión del servidor.

## Incremento 2026-12-12

| ID | Objetivo | Fuente / evidencia | Límite |
|---|---|---|---|
| D34 | Pedido invitado: token, recuperación y proyección | `order-access.ts`, `order-recovery.ts`, `guest-order-payload.ts`, D34 | Token no es sesión; no se publican tokens. |
| D35 | Correo: SMTP/Resend, plantillas y dedup | `mailer.ts`, subscribers, D35 | Sin entrega real ni reintento durable. |
| D36 | Identidad del cliente | `customer-session.ts`, rutas de verificación/reset, D36 | Token largo, no OTP de 6 dígitos. |
| D37 | Permisos efectivos | `authz/route-policy.ts`, `middleware.ts`, D37 | Sidebar no es frontera; MFA no activa. |
| D38 | Producto, familia y publicación | hooks, workflow, D07/D29/D38 | Una familia por workflow, no FK física. |
| D39 | Demo LAN | compose/share/Caddy, D39 | No es staging ni producción. |
| D40 | Causa 504 del runner | `campaign-logged-process.cjs`, D40 | Solo runner local; regresión actual pendiente. |
