# Auditoría de laboratorio — 2026-12-15

**Versión:** 1.1 · **Fecha:** 2026-12-15 · **Estado:** ejecutada sobre demo LAN; AUD-04 corregido y AUD-02 optimizado en rama local `fix/aud02-aud04` (sin commit)
**HEAD real:** `ba5618a` (documental) · **Baseline funcional/CI:** `cf44962`
**Ámbito:** JovyCandy 3.0 B2C — storefront, Admin, API Store/Admin, PostgreSQL, Docker WSL.
**Limitaciones de cobertura:**
- **OpenCode Browse MCP no disponible en esta sesión** (sin pestañas, clic, DOM ni capturas interactivas). Ninguna pantalla se declara funcionalmente validada por interacción humano-dirigida; la evidencia de navegador proviene de Playwright CLI headless contra la demo (complementaria, no Browse).
- La publicación **LAN `10.110.110.19:8080` quedó caída** (AUD-01): los sondeos se hicieron por `localhost:8080` (reenvío de WSL al gateway) y por la IP interna `172.18.118.109:8080`.
- Pruebas de carga sostenida **no ejecutadas** (regla: no cargas intensivas sobre demo compartida sin instancia aislada).
- Casos Admin autenticados de responsive **omitidos** (sin credenciales por entorno; usuario restringido nuevo sigue bloqueado).
- Accesibilidad automática (axe/Lighthouse) y métricas LCP/INP/CLS **no medidas** (requieren navegador interactivo/DevTools).

## A. Resumen ejecutivo

| Área | Estado |
|---|---|
| Laboratorio Docker | WSL Debian + Docker 26.1.5; `jovycandy-share` (4 servicios) healthy al iniciar, 0 restarts; dev-mail y dev-db presentes. |
| Funcionalidad HTTP | Rutas storefront reales 200; Admin 200; 404 correctos en rutas inexistentes; flujo invitado y recuperación verificados en API. |
| Seguridad | Controles cerrados siguen vigentes: Admin 401 sin sesión, Store exige publishable key, pedido invitado 404 uniforme, recuperación 202 genérica + rate limit. P3-12 (cabeceras) sigue abierto en local. |
| Rendimiento | `/es` 0.30 s; catálogo 0.73 s; ficha 1.05 s (mediana, 1 usuario, localhost). Causa: SSR `no-store` con múltiples fetch por render. Compresión gzip activa. |
| Accesibilidad / responsive | Suite Playwright responsive: **11 passed, 3 skipped, 0 failed** (320–1440, sin overflow horizontal; menú móvil; filtros 320; login Admin 320/375/768). Sin axe ni teclado manual (bloqueado sin Browse). |
| Integraciones | Correo: no se ejecutó envío real (sin proveedor); contrato de transporte y plantillas ya documentado. Stripe: no revalidado (sin config de prueba autorizada). |

## B. Hallazgos confirmados

