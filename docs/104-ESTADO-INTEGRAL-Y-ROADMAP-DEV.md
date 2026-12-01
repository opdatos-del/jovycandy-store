# Estado integral y hoja de ruta DEV

**Corte:** 2026-11-30. **Estado:** EN IMPLEMENTACIÓN; no equivale a aceptación integral.

## Fuente de verdad y alcance

Medusa v2 es autoridad de productos, variantes, categorías comerciales, colecciones, precios, inventario, carrito, pedidos, clientes y pagos. Next.js 16 sirve storefront y BFF; módulos `jovy-*` aportan contenido y espacio de cliente. La importación de `docs/90-MIGRACION-CATALOGO-LEGACY.md` es histórica, manual y aditiva: `import:legacy:preview` no escribe; `import:legacy:apply` requiere decisión explícita y no se ejecuta al arrancar. Productos creados desde Admin no dependen del manifiesto ni de ficha editorial. El identificador `jovy-mx-` permanece en datos históricos y assets Rings, no como filtro de visibilidad.

`docs/00-PLAN-MAESTRO.md` y `docs/12-ESTADO-DESARROLLO.md` describen primera entrega, **no** estado actual: sus frases «comercio/E2E no iniciado» quedaron superadas por `docs/65`, `67`, `69`, `78`, `79`, `90`, `96`–`103`. `docs/100`–`103` conservan evidencia de incrementos anteriores; sus leyendas «sin commit» ya no describen Git en este corte. Los resultados históricos de laboratorio no son una ejecución de pruebas en esta rama DEV.

## Git y flujo pequeño de integración

Verificación actual: rama `dev`, HEAD y `origin/dev` en `677a1cd47682b439f4bd021caa68f427e4463fcb`; `main` no fue modificada. El árbol tiene cambios locales preexistentes en `.gitignore` y `opencode.json`; se preservaron y no se incluyeron en este trabajo. No se hizo commit ni push.

Para trabajo posterior: partir de `dev` actualizado, crear `feat/*`, `fix/*` o `refactor/*`; mantener cambio acotado, adjuntar reproducción, evidencia antes/después cuando sea visual y resultados de pruebas relevantes. Integrar solo después de revisar diff, secretos, regresiones P0/P1 y controles de CI. Recuperación: identificar commit sano y preparar reversión explícita revisada, sin `reset --hard` sobre trabajo compartido. CI `.github/workflows/ci.yml` ya ejecutó el run `46439665164` para este SHA; todos sus jobs terminaron con éxito. No promover a `main`.

```powershell
git switch dev
git switch -c fix/descripcion-corta
# Tras editar: revisar git diff, ejecutar checks pertinentes y comprobar git status.
# Solicitar autorización antes de commit, push o integración.
```

Para cambios comerciales, ejecutar unitarias, integración aislada y E2E del recorrido afectado además de typecheck/build; para UI, comparar viewport/estado antes-después y validar accesibilidad. Fallo de gate o hallazgo P0/P1 implica no integrar hasta reproducir, corregir y volver a probar. Un rollback de código no revierte migraciones ni pagos: evaluar datos y compatibilidad antes de preparar una reversión.

## Entornos y operación segura

| Entorno | Propósito | Límite |
| --- | --- | --- |
| DEV persistente | Navegación, edición desde Admin y demostraciones | No ejecutar pruebas que consuman stock o creen pedidos |
| E2E efímero | Mutaciones de catálogo, clientes, pedidos e inventario | Usar launcher PostgreSQL efímero con identidad verificada; actualmente depende de PostgreSQL 18 en Windows |
| Stripe sandbox | Pago conectado de prueba | Base aislada y credenciales **nuevas** `*_test_*`; habilitación y rotación autorizadas |

Requisitos: Node `>=22.23.4 <25`, pnpm `>=11.17.0 <12`, PostgreSQL local, `.env` privados basados en `apps/backend/.env.example` y `apps/storefront/.env.example`. Seguir `docs/02-CONFIGURACION-LOCAL.md` para instalar, crear base autorizada, migrar, crear usuario Admin y arrancar; verificar `http://localhost:9000/health`, `/app` y `http://localhost:3000`. Nunca copiar secretos o bases históricas.

Bootstrap local reproducible:

