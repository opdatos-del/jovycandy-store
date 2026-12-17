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
- **Residual:** Admin/Medusa API siguen sirviendo `product.thumbnail`/`public.image` con URLs absolutas LAN almacenadas en BD (92 imágenes + 37 thumbnails al conteo exacto del 2026-12-16); desde `localhost` fallarían en el Admin. No se hicieron reemplazos masivos en PostgreSQL; propuesta: normalizar en serialización de API o migración autorizada a rutas relativas. Validación LAN sigue bloqueada por AUD-01 (portproxy), no se declara validada.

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

## I. Consolidación 2026-12-16: AUD-09 casos límite, AUD-10-R y flujo Docker (rama local, sin commit)

**Estado:** HEAD `9073e9d` + cambios locales de esta ronda, sin commit ni push. Backend demo recreado con la imagen nueva (`sha256:aeaf0f4ff8bc…`) sin tocar volúmenes; storefront `04591646e1c2…` sin cambios; 4 servicios `jovycandy-share` healthy. Base demo intacta: 1 store, 1 canal, 2 keys, 2 regiones, 60 productos activos, 120 variantes activas, 60 clientes, 40 pedidos; #39/#40 `pending`. Archivos ajenos de Obsidian no tocados.

### I.1 AUD-09 — Casos límite y defaults de Medusa (corregido y validado)

- **Hallazgo adicional:** Medusa 2.22.6 ejecuta `createDefaultsWorkflow` en `loaders/index.js` al cargar la app (también en `medusa exec`), creando store, canal y publishable key si faltan antes de que corra cualquier script. El clasificador distingue ahora: `empty` (0 entidades), `defaults` (1 store + 1 canal + ≥1 key, sin región ni productos → Medusa ya creó la base mínima), `initialized` (todo presente con 1 store/canal), `partial` (mezcla no equivalente a defaults) e `inconsistent` (≥2 stores o canales).
- **Comportamiento del seed (`seed-initial-data.ts`):** `defaults`/`initialized` → omite sin escribir y registra `Initial seed omitted…`; `partial`/`inconsistent` → registra error y aborta con exit ≠ 0 sin escribir. `cappedSampleCount` obtiene conteos 0/1/2 (2 = ≥2) de muestras `take:2`.
- **Validación aislada `validate-aud09-edge.sh` (ALL_PASS, PostgreSQL temp; no toca la demo):**
  - Base vacía: `db:migrate` ×2 exit 0 y 0 entidades; `seed-initial` exit 0 con mensaje de defaults, store=1/canal=1/key≥1, vínculo store→canal y key→canal válidos; segunda ejecución omite y snapshot por tabla idéntico.
  - Inconsistente (store duplicado): exit ≠ 0, mensaje `inconsistent`, snapshot idéntico (no escribe).
  - Parcial (región sin productos): exit ≠ 0, mensaje `partially initialized`, snapshot idéntico, sin productos ni canal duplicado.
  - Clon del dump: relaciones store→canal, key→canal y product→canal válidas; 40 pedidos; `db:migrate` ×2 con snapshot idéntico (no re-ejecuta seed); `seed-initial` omite (`initialized`) y snapshot idéntico; 60 productos y 40 pedidos conservados; `script_migrations` sin `initial-data-seed.js`.
- **Pruebas unitarias:** `initial-seed-state.test.ts` (clasificación empty/defaults/initialized/partial/inconsistent y conteo acotado).
- **Nota:** en un laboratorio vacío el catálogo comercial no lo crea `seed-initial` (omite por defaults); lo crean los seeds explícitos `seed-commerce-lab` + `seed-jovy-catalog` bajo perfil `seed`.

### I.2 AUD-10-R — Medios en Admin API (corregido en salida de API; datos persistidos pendientes de autorización)