| ID | Módulo | Problema | Severidad | Evidencia | Estado |
|---|---|---|---|---|---|
| AUD-01 | Infra/LAN | `http://10.110.110.19:8080` responde *connection refused* desde el host; la regla portproxy existe pero no hay listener en esa IP (WSL NAT 172.18.118.109 + regla sin bindear). Corregir exige consola elevada (2 intentos, sin elevación). | P2 | `netstat` solo 127.0.0.1:8080; `curl` refused; `netsh portproxy show`; `IsInRole(Administrator)=False` | Abierto — bloqueo de host |
| AUD-02 | Storefront | Ficha de producto ~1.05 s y catálogo ~0.73 s (mediana): `getHomeContentFresh` con `no-store` (~10 fetch CMS en paralelo) + `getMexicoRegion` + `listCommerceProducts` completo en cada render; contenido pedido en metadata y page. | P2 | Mediciones §C; `lib/cms/client.ts` L492-517; `lib/medusa/store.ts` L80/L340; `productos/[handle]/page.tsx` L25-64 | Abierto — diagnóstico |
| AUD-03 | Observabilidad | `docker logs --since` del backend falla con `invalid character '\x00'` en un segmento antiguo del log; `--tail` funciona. | P3 | `docker logs --since 2h` error; `--tail 3000` OK | Abierto |
| AUD-04 | Seguridad (hardening) | El logger HTTP de Medusa registra la query completa en `path`: una llamada directa con `?token=` queda en logs. El flujo normal usa header `x-order-access-token` (no logueado) y el storefront no loguea la URL con token (verificado). También se expone `x-powered-by: Next.js`. | P3 | Log http con `?token=***` (sondas propias); `proxy.ts` L70; `customer.ts` L386; cabecera `x-powered-by` | Abierto — propuesta |
| AUD-05 | Higiene Docker | Build cache 21.37 GB (100% reclaimable) e imágenes no usadas 7.42 GB; volúmenes 1.85 GB (4 activos). | P3 | `docker system df` | Abierto — requiere autorización |
| AUD-06 | UX/Rutas | Carpetas de ruta sin `page.tsx` (`eventos` raíz, `galeria`, `novedades`, `contacto`) devuelven 404 por URL directa; ningún enlace interno las referencia (HTML de `/es` revisado). | P3 | Sondeo HTTP; `find app/[locale]`; HTML home | Abierto — decisión |
| AUD-07 | Datos catálogo | 8 variantes sin peso siguen vigentes (conocido). No es regresión. | P3 | Documento `CALIDAD-DATOS-CATALOGO.md` (no reconsultado en SQL en esta corrida) | Conocido |
| AUD-08 | Arnés responsive | Contra la demo por gateway, `test:e2e:responsive` falla 3 tests de login Admin si `JOVY_ADMIN_URL` queda en `localhost:9000`; con `JOVY_ADMIN_URL=http://localhost:8080` pasa 11/11 aplicables. | P3 | Primera corrida 3 failed; segunda 11 passed / 3 skipped | Abierto — nota de uso |

**Verificado sin hallazgo (controles vigentes):**
- `/admin/jovy/authz/me`, `/admin/jovy/authz/users`, `/admin/jovy/contacts/export-all`, `/admin/jovy/content/pages`, `/admin/users` → **401** sin sesión.
- `/store/orders/:id` falso sin token y con token inválido → **404** uniforme `{type:not_found}` (sin fuga).
- `POST /store/jovy/orders/recover` schema `{order,email}`: pedido inexistente y correo incorrecto → **202** `{accepted:true}` sin enumeración; 8 intentos → `202, 429×7` (rate limit por IP+pedido activo, en memoria).
- `/store/jovy/customer-lists` y `/customer-notices` sin sesión → 401.
- `/health/ready` 200 con `database: ok`; PostgreSQL 31 MB, 0 locks pendientes, 0 idle-in-transaction; sin 5xx en últimos 3000 eventos de log.
- Token no aparece en logs del storefront; el proxy lo reenvía por header.

## C. Rendimiento (baseline 2026-12-15, sin cambios)

Condiciones: host Windows → `localhost:8080` → WSL/Caddy → contenedores; 1 usuario secuencial, 3 muestras/ruta, sin caché de navegador (fetch HTTP). WSL con 7.7 GiB de RAM asignada.

| Pantalla/API | Mediana actual | Rango | HTML | Diagnóstico |
|---|---:|---|---:|---|
| `/es` | 299 ms | 250–460 ms | 196 KB (46 KB gzip) | 12 chunks JS, 674 KB sin comprimir; 40 refs de imagen (varias con URL absoluta LAN) |
| `/es/catalogo` | 734 ms | 704–848 ms | 226 KB | `no-store` + listado comercial completo |
| `/es/productos/jovy-ositos-surtidos` | 1050 ms | 1030–1224 ms | 112 KB | `getHomeContentFresh` ×2 (metadata+page) + `getMexicoRegion` + `listCommerceProducts` |
| `/es/carrito` | 55 ms | 40–83 ms | 61 KB | Sin fetch pesado en SSR |
| `/es/cuenta` | 27 ms | 25–51 ms | 59 KB | Estático/servidor ligero |
| `/en` | 228 ms | 223–781 ms | 193 KB | Equivalente a `/es` |
| `/store/jovy/catalogue/families` | 15 ms | — | — | Backend OK |
| `/store/jovy/products?limit=1` | 138 ms | — | — | Backend OK |
| `/health/ready` | 28 ms | — | 115 B | — |