```powershell
# Verificación sin escrituras
powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1 -CheckOnly

# Migraciones + infraestructura + preview histórico + Rings + chequeo
powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1

# Solo si se necesita crear el catálogo histórico ausente
powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1 -ApplyLegacy
```

El wrapper reutiliza los scripts existentes (`db:migrate`, `seed:commerce`, `import:legacy:preview`, `seed:card-hover`) y termina con `pnpm --dir apps/backend bootstrap:check`. Sin `-ApplyLegacy` no crea productos históricos; `-SkipRings` omite los assets visuales; nunca repone stock. Exige Node/pnpm, `.env` locales, `DEPLOYMENT_ENV=development` y PostgreSQL loopback, y no imprime contraseñas. `bootstrap:check` es read-only y comprueba base, tienda, MXN, región MX, canal, ubicación, envíos, proveedor de pago, productos, variantes, inventario, familias, fichas y Rings. En una base nueva sin catálogo, el chequeo final falla en `published-products` hasta ejecutar `-ApplyLegacy` o crear productos desde Admin.

Admin crea y publica productos comerciales; verificar canal, región/precio MXN, inventario/ubicación, shipping profile, categoría/colección e imágenes en ficha Store. Para compra manual de laboratorio, usar exclusivamente proveedor `pp_system_default` en región aislada y comprobar pedido/stock desde Admin. E2E de campañas `pnpm --dir apps/storefront test:e2e:campaign` crea cluster propio y guarda evidencia de ejecución; no usar contra DEV persistente. Unitarias: `pnpm --dir apps/backend test:unit`; integración CI: `test:integration:modules` y `test:integration:http` con servicio PostgreSQL CI; launcher local: variantes `:ephemeral` del backend. Scripts: `pnpm --dir apps/storefront test:scripts`. Revisar logs de Medusa, Next y trazas Playwright del **run actual** antes de atribuir fallos a producto o entorno.

Stripe: `capture: false`; `docs/96` y `docs/97` detallan configuración y escenarios. Claves anteriores consideradas comprometidas: no reutilizar. Sin credenciales rotadas ni autorización, solo pruebas offline; no representar mocks como pagos conectados ni cancelar autorizaciones inciertas. El caso autorización sin pedido requiere conciliación Medusa/Stripe antes de reintento.

## Diagnóstico y orden

| Área | Evidencia del repositorio | Estado y siguiente verificación |
| --- | --- | --- |
| Bootstrap DEV | `scripts/bootstrap-dev.ps1`, `bootstrap:check`; migraciones y seeds existentes | IMPLEMENTADO y verificado en lectura; segunda ejecución detectó y corrigió dos defectos de idempotencia; duplicados de envío previos requieren limpieza autorizada |
| Catálogo/Admin | Importador legacy, Medusa Admin, Store API; `docs/90` y pruebas `legacy-import*` | IMPLEMENTADO; validar alta/edición/publicación desde Admin hasta checkout en E2E aislado |
| Carrito/promos/checkout/cuenta | BFF y componentes; `docs/67`, `69`, `79`, `97`, `101`–`103`; campaña aislada **14/14** | IMPLEMENTADO y validado en navegador para invitado, promociones, total cero, compra autenticada y aislamiento de cuenta; falta Admin UI E2E y regresión ampliada |
| Inventario/reposición | Migraciones `jovy-customer-space` de 27/28 nov, job y API de suscripción; `docs/78`, `102`, `103` | IMPLEMENTADO; vínculo SKU→inventory item y liberación de reserva requieren mayor cobertura |
| Stripe | Provider Medusa, Payment Element y contrato offline; `docs/96`–`97` | BLOQUEADO para nueva validación conectada hasta rotación/autorización |
| UX y rendimiento | Auditoría previa `docs/100`, mediciones DEV en `docs/103` | PENDIENTE nueva auditoría real, 375–1920 px/zoom, métricas de build representativo; no extrapolar mediciones dev |
| Escala de catálogo | `GET /store/jovy/products` lee hasta 1.000 publicados y filtra por canal en memoria; `catalog-page.tsx` pagina/filtra localmente | PENDIENTE medición 35/100/500/>1.000 en datos aislados; no prometer visibilidad completa por encima de 1.000 |
| Layout/CMS | `[locale]/layout.tsx` espera `getHomeContent`, que consulta siete recursos CMS en paralelo, incluso en rutas de cuenta | Riesgo potencial de latencia; medir antes de separar datos o cambiar caché |
| Recuperación de cuenta/correo | `docs/69`, `100` | PENDIENTE diseño y proveedor de correo sandbox autorizado |
| CI | Run `46439665164`, SHA `677a1cd47682b439f4bd021caa68f427e4463fcb` | VALIDADO: los cinco jobs terminaron `success` (build/tipos, secretos/dependencias, módulos, HTTP, tipos/lint/unitarias). E2E navegador/axe no forman parte de ese run |

