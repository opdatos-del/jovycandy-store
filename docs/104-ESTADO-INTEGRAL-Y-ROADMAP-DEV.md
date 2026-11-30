# Estado integral y hoja de ruta DEV

**Corte:** 2026-11-30. **Estado:** EN IMPLEMENTACIÓN; no equivale a aceptación integral.

## Fuente de verdad y alcance

Medusa v2 es autoridad de productos, variantes, categorías comerciales, colecciones, precios, inventario, carrito, pedidos, clientes y pagos. Next.js 16 sirve storefront y BFF; módulos `jovy-*` aportan contenido y espacio de cliente. La importación de `docs/90-MIGRACION-CATALOGO-LEGACY.md` es histórica, manual y aditiva: `import:legacy:preview` no escribe; `import:legacy:apply` requiere decisión explícita y no se ejecuta al arrancar. Productos creados desde Admin no dependen del manifiesto ni de ficha editorial. El identificador `jovy-mx-` permanece en datos históricos y assets Rings, no como filtro de visibilidad.

`docs/00-PLAN-MAESTRO.md` y `docs/12-ESTADO-DESARROLLO.md` describen primera entrega, **no** estado actual: sus frases «comercio/E2E no iniciado» quedaron superadas por `docs/65`, `67`, `69`, `78`, `79`, `90`, `96`–`103`. `docs/100`–`103` conservan evidencia de incrementos anteriores; sus leyendas «sin commit» ya no describen Git en este corte. Los resultados históricos de laboratorio no son una ejecución de pruebas en esta rama DEV.

## Git y flujo pequeño de integración

`dev` local nace de `5d4d32c` (`feat/campaign-2-stabilization`), 32 commits por delante de `main` (`c61edc8`); `main` permanece intacta. Al corte, HEAD coincidía con `origin/feat/campaign-2-stabilization`; no existía `origin/dev` observado localmente. `.gitignore` modificado y `opencode.json` sin seguimiento eran configuración local preexistente; no incluirlos sin autorización. No se hizo commit ni push de esta consolidación.

Para trabajo posterior: partir de `dev` actualizado, crear `feat/*`, `fix/*` o `refactor/*`; mantener cambio acotado, adjuntar reproducción, evidencia antes/después cuando sea visual y resultados de pruebas relevantes. Integrar solo después de revisar diff, secretos, regresiones P0/P1 y controles de CI. Recuperación: identificar commit sano y preparar reversión explícita revisada, sin `reset --hard` sobre trabajo compartido. CI `.github/workflows/ci.yml` se prepara para push a `dev`, pero **no está ejecutado en GitHub Actions** hasta publicar con autorización. No promover a `main`.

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
| CI | Builds, tipos, lint, unitarias, módulos/HTTP, secretos y dependencias | Preparado trigger `dev`; E2E navegador/axe aún no integrados en CI y GitHub no ejecutado |

**Secuencia:** cerrar reproducibilidad e identidad de laboratorio → E2E Admin/API→catálogo→compra→pedido→reposición → consistencia Stripe offline/conectada autorizada → auditoría UX real y corrección P0/P1 → medición/rendimiento y escala → cuenta/recuperación → regresión/CI/aceptación. `docs/105-MATRIZ-E2E-Y-ACEPTACION-DEV.md` registra cobertura y `docs/106-AUDITORIA-Y-OPTIMIZACION-UX-DEV.md` separa evidencia histórica de auditoría nueva. Sin producción, staging remoto, inventario o precios comerciales.

## Validaciones de este incremento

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

No equivalen a bootstrap probado desde cero, Admin UI E2E, Stripe conectado ni CI remoto.