Compresión: `Content-Encoding: gzip` activa (`/es` 196 KB → 46 KB; chunk de ejemplo 27 KB → 7.3 KB). Brotli no ofrecido en esta configuración.

**Propuesta de mejora AUD-02 (no aplicada):** (1) cachear la lectura CMS con tags y invalidación en revalidación (en lugar de `no-store` global) para home/catálogo/ficha; (2) reutilizar el listado comercial ya obtenido o pedir solo los handles relacionados en la ficha; (3) paralelizar `getMexicoRegion` con el contenido y evitar la doble carga metadata/page mediante `cache()` de React. Medir después con las mismas condiciones.

## D. Correcciones implementadas

Ninguna corrección de código funcional en esta corrida: no se confirmó un defecto funcional o de seguridad explotable en la superficie sondeada; los hallazgos son de infraestructura de host, rendimiento con diagnóstico, endurecimiento y limpieza, con propuesta concreta para cada uno. No se reconstruyeron contenedores ni se modificó la demo compartida; los cambios locales se limitan a los arneses de `auditoria-lab/` (fuera de Git) y estos documentos.

## E. Pendientes

- **Infraestructura bloqueada:** restaurar publicación LAN (portproxy con IP NAT actual desde consola elevada o script `share-demo.ps1`); decidir política de build cache (AUD-05).
- **Bugs/defectos:** ninguno funcional confirmado; AUD-02 rendimiento y AUD-06 rutas vacías por decidir.
- **Vulnerabilidades/riesgos producción:** P3-12 cabeceras (CSP/HSTS/XFO/XCTO/Referrer-Policy ausentes en HTTP local), `x-powered-by`, sanitización de query en logger, MFA, rate limit distribuido, backups cifrados/off-site, ASVS.
- **Rendimiento:** implementar y medir AUD-02; LCP/INP/CLS reales requieren Browse/Lighthouse con navegador.
- **Funcionalidades no verificadas (bloqueadas por falta de Browse MCP):** interacción real de carrito/checkout con doble clic, dos pestañas, retroceso/avance, sesión vencida, cambio de idioma, formularios Admin y CMS con usuario restringido, teclado/accesibilidad manual, envío real de correo (Mailpit), Stripe sandbox actual.
- **Decisiones de negocio:** 8 variantes sin peso, 33 familias sin logo, taxonomía de categorías, autoridad de inventario, logística/fiscal.

## F. Próximas acciones (top por impacto)

1. Restaurar el acceso LAN `10.110.110.19:8080` (elevación + `share-demo.ps1` o portproxy con IP NAT actual) y revalidar desde un segundo dispositivo.
2. Habilitar OpenCode Browse MCP para repetir la validación interactiva de los recorridos críticos (carrito, checkout invitado, cuenta, Admin restringido).
3. Optimizar AUD-02 (caché con tags / reutilizar listado comercial) y medir antes/después con condiciones equivalentes.
4. Cerrar P3-12 para el futuro proxy de staging y añadir `poweredByHeader: false` + sanitización de query en el logger.
5. Ejecutar la suite responsive en CI con entorno propio (o documentar `JOVY_ADMIN_URL` para demo gateway) y crear el job con PostgreSQL efímero que la convierta en gate.
6. Corregir/planificar AUD-06 (retirar carpetas vacías o implementar páginas) y AUD-03 (rotación de logs del contenedor).
7. Con autorización: podar selectivamente build cache (AUD-05) y validar backups cifrados/off-site (P2-11).
8. Repetir la regresión 14/14 sobre `cf44962`+ y revalidar Stripe sandbox en línea base actual.
9. Añadir prueba de carga ligera (1–3 VU) sobre instancia aislada efímera y registrar p50/p95/p99.
10. Revisar accesibilidad manual (teclado, foco, contraste, reduced motion) cuando Browse MCP esté disponible; cruzar con axe.

## G. Cierre controlado AUD-04 y AUD-02 (rama local `fix/aud02-aud04`)