**Secuencia:** cerrar reproducibilidad e identidad de laboratorio → E2E Admin/API→catálogo→compra→pedido→reposición → consistencia Stripe offline/conectada autorizada → auditoría UX real y corrección P0/P1 → medición/rendimiento y escala → cuenta/recuperación → regresión/CI/aceptación. `docs/105-MATRIZ-E2E-Y-ACEPTACION-DEV.md` registra cobertura y `docs/106-AUDITORIA-Y-OPTIMIZACION-UX-DEV.md` separa evidencia histórica de auditoría nueva. Sin producción, staging remoto, inventario o precios comerciales.

## Validaciones previas documentadas

- Node `v24.16.0`, pnpm `11.17.0`.
- Backend `test:unit`: 54 suites, **498/498**.
- Backend `test:integration:launcher`: **12/12** guardas de aislamiento.
- Storefront `test:scripts`: **9/9** contratos y limpieza.
- Typecheck backend/storefront: correctos. Builds backend/storefront: correctos. Lint durante build backend: 0 errores, 43 advertencias (incluidas dos de artefacto ignorado de pruebas); lint storefront: 0 errores, 35 advertencias de imágenes/hooks. Warnings no equivalen a fallo de compilación.
- Backend `test:integration:http:ephemeral integration-tests/http/commerce-operations.spec.ts`: **20/20**, cluster `1f1b81ca-931d-4235-b59a-e40b8d13983d` detenido y directorio eliminado. El runner imprimió repetidamente `Connection Error: Connection ended unexpectedly` de Knex entre pruebas, sin fallo de aserciones; investigar si afecta latencia antes de asociarlo con E2E.
- Storefront `test:e2e:campaign`: **14/14 PASS**, ejecución final `439fcc32-92d4-4649-9ba0-dfa099a02182`; Playwright y limpieza verificados, directorio eliminado. La ejecución `5d23f62c-0353-4661-9d5a-c95fdd6bc9b1` también pasó antes de generalizar el reintento de lecturas; `5dabdaed-9f62-4c6e-9a3e-57b310061678` falló en el GET de pago por el mismo transporte y motivó la mitigación final.
- `bootstrap:check` read-only sobre DEV: **OK** (60 productos publicados, 120 variantes, 61 niveles, 39 familias, 63 fichas, Rings `jovy-gummies`).
- `scripts/bootstrap-dev.ps1 -CheckOnly`: **OK**, sin migraciones ni seeds.
- Bootstrap completo sobre DEV (segunda ejecución) detectó y corrigió dos defectos de idempotencia en `seed-commerce-lab.ts`: la región fiscal se buscaba como `MX` cuando Medusa guarda `mx`; las opciones de envío se filtraban por un `service_zone_id` no soportado y se duplicaban. La tercera ejecución no creó opciones nuevas y el chequeo siguió `ok: true`. Quedan **7 opciones de envío, con dos nombres duplicados** creados por la ejecución defectuosa; el chequeo lo reporta como advertencia `shipping-options-unique`. No se borraron datos sin autorización.
- `git diff --check`: sin errores de whitespace (advertencia de Git por conversión LF/CRLF).

## Pendientes de datos en DEV

Dos opciones de envío (`Envío estándar` y `Envío express`) quedaron duplicadas por la ejecución defectuosa del seed antes de corregirlo. El seed actual ya no crea más y el chequeo las reporta como advertencia `shipping-options-unique`. No se eliminaron sin autorización; la limpieza debe hacerse desde Admin conservando la opción más antigua y verificando que el checkout muestre una sola de cada una.

### P1 de finalización: causa y corrección