- **Corrección:** nueva política `apps/backend/src/lib/jovy/media-url.ts` (sin acoplar backend→frontend) y middleware `apps/backend/src/api/middlewares/normalize-media-urls.ts` aplicado a `/admin/*` (después de `authorizeJovyAdmin`). Convierte URLs internas/antiguas (`10.110.110.19`, `backend`, `localhost`, loopback y rangos privados) con ruta `/static/` o `/uploads/` a rutas root-relative con `basePath` del backend (vacío en demo; `/api/medusa` en staging). Conserva CDN externas, `//host`, `data:`, `blob:`; es idempotente y no clona el payload si no hay cambios; si falla la normalización responde el payload original.
- **Evidencia API (`probe-admin-media.py`):** `/admin/products?limit=100` → 420 referencias de medios, 312 relativas locales, 108 externas intactas, 0 fugas con host interno, 86 URLs locales distintas responden 200; logos 6, galería 6, eventos 3; demás endpoints 0 fugas. `RESULT=ALL_PASS`.
- **Evidencia navegador (`verify-admin-media.mjs`, Playwright CLI):** Admin → Products, detalle de producto, Logos, Casa Jovy Galería, Marketing, Contenido, Novedades, Categorías: 0 imágenes rotas, 0 refs LAN, 0 `requestfailed` de medios, 0 respuestas 4xx/5xx de medios, 0 errores de consola. `ALL_PASS`. Storefront sigue 0 rotas y 0 refs LAN (`verify-media.mjs`).
- **Inventario exacto persistido (demo, solo lectura):** `product.thumbnail` 37, `image.url` 92, `order_line_item.thumbnail` 16, `cart_line_item.thumbnail` 45 = **190 filas**. Lista completa en `auditoria-lab/media-normalize-affected-2026-12-16.tsv` (fuera de Git). No se modificó la BD.
- **Script preparado:** `apps/backend/src/scripts/normalize-media-urls.ts` (`pnpm --dir apps/backend media:normalize`), dry-run por defecto; aplicar requiere `CONFIRM_NORMALIZE_MEDIA_URLS=normalize-media-urls` y snapshots históricos requieren además `NORMALIZE_MEDIA_SNAPSHOTS=1`. Validado sobre clon aislado (`validate-media-normalize.sh`, ALL_PASS): dry-run 190 cambios sin modificar; apply catálogo 129 (37+92) sin tocar snapshots; apply snapshots 61 (16+45); segunda aplicación 0 cambios; 40 pedidos, #39/#40 y vínculo store→canal intactos; 35 imágenes no-LAN/CDN sin cambios. Plan de rollback: restaurar el dump verificado de §I.3 (o re-ejecutar desde respaldo); el dry-run sobre la demo se ejecutó sin cambios.

### I.3 Respaldo persistente (verificado)

- Copia persistente fuera del repo en WSL: `/home/opdatos/jovy-backups/jovycandy_demo_2026-12-16.sql` (directorio `700`, archivo `600`, 5,416,638 B, SHA-256 `66040535c6eb49e0f75adcd2e587523c3f71830da9752342e43bf142140f3d97`); `/tmp/jovy-backups` se conserva sin borrar.
- `verify-backup-restore.sh` (ALL_PASS): restauración en PostgreSQL aislado exit 0; snapshot por tabla idéntico al de la base demo viva (todas las tablas, excluye `script_migrations`); 1 store, 1 canal, 2 keys, 2 regiones, 60 productos, 120 variantes, 60 clientes, 40 pedidos y #39/#40 `pending`.
- **Controles:** respaldo local con permisos restringidos; contiene datos sintéticos de demo. Si se usara con datos reales de clientes: cifrar en reposo, política de retención y acceso restringido; no subir a servicios externos.

### I.4 Flujo oficial Docker Compose (aislado `audit-flow`, ALL_PASS)

- `--profile seed up -d --no-build` sobre base vacía: one-shots `migrate`, `bootstrap-key`, `seed-initial`, `seed` exit 0; gateway/health 200, storefront `/es` 200, backend `/health/ready` 200; resultado 1 store, 1 canal, 2 keys, 1 región, 25 productos.
- `up -d` normal posterior: re-ejecuta los one-shots del perfil por defecto (`migrate`, `bootstrap-key`) de forma idempotente (snapshot de datos idéntico) y **no** re-ejecuta `seed-initial` ni `seed` (StartedAt/ID sin cambios).
- `up -d --force-recreate --no-deps backend storefront`: healthy y datos idénticos.
- One-shot fallido (migrate exit 1 simulado): un nuevo `up -d migrate` lo reinicia, completa exit 0 y el backend arranca; snapshot idéntico.
- Procedimiento documentado en `docs/proyecto/07-infraestructura-devops/OPERACION-DOCKER-WSL-LAN.md`. En la demo compartida persisten los one-shots inertes del incidente (`migrate` Exited 1, `seed`/`bootstrap-key` Created); no se eliminaron ni recrearon en esta ronda.

### I.5 Regresión y estado de AUD-02 / AUD-04