**Browse MCP en esta ronda:** seguía indisponible tras dos intentos (las herramientas `browser_*` no se exponen en este arnés; Brave abierto sin relay en puertos estándar). Toda la evidencia de interfaz de esta sección es **Playwright CLI headless** (complementaria) y se distingue de Browse; la validación visual humano-dirigida sigue pendiente.

### G.1 AUD-04 — redacción de logs y X-Powered-By (corregido y validado)

- **Causa raíz / extensión:** Medusa 2.22.6 registra HTTP con morgan en `@medusajs/framework/dist/http/express-loader.js`: en producción `jsonFormat` escribe JSON directo a `process.stdout` con `path: tokens.url(req, res)` (`req.originalUrl`) y `referrer`. No hay stream/formato configurable; `logger.shouldLog("http")` solo permite silenciar todo. Se descartó la vía de middleware: el gate `ensurePublishableApiKeyMiddleware` hace `app.use("/store", …)` antes que los middlewares personalizados y un 400 temprano no pasaba por la redacción (comprobado en vivo).
- **Cambio:** `apps/backend/src/lib/jovy/log-redaction.ts` con `redactSensitiveUrl` (claves `token`, `access_token`, `refresh_token`, `id_token`, `authorization`, `auth`, `code`, `secret`, `password`, `passwd`, `pwd`, `session`, `session_id`, `api_key`, `apikey`, `key`, `signature`, `sig`, `jwt`; mayúsculas, URL-encoded, `token[]`, repetidos), `redactHttpLogLine` (JSON `level:"http"`: redacta `path` y `referrer`; conserva method/status/duration/response_size/request_id y el resto; otras líneas intactas) e `installHttpLogRedaction` (wrapper idempotente de stdout con búfer por línea para escrituras fragmentadas, `StringDecoder` UTF-8 para multibyte, tope 1 MB, flush en `exit`, fallback fail-open). Instalado en `medusa-config.ts`. `apps/storefront/next.config.ts`: `poweredByHeader: false`.
- **Justificación de intercepción global:** no existe hook soportado para el stream de morgan en el framework; el filtro es acotado (solo líneas `level:"http"`), idempotente y no altera enrutamiento ni otros logs.
- **Pruebas unitarias:** `log-redaction.test.ts` **21/21** (estados 200/400/401/404/429/500, repetidos, codificación URL, mayúsculas, Referer, multilínea, fragmentos, Buffer/UTF-8 partido, Unicode, flush, lotes secuenciales, no-JSON, JSON roto).
- **Validación en vivo** (backend reconstruido y recreado con `up -d --no-deps`): matriz 200/400/401/404/429 con secretos sintéticos únicos → **0 apariciones** en logs; `path`/`referrer` muestran `[REDACTED]`; `method`, `status`, `response_size`, `duration`, `request_id` intactos; `X-Powered-By` ausente; endpoints sin cambios (Admin 401, recover 202→429, products 200, pedido falso 404).
- **Riesgo residual:** un proceso terminado con SIGKILL sin flush podría no vaciar un fragmento parcial pendiente; morgan escribe la línea completa en una escritura, así que no aplica al flujo normal.

### G.2 AUD-02 — rendimiento SSR (optimizado y medido)

- **Diagnóstico:** `getHomeContentFresh` (10 fetch CMS `no-store`), `getMexicoRegion` (TTL 5 min en memoria), `listCommerceProducts` (catálogo comercial completo con `PRODUCT_FIELDS`) en cada render; metadata y página repetían contenido; región y contenido se encadenaban.
- **Cambios Nivel 1 (aplicados):** ficha con `cache()` de React para `contentForHandle` (dedupe metadata/página por solicitud, sin caché entre peticiones), `Promise.all([contenido, región])` en ficha y catálogo, y en la ficha se sustituye el listado comercial completo por `getCommerceProduct(handle)` para el producto y sus 4 relacionados (mismo endpoint con `handle` + `region_id` y mismos campos). **Nivel 2 (caché editorial con tags) no aplicado:** el `no-store` responde a visibilidad/revocación y no hay invalidación probada que justifique el riesgo.
- **Medición A/B controlada:** contenedores temporales de imagen previa `1c6f356746b2` vs nueva `dfac482900cb`, misma red/volumen/env, contra el mismo backend y BD; 3 warmup + 20 muestras por ruta (`auditoria-lab/bench-ab.sh`).