Dos corridas previas fallaron al final del caso de carrito con total cero (`08e0a5a9…` y `93169dbe…`). En la segunda, el `POST /api/checkout/complete` devolvió 503 a los 8 s, pero la base efímera conservada mostró:

- carrito intacto, sin completar, con sus dos promociones y sin payment collection;
- **solo dos** ejecuciones `complete-cart`, ambas `done`, para pedidos anteriores;
- **ninguna** ejecución de workflow para el carrito de total cero y **ningún** vínculo `order_cart`;
- sin locks retenidos.

Ejecutar el workflow nativo sobre ese mismo carrito en la base efímera completó en **608 ms** y creó el pedido. El fallo era de transporte: el `POST` del BFF no llegaba a Medusa y el timeout de 8 s lo convertía en error. Corrección en `apps/storefront/src/lib/medusa/store.ts`: finalización con timeout de 12 s y un reintento (Medusa devuelve el mismo pedido para el mismo carrito); promociones con reconciliación tras timeout (se relee el carrito y solo se reintenta si el cupón no quedó aplicado); lecturas GET con un reintento, porque una corrida intermedia (`5dabdaed…`) perdió el GET de verificación de pago antes de llegar a Medusa. No se reintentan altas de línea ni creación de pagos. La corrida final `439fcc32…` pasó 14/14 y la prueba siguiente que antes no se ejecutaba.

No equivalían a bootstrap probado desde cero, Admin UI E2E ni Stripe conectado.

## Ejecución previa — 2026-11-30

- Git: `dev` = `origin/dev` = `677a1cd47682b439f4bd021caa68f427e4463fcb`. Se preservaron `.gitignore` modificado y `opencode.json` sin seguimiento.
- GitHub Actions run `46439665164`: conclusión `success`, estado `completed`, cinco jobs aprobados; detalle consultado con GitHub CLI. No hubo fallo HTTP pendiente.
- Laboratorio limpio: `scripts/ux-lab.mjs start` creó PostgreSQL efímero nuevo `90b55660-c29c-40f8-9908-de57043ac015` en puerto dinámico 53591, migró Medusa, sembró datos sintéticos y levantó backend/storefront. Stripe desactivado y checkout manual habilitado. La limpieza detuvo solo los procesos/base con marcador de propiedad y eliminó el directorio de esa corrida.
- E2E campaña: `pnpm --dir apps/storefront test:e2e:campaign`, run `9e0859ee-50d7-484b-a0c4-ad743128104c`, **14/14 PASS**, 2.4 min; el runner reportó limpieza verificada y directorio efímero eliminado.
- Browser real: capturas baseline en `.test-results/ux-audit/dev-next/before/` y copias locales en `apps/storefront/.test-results/ux-audit/dev-next/before/`: home, catálogo y ruta de cuenta a 375×812, 768×1024 y 1440×900; ficha y carrito a 375×812. La home del seed sintético no incluye contenido editorial CMS suficiente para juzgar su experiencia comercial completa. `/es/cuenta/login` devolvió 404, pero no es la ruta de login del proyecto; `/es/cuenta` presentó la pantalla real de acceso.
- No se ejecutaron bootstrap-dev.ps1/`bootstrap:check` sobre esta base limpia, Admin UI E2E, accesibilidad axe/manual, métricas de rendimiento ni checkout invitado integral nuevo. No hay comparación after ni mejoras de interfaz implementadas en esta ejecución.
- PostgreSQL ajeno/no identificado continúa escuchando en 5432; no se conectó, detuvo ni modificó. No había listeners en 3000/9000 antes del laboratorio. No se usó DEV persistente.
- Estado general al 2026-11-30: CI aprobado; E2E de campaña validado; bootstrap integral, Admin→comprador y auditoría UX completa aún pendientes. Stripe conectado sigue bloqueado por credenciales/autorización.

## Ejecución actual — 2026-12-01