- **Typecheck:** backend y storefront OK. **Unitarias backend focalizadas:** 54/54 (log-redaction, media-url, initial-seed-state, media, order-access, security-policy).
- **Responsive E2E:** 1.ª corrida con fallo transitorio en `/es/checkout` a 320 px durante streaming del skeleton (`scrollWidth 336` vs `320`); 2.ª corrida **11 passed / 3 skipped / 0 failed**. No se reprodujo; storefront no se modificó en esta ronda (se registra como flake a vigilar).
- **`verify-ui2.mjs`:** catálogo 12, familia Rings 7, búsqueda 1, orden asc/desc distinto, ficha 3 variantes/precios, carrito añadir/eliminar, 0 errores de consola/página. **`verify-product-handle.sh`:** regiones 2, México MXN con 3 variantes y `calculated_price`, handle inexistente 200, sin región 400, región inválida 400, sin publishable key 400 (ALL_PASS).
- **Benchmark ficha (20 muestras, contenedores temporales, mismo backend):** previa 410 ms mediana / p95 516 / min 387 / max 670 → actual 347 ms / 379 / 331 / 385; llamadas backend 20→14, CMS 18→9, payload productos 191,422→17,579 B. `/es` y catálogo no concluyentes por varianza (home p95 272→306; catálogo p95 435→359). AUD-02 no revertido; AUD-04 re-sondeado en vivo: 0 apariciones de secretos sintéticos, `path`/`referrer` `[REDACTED]`, diagnóstico intacto y `X-Powered-By` ausente.
- **Salud demo:** gateway 200, backend ready 200, storefront 200; 4 contenedores healthy, 0 reinicios; backend sin errores recientes. Log del storefront muestra avisos preexistentes de `Date.now()` en prerender (fuera de alcance).

### I.6 Browse MCP

- No expuesto en este arnés (sin herramientas `browse`; `~/.config/opencode` solo contiene `agents`, sin relay/permisos de sitio para el MCP). Se respetó el máximo de intentos razonables; la evidencia de interfaz es Playwright CLI (complementaria). No se declara validación con Browse MCP.

### I.7 Archivos modificados en esta ronda (rama local, sin commit)

- Nuevos: `apps/backend/src/lib/jovy/initial-seed-state.ts`, `__tests__/initial-seed-state.test.ts`, `apps/backend/src/lib/jovy/media-url.ts`, `__tests__/media-url.test.ts`, `apps/backend/src/api/middlewares/normalize-media-urls.ts`, `apps/backend/src/scripts/normalize-media-urls.ts`.
- Modificados: `apps/backend/src/scripts/seed-initial-data.ts`, `apps/backend/src/api/middlewares.ts`, `apps/backend/package.json` (`media:normalize`), `docs/proyecto/08-pruebas-calidad/AUDITORIA-LAB-2026-12-15.md`, `docs/proyecto/11-seguimiento/HALLAZGOS-JOVYPROJECTS-2026-12-15.md`, `docs/proyecto/07-infraestructura-devops/OPERACION-DOCKER-WSL-LAN.md`.
- Arneses fuera de Git en `auditoria-lab/`: `validate-aud09-edge.sh`, `validate-media-normalize.sh`, `verify-backup-restore.sh`, `validate-compose-flow.sh`, `probe-admin-media.py`, `verify-admin-media.mjs`, `verify-product-handle.sh`, `media-lan-inventory.sql`, `media-normalize-affected-2026-12-16.tsv`, ajustes de `BASE` en `probe-aud04*.sh`.
- No se tocaron: datos de la demo, pedidos #39/#40, volúmenes, configuración operativa, secretos, archivos de Obsidian ni `.env`.

### I.8 Riesgos restantes

- AUD-01 LAN/portproxy (requiere elevación Windows/WSL); validación LAN no declarada.
- AUD-10 datos persistidos: la API ya normaliza en salida; la limpieza definitiva en PostgreSQL queda preparada y probada en clon, pendiente de autorización.
- Residuos one-shot del incidente en demo compartida sin tocar; evaluar antes de limpiar.
- AUD-03 logs con byte NUL, AUD-05 poda de caché Docker (autorización), AUD-06 rutas vacías, AUD-07 pesos, P3-12 cabeceras, flake transitorio responsive 320 px en `/es/checkout`, avisos `Date.now()` del storefront, caché editorial Nivel 2 no aplicado, accesibilidad manual y validación visual con Browse MCP pendientes.
- Sin commit, push ni despliegues de producción; dictamen NO-GO para producción se mantiene.

## J. Cierre de integración y baseline reproducible (2026-12-16, sin commit)