| Ruta | Antes (mediana/p95) | Después (mediana/p95) | Backend HTTP antes→después | Payload comercial | Resultado |
|---|---|---|---|---|---|
| `/es` (control) | 270 ms / 498 ms | 266 ms / 552 ms | 10→11 | — | Sin cambio (control) |
| `/es/catalogo` | 570 ms / 832 ms | 536 ms / 1052 ms | 30→11 | 187,437 B igual | −6 % mediana; dispersión alta (no concluyente por p95) |
| `/es/productos/jovy-ositos-surtidos` | 729 ms / 1154 ms | 419 ms / 726 ms | 20→14 (productos 2→5, CMS 18→9) | 191,422 B→17,579 B (−91 %) | **−43 % mediana / −37 % p95** |

- **Integridad comercial (Playwright complementario, imagen previa vs nueva):** paridad total — catálogo 12 productos, precios `$45/$25/$30/$115/$320`, familia `Rings` 7, búsqueda `ositos` 1, orden Z-A mismo primero; ficha título, canonical, 170/250/500 g, `$45.00`, añadir al carrito y 4 relacionados; 0 imágenes internas rotas; 0 `pageerror` (sin errores de hidratación). Carrito: selección 250 g → `$65.00`, añadir → línea en carrito `$65.00`, eliminar → carrito vacío. Búsqueda UI actualiza `?q=ositos`.
- **Región y filtros del contrato por handle:** México (`reg_01M84K3…`) devuelve 45/65/120 MXN; Europa (`reg_01M75V7…`) devuelve `calculated_price: null`; `handle` inexistente 200 vacío; sin región 400; región inválida 400; sin publishable key 400.
- **Incidencia intermedia descartada:** una medición "después" con HTML 149 KB/555 ms se produjo mientras `initial-data-seed` (AUD-09) había dejado 3 stores y `/store/products` devolvía 500; se detectó, se restauró la BD y se repitió la medición. Esa cifra no es válida y queda sustituida por la tabla anterior.

### G.3 AUD-09 — Seed inicial no idempotente al recrear Docker Compose (nuevo, abierto)

- **Reproducción:** `docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml -f compose.containment.yaml up -d --no-build backend storefront` (o `start`) sobre una base ya sembrada → el one-shot `migrate` re-ejecuta `src/migration-scripts/initial-data-seed.js` y falla: `Countries with codes: "de, dk, es, fr, gb, it, se" are already assigned to a region`. Los contenedores nuevos quedan `Created` sin arrancar (backend/storefront dependen de `migrate: service_completed_successfully`).
- **Causa:** el seed asume base vacía (crea canal, publishable key, store y región «Europe» sin comprobar existencia). Las migraciones de esquema sí son idempotentes (`Database already up-to-date`).
- **Incidente observado y saneado:** dos ejecuciones fallidas insertaron 2 stores, 2 canales y 2 publishable keys; con 3 stores `resolveJovyChannel` devolvía 500 (`Identidad comercial Jovy inválida`) y la ficha/catálogo mostraban «Precio no disponible». Backup `pg_dump` en `/tmp/jovycandy_demo_pre_cleanup.sql` y `DELETE` transaccional exacto de las filas creadas (script de referencia `auditoria-lab/cleanup-seed-residuals-2026-12-15.sql`). Verificado: 1 store, 1 canal, 2 keys originales, 2 regiones, 60 productos, pedidos #39/#40 intactos.
- **Impacto:** recrear o reiniciar (`up`) la demo sobre volúmenes existentes la deja caída; no afecta arranque limpio.
- **Alternativa:** separar migración (idempotente) y seed en perfiles/one-shots independientes; el seed solo con perfil explícito o base vacía, sin ser dependencia de backend/storefront.
- **Propuesta de idempotencia:** comprobar existencia por identidad (store por `jovy_sales_channel_id`/nombre, canal por nombre, api key por título, región por nombre/moneda) y omitir si ya existe.
- **Prueba necesaria:** clonar la base a un contenedor temporal y ejecutar `medusa db:migrate` dos veces; la segunda debe terminar 0 sin duplicados. No ejecutada aún. No se modificó el seed ni la base persistente.