- Rama `dev`; sin cambios a `main`, commits ni pushes. Se preservaron `.gitignore` y `opencode.json`; el laboratorio restauró `apps/storefront/tsconfig.json` desde su copia previa y no quedó modificado.
- Bootstrap en PostgreSQL efímero: `bootstrap-dev.ps1 -ApplyLegacy` ejecutado dos veces; ambas pasadas terminaron con código 0 y los conteos de productos (39) y opciones de envío (5), entre los demás conteos comparados, permanecieron estables. Se añadió en `seed-commerce-lab.ts` la creación idempotente de la publishable key y en `check-dev-environment.ts` su comprobación activa/vinculada. En el laboratorio UX la Admin API confirmó una key activa `JovyCandy DEV storefront` ligada al canal esperado. El parser de evidencia del runner de bootstrap no reconoció el texto esperado de `publishable-key`; por eso la salida detallada de `bootstrap:check` queda pendiente de confirmación explícita. Además, el check verifica que exista alguna key activa enlazada, no que coincida con `MEDUSA_PUBLISHABLE_API_KEY` en `apps/storefront/.env.local`; la clave generada no se propaga a ese archivo. Un arranque Store en DB nueva aún requiere verificar/actualizar ese valor, sin sobrescribir configuración local automáticamente.
- Recorrido Admin→comprador en `scripts/ux-lab.mjs`, run `3a697234-ac6f-4afa-82ad-4e19297cca08`, PostgreSQL efímero en 59120; backend 9100/storefront 3100. Stripe deshabilitado, checkout manual habilitado. Producto sintético `prod_01M8RQMARWCVEXQR53TQYW7604`, precio MXN 45, SKU `E2E-FRESAS-170G`, inventario inicial 25. Creado/publicado desde Admin; categoría, inventario, handle ASCII y relación editorial se completaron con API/UI de laboratorio. El flujo guest terminó en el pedido Admin `#1`, total MXN 144 (incluido envío MXN 99); Admin lo mostró `Authorized / Not fulfilled`, pago del proveedor `System (DEFAULT)` pendiente de captura. **No se capturó ni cobró**. Inventario quedó reservado 1, con 24 disponibles.
- El primer `POST /api/checkout/complete` falló con incompatibilidad de shipping profile; al guardar explícitamente el perfil `Default Shipping Profile` en el detalle Admin, el checkout completó. La acción de puntero en `Save` fue interceptada por el editor sticky de producto; el envío por teclado (`Enter`) sí funcionó. Es un hallazgo Admin UX reproducible en este recorrido, pendiente de corrección.
- El handle acentuado generado al crear el producto dio 404 en la prueba inicial; con handle ASCII el detalle devolvió 200. La causa (normalización/cache/ruta) no quedó aislada: no declarar como defecto cerrado.
- Evidencia posterior en `apps/storefront/.test-results/ux-audit/dev-next/after/`: detalle móvil, carrito, checkout de envío/pago y pantalla de pedido Admin. Se ejecutaron `pnpm --dir apps/backend typecheck` (PASS), unitarias (54 suites / 498 tests PASS), `pnpm --dir apps/backend lint` (PASS, 43 warnings preexistentes y 0 errores) y `pnpm --dir apps/storefront test:scripts` (9/9 PASS); `git diff --check` PASS. El clúster, backend y storefront del UX lab se detuvieron/eliminaron; `ux-lab status` confirmó que no queda laboratorio activo. El PostgreSQL ajeno de 5432 no se usó ni detuvo.
- No se ejecutaron axe/manual de accesibilidad completos, métricas comparables de rendimiento, checkout autenticado ni corrección de interfaz. `modern-web-guidance` CLI sigue pendiente de autorización de acceso/descarga; Stripe conectado permanece bloqueado.

## Cierre de incremento — 2026-12-01

### Bootstrap limpio

- Run `ceec25ba-80ea-4913-881f-23ae0b155e7e`, PostgreSQL efímero vacío, `bootstrap-dev.ps1 -ApplyLegacy` dos veces.
- Pasada 1: 217,7 s, código 0. Pasada 2: 162,2 s, código 0. `bootstrap:check` OK en ambas.
- Conteos estables: 39 productos, 81 variantes, 61 niveles de inventario, 24 familias, 35 fichas, 10 categorías, 5 opciones de envío, 1 canal, 2 regiones, 2 stock locations, 2 publishable keys.
- Corrección: `seed-card-hover-rings.ts` ahora omite con warning el producto Rings ausente en catálogos sin importación histórica. Antes abortaba el bootstrap vacío. Con `-ApplyLegacy` el producto existe y Rings se aplica.
- Sin `-ApplyLegacy`, el bootstrap vacío termina pero `bootstrap:check` exige inventario/familias/fichas; la ruta completa documentada es `-ApplyLegacy` sobre laboratorio autorizado.