**Estado Git:** rama `fix/aud02-aud04`, HEAD `2f08563` (sobre `origin/dev` en `ba5618a`; commits de auditoría `9073e9d` + `2f08563`). Diff candidato frente a `origin/dev`: **26 archivos versionados** (18 en `apps/`, `compose.yaml`, `deploy/staging/compose.yaml`, `scripts/bootstrap-dev.ps1` y 5 documentos); 5 de ellos con ajustes de cierre sin commit (`compose.yaml`, `OPERACION-DOCKER-WSL-LAN.md`, `AUDITORIA-LAB-2026-12-15.md`, `HALLAZGOS-JOVYPROJECTS-2026-12-15.md`, `docs/110-DOCKER-PRESENTACION-LOCAL.md`). Archivos ajenos de Obsidian excluidos (`docs/.obsidian/*`). Sin `.env`, `.sql`, respaldos, claves ni binarios entre los candidatos.

### J.1 Reproducibilidad desde árbol actual (proyecto aislado `audit-baseline`)

- `auditoria-lab/validate-baseline.sh` construyó backend (`sha256:5337be5b5eec…`) y storefront (`sha256:6d1dae602107…`) desde el árbol actual y ejecutó el flujo completo; **ALL_PASS**:
  - Primer arranque con `--profile seed`: `migrate`, `bootstrap-key`, `seed-initial`, `seed` exit 0; `gateway /health` 200, `/es` 200, `/health/ready` 200; **1 store, 1 canal, 1 región, 25 productos, 59 variantes, 61 precios, 6 categorías**; vínculo store→canal correcto; `initial-data-seed.js` ausente en `script_migrations`; Store API responde producto `jovy-ositos-surtidos` con 3 variantes y precios calculados.
  - Arranque normal posterior: `migrate`/`bootstrap-key` exit 0 idempotentes; `seed-initial`/`seed` del perfil no se re-ejecutan (ID/StartedAt sin cambios); snapshot por tabla idéntico.
  - Recreación de backend y storefront (`--force-recreate --no-deps`): health 200, snapshot idéntico y seeds no re-ejecutados.
- **Carrera detectada y corregida en `compose.yaml`:** al construir desde cero, `bootstrap-key`, `seed-initial` y `backend` arrancaban en paralelo tras `migrate`; cada proceso Medusa ejecuta `createDefaultsWorkflow` y la carrera creó **2 stores y 2 canales**, provocando aborto de `seed-initial` y fallo de seeds. Se añadió dependencia `bootstrap-key: service_completed_successfully` a `seed-initial`, `backend` y `superadmin`, serializando el primer arranque antes de levantar otros procesos Medusa. Re-ejecutada la baseline desde árbol actual: **ALL_PASS** sin duplicados. `OPERACION-DOCKER-WSL-LAN.md` refleja el orden resultante.

### J.2 Seguridad y regresión