### G.4 AUD-08 y multimedia

- **AUD-08:** documentado en `POLITICA-RESPONSIVE.md` el uso de `JOVY_ADMIN_URL=http://localhost:8080` y `JOVY_E2E_EXTERNAL=true` contra la demo por gateway. Suite ejecutada sobre el build nuevo: **11 passed / 3 skipped / 0 failed** (skips CMS autenticados sin credenciales).
- **Medios/canonical con host LAN (AUD-10):** Playwright confirma 6 imágenes `/static/...` con URL absoluta `http://10.110.110.19:8080` que fallan desde `localhost` (`ERR_CONNECTION_REFUSED`); `/assets` internas 0 rotas. El canonical de la ficha también usa `SITE_URL` LAN. No se tocó BD ni configuración operativa; se mantiene la propuesta de URL pública relativa/configurable.

### G.5 Validación final y archivos

- **Pruebas:** backend unit focalizado 21/21; `tsc --noEmit` backend y storefront OK; responsive Playwright 11/3/0; verificaciones HTTP de integridad y región OK.
- **Docker:** `backend`, `storefront`, `gateway`, `postgres` healthy; `/health/ready` 200; 0 errores recientes en backend; pedidos #39/#40 intactos.
- **Archivos modificados (rama local `fix/aud02-aud04`, sin commit/push):**
  - `apps/backend/src/lib/jovy/log-redaction.ts` (nuevo)
  - `apps/backend/src/lib/jovy/__tests__/log-redaction.test.ts` (nuevo)
  - `apps/backend/medusa-config.ts`
  - `apps/storefront/next.config.ts`
  - `apps/storefront/src/app/[locale]/catalogo/page.tsx`
  - `apps/storefront/src/app/[locale]/productos/[handle]/page.tsx`
  - `docs/proyecto/08-pruebas-calidad/AUDITORIA-LAB-2026-12-15.md`, `docs/proyecto/08-pruebas-calidad/POLITICA-RESPONSIVE.md`, `docs/proyecto/11-seguimiento/HALLAZGOS-JOVYPROJECTS-2026-12-15.md`
  - Arneses fuera de Git en `auditoria-lab/` (scripts de medición/validación y SQL de saneamiento).
- **Riesgos restantes:** AUD-09 (seed), AUD-01 (LAN/portproxy), AUD-03 (logs NUL), AUD-05 (build cache, requiere autorización), AUD-06 (rutas vacías), AUD-07 (pesos), AUD-10 (URLs LAN), P3-12 (cabeceras), validación visual con Browse y accesibilidad manual pendientes, caché editorial Nivel 2 no aplicado.

## H. Estabilización AUD-09 / AUD-10 y revisión final AUD-04 (2026-12-16)

**Rama local `fix/aud02-aud04`, sin commit. Respaldo nuevo:** `/tmp/jovy-backups/jovycandy_demo_2026-12-16.sql` (la base persistente no se modificó en esta ronda). **Browse MCP:** reevaluado focalizadamente; sigue sin herramientas disponibles en este arnés y sin relay, por lo que la validación de interfaz es Playwright CLI (complementaria).

### H.1 AUD-09 — Seed no idempotente y duplicación al recrear (CORREGIDO en rama local)

- **Causa raíz:** `script_migrations` registró los scripts propios con sufijo `.ts` en la inicialización histórica; la build de producción los expone como `.js`. Medusa consideraba pendiente `initial-data-seed.js` en cada `db:migrate` y lo re-ejecutaba; el seed asume base vacía y creaba store/canal/publishable key antes de fallar en regiones ya asignadas, dejando duplicados que rompían `resolveJovyChannel` (500) y vaciaban precios en la tienda.
- **Corrección aplicada:**
  - `src/migration-scripts/initial-data-seed.ts` → `src/scripts/seed-initial-data.ts` (fuera de `db:migrate`) con guarda de idempotencia: si existen `store`, `sales_channel`, `api_key`, `region` o `product`, registra `Initial seed omitted` y retorna sin escribir.
  - `compose.yaml`: `migrate` solo esquema y search; `seed-initial` y `seed` bajo perfil `seed`; `backend` depende de `postgres` + `migrate`; `storefront` de `backend` + `bootstrap-key`; `superadmin` de `postgres` + `migrate`. Ningún servicio depende de un perfil inactivo.
  - Script explícito `seed:initial` en `apps/backend/package.json`, incluido en `scripts/bootstrap-dev.ps1` y en el comando del servicio `seed` de `deploy/staging/compose.yaml`.
  - `OPERACION-DOCKER-WSL-LAN.md` documenta arranque normal vs inicialización explícita de base vacía (`--profile seed`).