### Admin UI → comprador

- Producto `prod_01M8RWBYCRRSRV727HN6JGZBDA`, handle `jovy-ux-lab-1796131365418`, creado y publicado desde `/app/products/create` con título, descripción, imagen WebP real y precio MXN 129.
- El asistente Admin UI permitió Details y Variants; la asignación de Collection/Categories/Shipping mediante comboboxes no se automatizó de forma estable. Se completó por Admin API y se verificó en la UI/API.
- Inventario: 25 unidades creadas en `Jovy México Laboratorio`. La ficha editorial SELLABLE se creó inicialmente por API para ese producto; después se implementó el subscriber automático y se verificó con otro producto nuevo (`commercial_mode: sellable`, sin ficha manual).
- Compra invitado: pedido `#2`, total MXN 228 (129 + 99 envío), 1 unidad, pago manual `authorized`, `not_fulfilled`. No se capturó ni cobró.
- El pedido se creó con `manage_inventory=false` en ese momento; la reserva quedó en 0. Al activar inventario gestionado, la Store API devolvió `inventory_quantity=0` pese al nivel de 25, por lo que la disponibilidad y reserva de productos creados desde Admin quedan **abiertas** y no se declaran validadas.

### Correcciones de código

1. `apps/storefront/src/lib/medusa/store.ts`: `PRODUCT_FIELDS` usa `*categories`. Antes pedía `categories.id,...`, que la Store API no expandía; todos los filtros mostraban 0 y la categoría seleccionada no reflejaba productos. Ahora el catálogo muestra conteos reales (30 total, 10 en Gomitas de grenetina) y la URL `?categoria=gomitas_grenetina` responde 200.
2. `apps/backend/src/subscribers/jovy-product-created-editorial.ts`: crea ficha editorial `sellable` al recibir `product.created` si no existe. No sobrescribe fichas existentes ni CATALOG_ONLY explícito. Verificado con producto nuevo por Admin API. **(Retirado en la segunda pasada: la ausencia de ficha ahora se resuelve como vendible; ver «Ficha editorial implícita».)**
3. `apps/storefront/src/lib/commerce/variant-label.ts` + carrito/checkout: oculta “Default variant”/“Default option value” al comprador. Verificado en carrito: la etiqueta ya no aparece.

### Regresión y rendimiento

- `pnpm --dir apps/backend typecheck`: PASS.
- `pnpm --dir apps/backend test:unit`: 54 suites, 498 tests PASS.
- `pnpm --dir apps/storefront typecheck`: PASS.
- `pnpm --dir apps/storefront lint`: 0 errores, 35 warnings preexistentes (`no-img-element`/hooks).
- `pnpm --dir apps/storefront build`: PASS (Next 16.4.6, 74 rutas generadas).
- `pnpm --dir apps/backend build`: PASS (Medusa, 43 warnings preexistentes, 0 errores).
- `pnpm --dir apps/storefront test:scripts`: 9/9 PASS.
- Campaña E2E: 12/14 PASS. Falló `carrito de total cero` al completar; el caso de cantidad rápida pasó en la segunda corrida tras reproducirse la persistencia 6/6. No se declara 14/14.
- Performance dev (3 muestras, Chromium 1440×900, Next dev): TTFB catálogo 370–434 ms, FCP 680–1004 ms, load 1,2–2,9 s; producto TTFB 545–900 ms, FCP 780–1004 ms, load 0,9–1,1 s; carrito TTFB 145–228 ms, FCP 244–344 ms. LCP no quedó instrumentado; no son cifras de producción.

### Límites abiertos

- Inventario gestionado de producto Admin: Store API reporta 0; reserva/stock no validados.
- Asignación de categoría/colección/envío desde comboboxes Admin no automatizada; se usó API.
- Total cero falló en la campaña; requiere reproducción aislada con envío gratis.
- Accesibilidad axe/manual, zoom 200 %, INP/CLS y build de producción pendientes.
- No se modificó Stripe conectado; sigue deshabilitado.

## Estabilización comercial P1 — 2026-12-01 (segunda pasada)