- **Unitarias focalizadas backend:** 8 suites / **63/63** (log-redaction, media-url, initial-seed-state, media, order-access, security-policy, payment-integrity, cart-channel-transition). **Typecheck backend y storefront:** OK. **Build desde árbol:** OK (backend + storefront).
- **AUD-04/AUD-10/AUD-09:** redacción de logs, normalización de medios y casos límite de inicialización cubiertos por las suites; `validate-aud09-edge.sh` (casos vacía/defaults/parcial/inconsistente/clon) quedó validada en la ronda previa; sin cambios de código desde `2f08563`; el rerun de cierre en PostgreSQL temporal se interrumpió por bloqueo de disco del host (ver J.4).
- **Responsive:** misma commit de storefront sin cambios; evidencia de esta sesión: una corrida con fallo transitorio en `/es/checkout` a 320 px durante skeleton de cabecera (`scrollWidth 336` vs `320`) y la siguiente **11 passed / 3 skipped / 0 failed** (3 casos CMS autenticados omitidos sin credenciales exportadas; login Admin 3/3). La comprobación focalizada de `/es/checkout` a 320 px queda en el plan de la próxima auditoría.
- **Integridad de backup/demo:** respaldo persistente verificado en ronda previa (restauración idéntica a la demo viva; 60 productos/120 variantes/40 pedidos; #39/#40 `pending`). No se tocaron volúmenes ni datos de la base compartida.

### J.3 AUD-10-R — confirmación y decisión separada

- Se mantiene la normalización en la salida de la API Admin (`media-url.ts` + middleware); **no se ejecutó** el script de modificación de PostgreSQL: siguen **190 filas** con host LAN persistido (37 `product.thumbnail` + 92 `image.url` + 16 `order_line_item.thumbnail` + 45 `cart_line_item.thumbnail`).
- Decisión propuesta (separada, pendiente de autorización): **fase catálogo = 129 referencias** (`product.thumbnail` 37 + `image.url` 92) con `CONFIRM_NORMALIZE_MEDIA_URLS=normalize-media-urls` y **sin** `NORMALIZE_MEDIA_SNAPSHOTS`; **preservar inicialmente las 61 referencias históricas** de `cart_line_item`/`order_line_item` hasta aprobación explícita. Respaldo verificado previo como rollback; aplicar solo en ventana autorizada.

### J.4 Bloqueo de infraestructura al cierre

- Tras el build completo de baseline, la unidad `C:` del host alcanzó **0 bytes disponibles** (`238 GB` usados; 207 MB libres al final) y WSL/Debian empezó a devolver errores de E/S (`/usr/bin/*: Input/output error`, segfaults de binarios) y el gateway de la demo `502`. Por regla de antibucle se detuvieron los intentos de re-ejecución con Docker/WSL en lugar de reiniciar la distro o podar Docker sin autorización. No se modificaron volúmenes ni la base; el bloqueo impidió re-ejecutar en esta pasada la suite responsive y la comprobación focalizada 320 px. El respaldo persistente y los datos de la demo permanecen en la distro WSL y requieren liberar espacio en Windows/compactar Docker con autorización antes del siguiente ciclo.

### J.5 Plan de próxima auditoría (focalizado, no ejecutado)

1. **Recuperar OpenCode Browse MCP:** revisar servidor MCP/relay, extensión en Brave, conexión y permisos de sitio para `http://localhost:8080`; abrir pestañas y validar DOM/consola/red reales; si sigue ausente, documentar cobertura bloqueada.
2. **Acceso LAN (AUD-01):** confirmar IP actual de WSL/host, regla `portproxy`, listener y firewall; preparar comandos elevados mínimos; validar `/health/ready` desde otro dispositivo; no exponer a Internet.
3. **Checkout responsive 320 px:** reproducir `/es/checkout` a 320 px con espera de hidratación/streaming, identificar si el desborde viene del skeleton de cabecera (`jovy-skeleton`), corregir si procede con prueba de regresión y repetir suite completa con credenciales Admin.
4. **Warnings `Date.now()` de prerender:** localizar usos en catálogo/ficha bajo Next 16 `cacheComponents`, sustituir por valores deterministas o estrategia compatible y verificar build sin warnings conservando contenido.
5. **Core Web Vitals reales:** medir LCP, CLS, INP, TTFB en navegador real (frío/caliente, móvil/escritorio) con interacciones representativas; no extrapolar de laboratorio a usuarios productivos.
6. **Accesibilidad:** navegación manual con teclado (foco, orden Tab, modales/menú, skip links), contraste y movimiento reducido, complementada con axe/Lighthouse Accessibility sin declarar conformidad solo por herramientas.

- **Pendiente de autorización:** liberar espacio/poda Docker (AUD-05) para recuperar WSL; commit/push de los cambios de cierre (`compose.yaml` + docs); aplicar normalización de 129 referencias de catálogo (y decidir aparte 61 históricas); limpiar one-shots residuales de la demo compartida; reconstruir la demo compartida desde Git con la nueva imagen; PR/merge a `dev`; elevación portproxy LAN.

## K. Auditoría focalizada y normalización aplicada (2026-12-17)

**Estado Git:** rama `fix/aud02-aud04`, commits `9073e9d`, `2f08563`, `d2b76f1` (PR [#1](https://github.com/opdatos-del/jovycandy-store/pull/1) abierto contra `dev`); cambios de Fase 3 pendientes de commit al redactar esta sección.

### K.1 Recuperación del entorno (Fase 0)

- `C:` pasó de 0 bytes reales libres a **40,2 GB libres**: poda controlada de build cache (`30,26 GB`) e imágenes colgantes; VHDX de Debian compactado de `68,5 GB` a `32,3 GB` (`wsl --manage Debian --compact`). Sin tocar volúmenes ni `down -v`.
- WSL/Docker sanos sin errores E/S; demo healthy con `/health`, `/health/ready` y `/es` = 200; base 1 store, 1 canal, 2 keys, 2 regiones, 60 productos, 120 variantes, 40 pedidos; #39/#40 `pending`; backup 16-dic con SHA-256 intacto.
- One-shots residuales del incidente eliminados y rehechos por Compose: `migrate` exit 0, `bootstrap-key` exit 0; sin `seed-1` residual; contenedores/red temporales de auditoría limpiados.

### K.2 AUD-10-R aplicado solo a catálogo

- Respaldo fresco previo: `/home/opdatos/jovy-backups/jovycandy_demo_2026-12-17.sql` (5,417,789 B, SHA-256 `2a2d8561a5b77a7f6af4d813eebe34bb2c8678d6191ced83112f333ec31ac1e5`), restauración aislada idéntica a la demo viva (`verify-backup-restore.sh` ALL_PASS).
- Dry-run sobre demo: 190 cambios totales. Aplicado solo catálogo (`CONFIRM_NORMALIZE_MEDIA_URLS=normalize-media-urls`, sin snapshots): **37 product.thumbnail + 92 image.url = 129 filas** normalizadas a `/static/...`.
- Resultado: 0 filas LAN en `product.thumbnail`/`image.url`; **61 históricas preservadas** (16 `order_line_item.thumbnail` + 45 `cart_line_item.thumbnail`); 35 URLs no-LAN/CDN intactas; 60 productos, 120 variantes, 40 pedidos y #39/#40 intactos.
- Evidencia: `probe-admin-media.py` ALL_PASS; `verify-admin-media.mjs` ALL_PASS; `verify-media.mjs` 0 imágenes rotas y 0 refs LAN.

### K.3 Browse MCP / runtime real

- `browse.exe 0.4.0` configurado en `~/.config/opencode/opencode.json` (`mcp.browse`) y con agentes OpenCode; el relay `http://127.0.0.1:19988` arrancó on-demand y la extensión respondió. Las herramientas MCP nativas no aparecen como tools de este arnés; se validó con el mismo runtime vía CLI `browse` sobre el navegador real.
- Evidencia: `navigate` a `/es` y ficha 200 con título; `snapshot` de home; `eval` en ficha (27 imágenes, 0 rotas, 31 botones, h1 correcto); `emulate` 320 + `navigate /es/checkout` final 320/320; captura de consola 0 errores; red XHR/Fetch: 8 intercambios, todos 200, 0 fallos.

### K.4 Checkout 320 px (AUD-11)

- Causa: `apps/storefront/src/app/[locale]/checkout/loading.tsx` usaba `Skeleton width={320}` dentro de contenedor con `px-4` (16 px); en 320 px el borde derecho queda en 336 (16 px de overflow) durante el streaming.
- Corrección: `width="min(320px, 100%)"` y test de regresión E2E en `e2e/responsive.spec.ts` que muestrea el streaming solo con CSS y `<main>` aplicados.
- Evidencia: antes 16 px en 2/3 corridas; tras fix 3/3 con 0 overflow aun con skeleton visible; suite responsive completa **15/15** (incluye Admin autenticado).

### K.5 Warnings `Date.now()` de prerender (AUD-12)

- Causa: TTL de `mexicoRegionCache` en `apps/storefront/src/lib/medusa/store.ts` usado durante prerender de catálogo/ficha.
- Corrección: reloj monótono `performance.now()` para el TTL del caché de región.
- Evidencia: build de storefront con `0` apariciones de `Date.now`; logs de runtime `0`; typecheck storefront OK; contenido y precios sin cambios.

### K.6 Core Web Vitals de laboratorio (Chrome real, 2026-12-17)

| Ruta | Escritorio 1440: TTFB / LCP / CLS | Móvil 390: TTFB / LCP / CLS | Evento máx (proxy laboratorio) |
|---|---|---|---|
| `/es` | 75 ms / 916 ms / 0 | 26 ms / 520 ms / 0 | — |
| `/es/catalogo` | 45 ms / 2 608 ms / **0.1303** | 16 ms / 1 820 ms / **0.1819** | — |
| `/es/productos/jovy-ositos-surtidos` | 27 ms / 1 828 ms / 0 | 13 ms / 1 780 ms / 0 | 16 ms (20 eventos; clic variante) |
| `/es/carrito` | 49 ms / 348 ms / 0.0173 | 17 ms / 188 ms / 0 | — |

- **Hallazgo abierto (AUD-13):** CLS del catálogo por encima de 0.1 en la medición inicial; fuente principal medida: `footer.app-footer` (0.09 escritorio) al desaparecer el fallback de carga. Requiere revisar dimensiones/espacio reservado de fuentes e imágenes/carga de catálogo antes de optimizar. No son métricas de campo ni INP real de usuarios; `maxEvent` es proxy de laboratorio.
- **Corrección posterior del CLS inicial:** `CatalogLoading` amplió el skeleton a 15 tarjetas y reserva `min-h-[calc(100svh+4rem)]` para que el footer quede fuera del viewport durante el streaming. Re-medición (`measure-cls-detail.mjs`): CLS **0** en 4/4 (escritorio y móvil). `measure-cwv.mjs` tras interacción programática (`selectOption`) muestra 0.0402 escritorio / 0.1819 móvil, atribuible al cambio de resultados sin marca de `hadRecentInput` del script; pendiente validar con interacción de usuario real en la próxima iteración.

### K.7 Accesibilidad (AUD-14)

- axe-core en 5 rutas × 2 viewports: única violación `landmark-unique` moderada en `/es/catalogo` (etiqueta repetida entre `.catalog-shop` y `.catalog-results`). Corregido `aria-label` de `.catalog-shop` a `catalogBreadcrumb`; re-ejecución: **0 violaciones** en las 10 combinaciones (40–49 checks pasados, 1 incomplete por ruta que requiere revisión manual).
- **Revisión manual de incomplete (`a11y-incomplete.mjs`):** todos los incomplete son `color-contrast` por fondos con gradiente/imágenes. Cálculo manual: blanco sobre footer `#00AFAA` = **2.72:1** (insuficiente para texto normal AA); blanco sobre `--color-jovy-teal-deep #007f7b` = **4.86:1**; azul `#0d3b6e` sobre blanco/crema ≈ 10.95:1. Se registra **AUD-15** abierto (requiere decisión de diseño: usar teal profundo o texto oscuro en footer y revisar secciones home con fondo `#00AFAA`).
- Teclado: primer Tab enfoca «Saltar al contenido» con outline visible; Enter en `/es`, `/es/catalogo` y ficha lleva a `#contenido` con foco en `main`; orden de Tab coherente; menú móvil abre con teclado y cierra con Escape. No se declara conformidad WCAG completa.

### K.8 Acceso LAN (AUD-01)

- Host `10.110.110.19`; WSL `172.18.118.109`; Windows alcanza `http://172.18.118.109:8080/health/ready` = 200. La regla `portproxy` existe (`10.110.110.19:8080 → 172.18.118.109:8080`), `iphlpsvc` está Running, pero **no hay listener en `10.110.110.19:8080`** (solo `127.0.0.1:8080` de `wslrelay`) y no hay regla de firewall JovyCandy; `Test-NetConnection` = False.
- Comandos mínimos preparados para consola elevada: `netsh interface portproxy delete/add v4tov4` con la IP actual de WSL, `Restart-Service iphlpsvc`, `New-NetFirewallRule -DisplayName "JovyCandy Demo 8080" ... -Profile Private,Domain` y validación desde otro dispositivo. No se ejecutaron por requerir elevación.

### K.9 Archivos de Fase 3

- `apps/storefront/src/app/[locale]/checkout/loading.tsx`, `apps/storefront/src/features/catalog/catalog-page.tsx`, `apps/storefront/src/features/catalog/catalog-loading.tsx`, `apps/storefront/src/lib/medusa/store.ts`, `apps/storefront/e2e/responsive.spec.ts`.
- Arneses fuera de Git: `verify-checkout-320.mjs`, `measure-cwv.mjs`, `measure-cls-sources.mjs`, `a11y-audit.mjs`, `verify-skip-link.mjs`, `probe-lan.ps1`, `probe-lan2.ps1`, `run-responsive.sh`, ajustes de `validate-aud09-edge.sh`/`verify-backup-restore.sh`.
- **Comandos elevados preparados en `auditoria-lab/fix-lan-elevated.ps1`** (selecciona IP LAN/WSL actuales, recrea regla, reinicia `iphlpsvc`, crea regla firewall y verifica listener). La sesión actual no es administrador (`IsInRole Administrator` = False); no se ejecutó.
- Pendientes: AUD-01 elevación, AUD-15 contraste footer/secciones teal (decisión de diseño), interacción real en CWV tras fix de CLS, exposición nativa MCP de browse en el arnés, 61 snapshots históricos de medios.

## L. Cierre de CI del PR #1 (2026-12-17)

**Estado Git:** rama `fix/aud02-aud04` publicada en `origin`; HEAD `f66df8c` (secuencia sobre `origin/dev` en `ba5618a`: `9073e9d`, `2f08563`, `d2b76f1`, `3422c8c`, `fd90b5a`, `276b903`, `f66df8c`). PR [#1](https://github.com/opdatos-del/jovycandy-store/pull/1) contra `dev`: **CI 5/5 en verde** (Tipos Medusa y build, Tipos/lint/unitarias, Integración de módulos, Integración HTTP, Secretos y dependencias). Archivos ajenos de Obsidian excluidos; sin cambios en datos, volúmenes ni secretos.

### L.1 Fallos de CI corregidos

1. **Unitaria `src/api/__tests__/middlewares.test.ts`:** esperaba 2 middlewares en `/admin/*`; el orden real es `[authorizeJovyAdmin, normalizeMediaUrls, notifyContentChange]`. Test actualizado a longitud 3 y orden explícito (guard primero, normalización antes del observer), más comprobación del middleware de medios en `/store/*`.
2. **Integración HTTP `events-media.spec.ts`:** el Admin API ya normalizaba URLs internas a rutas root-relative mientras `/store/*` devolvía absolutas con host del backend. Se aplicó `normalizeMediaUrls` también a `/store/*` en `apps/backend/src/api/middlewares.ts`, unificando la política de salida Admin/Store; el spec de integración pasa sin cambios y la suite HTTP completa queda verde.
3. **Scripts E2E `cms-publication.test.cjs`:** expectativas obsoletas con `https://medusa.example/uploads/...` tras delegar `client.ts` en `publicMediaUrl`; el stub del test es identidad y las expectativas ahora son rutas relativas (`/uploads/...`), coherentes con el gateway same-origin del laboratorio. `pnpm --dir apps/storefront test:scripts`: 18/18.

### L.2 Validación local

- `pnpm --dir apps/backend test:unit src/api/__tests__/middlewares.test.ts src/lib/jovy/__tests__/media-url.test.ts`: 2 suites, 22/22.
- `pnpm --dir apps/backend typecheck`: OK.
- `pnpm --dir apps/storefront test:scripts`: 18/18.
- CI del PR #1 (run de `f66df8c`): 5/5 jobs verdes.

### L.3 Archivos modificados en este cierre

- `apps/backend/src/api/middlewares.ts` (middleware de medios en `/store/*`).
- `apps/backend/src/api/__tests__/middlewares.test.ts` (orden Admin y cobertura de `/store/*`).
- `apps/storefront/scripts/cms-publication.test.cjs` (expectativas relativas de medios).
- `docs/proyecto/08-pruebas-calidad/AUDITORIA-LAB-2026-12-15.md`, `docs/proyecto/11-seguimiento/HALLAZGOS-JOVYPROJECTS-2026-12-15.md`.

### L.4 Riesgos y límites que permanecen

- **NO-GO de producción** se mantiene; alcance exclusivamente B2C y laboratorio.
- AUD-01 LAN/portproxy: pendiente de ejecutar `auditoria-lab/fix-lan-elevated.ps1` en consola elevada; validación LAN no declarada.
- AUD-15 contraste footer/secciones `#00AFAA`: corregido en `b1f392a` (footer y textos teal); validación visual/axe pendiente sobre imagen reconstruida.
- AUD-10-R: aplicación en PostgreSQL limitada al catálogo (129 filas); 61 referencias históricas en snapshots de carrito/pedido siguen pendientes de aprobación explícita.
- CWV de campo e INP real: los datos son de laboratorio; la interacción real post-fix de CLS y la exposición nativa de herramientas MCP Browse quedan para la próxima iteración.
- AUD-03, AUD-06, AUD-07 y residual de AUD-05 (10,7 GB de build cache) sin cambios.
- Exposición nativa de Browse MCP en el arnés y validación visual con interacción de usuario en navegador real siguen como pendientes de la próxima auditoría focalizada (el runtime `browse` se usó vía CLI sobre navegador real).

## M. Cierre AUD-15 — contraste de texto (2026-12-17)

**Commit:** `b1f392a` · rama `fix/aud02-aud04`.

- **Causa:** textos pequeños sobre teal brillante no alcanzaban AA: blanco sobre footer `#00AFAA` = 2.72:1, eyebrow teal `#00afaa` sobre `#fffaf0` = 2.62:1 y `text-jovy-teal` sobre `bg-jovy-ink #0d3b6e` = 4.13:1.
- **Cambio:** footer a `#007F7B` (blanco 4.86:1); `contact-dialog` success eyebrow a `text-jovy-teal-deep` (4.67:1 sobre `#fffaf0`); `account-shell` eyebrow sobre navy a `text-jovy-teal-soft` (10.44:1). El resto de usos de `#00AFAA` son tokens/acentos decorativos (oleada, puntos, fondo de hero, iconos `aria-hidden`) sin texto encima.
- **Validación:** cálculo WCAG con la fórmula de luminancia y `pnpm --filter storefront typecheck` OK. Pendiente medición axe/visual sobre build/demo reconstruida (la demo compartida conserva imagen previa sin autorización para reconstruirla).
- **NO-GO de producción se mantiene**; alcance exclusivamente B2C/laboratorio.