- **Validación en clon aislado** (`validate-aud09-clone.sh`; dump restaurado en postgres temporal, eliminando los registros `.js` para simular un respaldo anterior): `db:migrate` ×2 exit 0; la primera pasada solo aplicó `region-store-policies.js` (una vez, hash de `region` cambió) y la segunda fue idéntica; `initial-data-seed` no se re-ejecutó ni se volvió a registrar; conteos estables (store 1, canal 1, keys 2, enlaces 3, regiones 2, customers 60, orders 40). Arranque de backend y recreación: `health/ready` 200 y snapshots de todas las tablas idénticos (sin cambios de datos).
- **Validación en base vacía aislada** (`validate-aud09-fresh.sh`; proyecto Compose `audit-fresh` con puertos y volúmenes temporales, limpiado con `down -v` solo en ese proyecto): tras `migrate`×2 quedan **0** stores/canales/regiones/productos; `seed-initial` + `bootstrap-key` + `seed` (perfil `seed`) exit 0 con store 1, canal 1, keys 2, región 1, 25 productos y 59 variantes; repetir `seed-initial` → `Initial seed omitted`; repetir `seed` → sin cambios lógicos (solo se reescribió el índice `search_pg_product_v1`; productos/variantes/precios/etc. idénticos); `up -d --wait backend storefront` y `--force-recreate --no-deps` terminaron con ambos contenedores Healthy y snapshots idénticos.
- **Base persistente:** sin cambios; siguen 1 store, 1 canal, 2 keys, 2 regiones, 60 productos activos, 120 variantes activas y pedidos #39/#40 intactos.

### H.2 AUD-10 — URLs de medios y canonical (CORREGIDO en storefront; residual en Admin)

- **Política central** en `apps/storefront/src/lib/media/public-url.ts`: si storefront y backend público comparten origen (`SITE_URL` == `PUBLIC_MEDUSA_URL`), las rutas `/static/...` o `/uploads/...` y las URLs absolutas con host interno (backend/localhost/127/::1/hosts configurados) se devuelven como rutas root-relative (`/static/...` o `<base>/static/...` según el path de `PUBLIC_MEDUSA_URL`). Con orígenes distintos (desarrollo nativo) se conserva la URL absoluta de `PUBLIC_MEDUSA_URL`. CDN externas, `data:` y `//host` no se reescriben. El canonical sigue usando `SITE_URL` configurado (`lib/site.ts`), nunca el host de la petición.
- **Normalización completa:** `mediaUrl` de `cms/client.ts` ya no prefija `http://backend:9000`; `hero.image` y `gallery.image` pasan por la política; `card_hover_*` se normaliza en `store.ts` antes de `parseCardVisualOverrides` (se preserva la pureza de `card-visual.ts`).
- **Antes/después:** antes, ficha 27 imgs / 21 ok / 6 rotas y home con URLs `10.110.110.19`; tras el arreglo, verificación HTTP determinista de todas las `src` referenciadas: `/es` 40 refs, `/es/catalogo` 29, ficha 23, carrito 1, `/en` 40 → **0 rotas, 0 refs con host LAN**, `requestfailed` de imágenes vacío; canonical de ficha `http://10.110.110.19:8080/es/productos/jovy-ositos-surtidos` (origen público configurado). `/videos/JOVY-CALIDAD.webm` responde 200 (el fallo puntual fue una petición multimedia cancelada al navegar).
- **Residual:** Admin/Medusa API siguen sirviendo `product.thumbnail`/`public.image` con URLs absolutas LAN almacenadas en BD (92 imágenes + 38 thumbnails); desde `localhost` fallarían en el Admin. No se hicieron reemplazos masivos en PostgreSQL; propuesta: normalizar en serialización de API o migración autorizada a rutas relativas. Validación LAN sigue bloqueada por AUD-01 (portproxy), no se declara validada.