Mismo estado Git: `dev` = `origin/dev` = `677a1cd47682b439f4bd021caa68f427e4463fcb`, sin commit, push, PR, merge ni despliegue. Cambios locales previos preservados. Laboratorio efímero `58dd703a-f584-402e-88cc-528056724f46`, PostgreSQL dinámico, Stripe desactivado y checkout manual.

### P1 inventario: causa raíz

La Store API no tenía un defecto de caché ni de campo. En Medusa 2.22.6 `variants.inventory_quantity` se calcula con `getVariantAvailability` para el canal de la publishable key: suma solo los `inventory_level` de stock locations vinculadas a ese canal (`sales_channel_stock_location`) y resta reservas. El Admin muestra el total entre ubicaciones, por lo que puede mostrar existencias que el canal no puede vender.

Evidencia en el laboratorio:

| Paso | `inventory_quantity` Store API | Nivel / reserva |
| --- | ---: | --- |
| Producto creado con `manage_inventory: true` (item vinculado, sin nivel) | 0 | sin `inventory_level` |
| Nivel 25 en `Jovy México Laboratorio` (vinculada al canal) | 25 | stocked 25, reserved 0 |
| Compra de 1 unidad y pedido completado | 24 | stocked 25, reserved 1 |
| Cancelación del pedido | 25 | stocked 25, reserved 0 |

También se reprodujo el caso de alternar `manage_inventory` de `false` a `true`: Medusa crea un inventory item nuevo sin nivel y la disponibilidad vuelve a 0 hasta asignar stock en una ubicación del canal. No se añadió inventario paralelo ni se inventó stock; la corrección es operativa (asignar nivel en la ubicación correcta) y queda cubierta por una prueba de regresión HTTP.

Se añadió a `apps/backend/integration-tests/http/commerce-operations.spec.ts` el caso «calcula disponibilidad del canal, reserva al comprar y libera al cancelar»: 0 sin nivel → 25 con nivel → 24 tras pedido → 25 tras cancelar, leyendo también `reserved_quantity`.

### P1 total cero: causa y corrección

- El workflow nativo de Medusa completó el mismo carrito con total 0 en 376 ms: la lógica comercial era correcta.
- En la campaña fallida anterior el `POST /admin/price-lists/...` del propio test quedó sin respuesta más de 120 s y el backend registró `(-) - - ms`; el checkpoint de PostgreSQL tardó ~100 s. Es un bloqueo de I/O del clúster efímero en Windows, no una regla de negocio ni Stripe.
- `run-ephemeral-postgres.cjs` configura ahora el clúster efímero con `fsync=off`, `synchronous_commit=off`, `full_page_writes=off`, `wal_level=minimal` y checkpoints largos. El clúster es desechable: no se necesita durabilidad ante caída. El checkpoint de apagado bajó a ~4 s.
- `store.ts` endurece la finalización: ante 503/504 relee `completed_at` y reintenta una vez; el reintento es seguro porque `completeCartWorkflow` devuelve el pedido existente para el mismo carrito. Las promociones reconcilian también en 503. No se reintentan altas de línea ni creación de pagos.
- La UI de checkout distingue «Confirmando pedido» y «Consultando pedido», y ante resultado incierto muestra un panel para consultar el pedido sin volver a pagar.

### Ficha editorial implícita

Se retiró el subscriber que creaba fichas por defecto. Crear una ficha `draft` ocultaba el producto recién publicado y crearla `published` exigía categoría/familia/imagen, lo que rompía altas legítimas desde Admin y el guardado editorial (400 al publicar sin esos datos).

Regla vigente, verificada en laboratorio:

- Producto publicado en Medusa **sin ficha**: se sintetiza como `sellable` en el catálogo, aparece en ficha y se puede comprar.
- Ficha explícita `catalog_only`, `draft` o `archived`: manda y oculta/bloquea la compra.
- El carrito solo rechaza si existe una ficha con modalidad distinta de `sellable`; el fallo del subsistema editorial sigue siendo fail-closed.

Verificado con un producto borrador (sin ficha, fuera del catálogo), su publicación (aparece y se compra sin intervención), un evento repetido (sin duplicados) y `catalog_only` conservado.

### Caché de contenido y producto recién publicado

El 404 reprodu­cido con un handle ASCII no era Unicode: `getHomeContent` usa `use cache` con TTL de minutos y la página de producto respondía 404 si el handle aún no estaba en esa copia. Corregido:

- `catalogo/page.tsx` une los productos del CMS con los publicados en Medusa que aún no estén en la caché (ficha mínima), por lo que el producto aparece en catálogo de inmediato.
- `productos/[handle]/page.tsx` relee sin caché una sola vez si el handle no está en la copia cacheada, antes de responder 404.

Con el producto creado desde Admin: catálogo 30 productos (incluido el nuevo), ficha 200, compra invitada MXN 228, inventario 25→24→25. La invalidación por webhook sigue dependiendo de `JOVY_REVALIDATION_ENABLED`/URL/secreto; en el laboratorio estaba desactivada y estas rutas ya no dependen de ella para el primer acceso.

### Admin UI

Se creó y publicó un producto desde `/app/products/create` en Chromium real: título, handle, descripción, imagen WebP, colección, categoría, perfil de envío, presentación «170 g», SKU y precio MXN 129. La publicación redirigió a `/app/products/prod_...`.

La fricción anterior de «Save»/comboboxes se explica por el test, no por la UI: el asistente mantiene **dos instancias del formulario** montadas (la segunda es la activa) y los switches de Radix usan `input` ocultos con `aria-hidden`. Usar `.last()` y `[role=option]` funcionó; clics sobre el `input` oculto no. El toggle de inventario gestionado no se automatizó con localizador estable en esta ronda y se completó por Admin API, marcado como parcial.

Recorrido completo con el mismo producto (`prod_01M8SCQNA9RZ9FRWFF4FP0XSZ3`, después eliminado del laboratorio):

| Paso | Resultado |
| --- | --- |
| UI Admin: alta y publicación | URL `/app/products/prod_…`; colección, categoría, perfil de envío, imagen y MXN 129 |
| Store API | `inventory_quantity: 25`, `calculated_price: 129` |
| Storefront | `/es/productos/admin-e2e-…` 200 sin ficha editorial manual; catálogo 30 productos |
| Pedido invitado manual | `order_01M8SCQY5W02TCBJQ571QN3QGH`, total MXN 228 |
| Inventario | 25 → 24 tras el pedido (reservado 1) → 25 tras cancelar |
| Pago | manual `pp_system_default`, sin captura ni cobro real |

La asignación de stock se hizo por Admin API porque el switch oculto de Radix no se pudo operar de forma estable; no se declara esa parte como UI.

### Resultados

- Campaña E2E: tres corridas limpias consecutivas, **14/14 PASS** cada una, con limpieza verificada: `a490cea4-d864-4a07-a73c-ee8d8c46f857` (1,8 min), `f03194f3-618c-4006-b828-0e37c348af5a` (2,2 min) y `c9e7c9df-905c-4f24-8686-64e43aa6982a` (2,7 min, código final). Incluyen total cero.
- Inventario: regresión HTTP añadida y **21/21** en `commerce-operations.spec.ts`; verificación manual 0→25→24→25.
- Admin UI → comprador: producto publicado desde UI, Store API 25/MXN 129, ficha 200, catálogo 30, pedido MXN 228, reserva y cancelación correctas.
- Backend unitarias: **499/499**; storefront scripts **9/9**; typecheck y lint sin errores; build de storefront correcto.
- Accesibilidad: axe 0 violaciones tras corregir contraste de home; quedan incompletos manuales.
- Rendimiento: CLS de checkout 0,4569→0,0082 (1440) y 0,5841→0 (390); carrito vacío 0,1836→0,019; cuenta 390 0,2545→0,0601; catálogo 0,0935. Detalle y límites en `docs/106`.

### Riesgos abiertos

- El stock de un producto creado desde Admin sigue dependiendo de asignar nivel en una ubicación vinculada al canal; no se automatiza en la UI ni se crea stock por defecto.
- La creación de producto desde Admin no asigna perfil de envío por sí sola en la API; en la UI se seleccionó manualmente. Sin perfil, el checkout completo falla con error de envío (reproducido).
- `catalogo` CLS 0,0935 por cambio de nodo del pie en hidratación; dentro de 0,1 pero no es una mejora.
- Axe no cubre contraste sobre gradientes; falta teclado, lector, zoom sistemático y movimiento reducido.
- Stripe conectado sigue bloqueado y no se validó.