### H.3 AUD-04 — Revisión de robustez del filtro (reforzado)

- Se añadió `redactSensitiveQueryText` como fallback previo a la escritura para JSON malformado/truncado, logs de desarrollo con `message` textual y cualquier ruta que tenga forma `clave=valor` sensible; el reemplazo es idempotente (no duplica `[REDACTED]`) y el `catch` del wrapper aplica la redacción defensiva en lugar de escribir el chunk crudo. Cobertura de `message` en eventos `http` además de `path`/`referrer`.
- Pruebas: **24/24** unitarias (incluye truncados, texto plano con `path`, mensajes dev, repetidos, codificación, Unicode/Buffer/fragmentos, estados 200/400/401/404/429/500). Validación en vivo tras redeplegar backend: matriz 200/400/401/404/429 con secretos sintéticos → **0 apariciones**, campos de diagnóstico conservados, `X-Powered-By` ausente.
- Mecanismo específico: se revisó de nuevo `express-loader.js` de Medusa 2.22.6; morgan escribe JSON directo a `process.stdout` en producción sin stream/formato configurable (`logger.shouldLog("http")` solo silencia todo). Se mantiene el filtro acotado a líneas http como única vía viable, con fallback revisado.

### H.4 AUD-02 — Sin reversión

- Benchmark A/B re-ejecutado con la imagen actual vs la previa (contenedores temporales, misma BD/backend, 20 muestras): ficha **405→343 ms mediana** (p95 672→626), backend 20→14 llamadas y payload comercial 191,422→17,579 B; `/es` y catálogo sin diferencia concluyente por varianza. No se tocó la optimización de la ficha; paridad de contenido verificada en Playwright (catálogo 12, Rings 7, búsqueda 1, variantes/precios, relacionados 4, carrito add/remove).

### H.5 Validación final

- Unitarias backend focalizadas **24/24**; `tsc --noEmit` backend y storefront OK; responsive Playwright **11 passed / 3 skipped / 0 failed**.
- Docker: 4 servicios `jovycandy-share` healthy, `/health/ready` 200, 0 errores recientes en backend; base persistente con conteos esperados y pedidos #39/#40 intactos; sin contenedores/redes temporales residuales.
- Archivos modificados en esta ronda (rama local, sin commit/push): `apps/backend/src/scripts/seed-initial-data.ts` (movido), `apps/backend/src/migration-scripts/initial-data-seed.ts` (eliminado del árbol), `apps/backend/src/lib/jovy/log-redaction.ts` y su test, `apps/backend/src/lib/jovy/__tests__/log-redaction.test.ts`, `apps/backend/medusa-config.ts`, `apps/backend/package.json`, `apps/storefront/next.config.ts`, `apps/storefront/src/lib/media/public-url.ts`, `apps/storefront/src/lib/cms/client.ts`, `apps/storefront/src/lib/medusa/store.ts`, `apps/storefront/src/app/[locale]/catalogo/page.tsx`, `apps/storefront/src/app/[locale]/productos/[handle]/page.tsx`, `compose.yaml`, `deploy/staging/compose.yaml`, `scripts/bootstrap-dev.ps1`, docs (`AUDITORIA-LAB`, `HALLAZGOS-JOVYPROJECTS`, `OPERACION-DOCKER-WSL-LAN`, `POLITICA-RESPONSIVE`) y arneses en `auditoria-lab/` (fuera de Git).
- **Riesgos pendientes:** AUD-01 LAN/portproxy (elevación), AUD-03 logs NUL, AUD-05 poda de cache (requiere autorización), AUD-06 rutas vacías, AUD-07 pesos, P3-12 cabeceras, AUD-10 residual Admin/BD, validación visual con Browse y accesibilidad manual, caché editorial Nivel 2 no aplicada.
