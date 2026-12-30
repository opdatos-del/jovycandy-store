# Auditoría de calidad de código — JovyCandy monorepo

**Fecha:** 2026-12-29  
**Última actualización:** 2026-12-30 (estado tras las tandas de remediación PR #10–#40)  
**Alcance:** `apps/storefront/src` y `apps/backend/src` del monorepo Next.js 16 (App Router) + Medusa v2.  
**Regla de la auditoría inicial:** solo auditoría y reporte; no se eliminó ni modificó código fuente. Las tandas posteriores se ejecutaron en ramas cortas desde `dev` con PR y CI en verde.

## Resumen ejecutivo

| Indicador | Resultado |
|---|---|
| Hallazgos brutos de Knip | 592 entradas (570 archivos, 43 exports, 15 tipos, 18 dependencias) |
| Archivos unused de Knip tras análisis | 570 brutos; **0 confirmados como código muerto real** (486 falsos positivos por entry points dinámicos de Medusa + 84 tests/scripts/configs) |
| Exports/tipos sin uso confirmados en storefront | 58 (20 `SAFE_DELETE`, 36 `SAFE_DELETE` solo del `export`, 2 `REVIEW`) |
| Variables/imports sin usar confirmados | 14 en backend (TypeScript); 0 en storefront |
| Duplicación total | 5,476 líneas duplicadas / 106,528 (5.14%); **2,192 líneas (2.23%)** si se excluyen snapshots JSON de migraciones |
| Complejidad ESLint (>15) | **11 funciones en backend, 0 en storefront** (antes 118); máximo 22 (`sidebar-permissions.tsx`) |
| Funciones >80 líneas | 151 en el diagnóstico inicial; los principales focos de Admin y scripts se dividieron en helpers (no se reejecutó el conteo de longitud) |
| Cobertura backend (Jest unitario) | 88 suites / 755 tests; **86.47% líneas** en los 147 archivos importados y 48.33% líneas sobre los 329 instrumentados por `collectCoverageFrom` |
| Cobertura storefront | No disponible: no existe runner unitario con cobertura (solo Playwright E2E y tests de scripts) |
| Errores ESLint | 0 errores; quedan 11 warnings de `complexity` y los warnings preexistentes de reglas de Medusa/Next (51 en el build de backend, 0 errores) |

## Estado tras las tandas de remediación (PR #10–#40)

Todos los PR se mergearon a `dev` con CI 5/5 en verde:

| PRs | Alcance | Resultado |
|---|---|---|
| #10–#17 | Complejidad de storefront (`CheckoutPage`, vistas de cuenta, carrito, galería, ficha de producto, `safe-next-path`, `public-url`, `cart-session`, `api/revalidate`) | Storefront con **0** avisos de complejidad |
| #18–#24 | Helpers compartidos (`medusa/customer.ts`, `medusa/store.ts`, `card-visual.ts`, `cms/client.ts`) y duplicación (`AccountAuthSheet`, paginación Admin, reglas de evento, comparador de orden, CSS) | Duplicación selectiva resuelta |
| #25–#30 | Complejidad del Admin (announcements, contacts, novelties, catalogue, widgets de producto) | `src/admin/features` con **0** avisos de complejidad |
| #31–#34 | Complejidad de `src/lib` (eventos, URL de medios, permisos, revalidación, runtime, authz, secretos, pago, restock, legacy-catalog, lab-campaign) | `src/lib` con **0** avisos de complejidad |
| #35–#39 | Complejidad de `src/scripts` (normalize-media-urls, seeds, check-dev-environment, create-superadmin, import-products, seed-jovy-catalog) | `src/scripts` con **0** avisos de complejidad |
| #40 | Pruebas unitarias de `JovyAuthzModuleService` (`service.test.ts`, 12 tests) | `jovy-authz/service.ts` de 7.40% a **99.45% líneas** (100% en ejecución focalizada) |

**Decisión sobre duplicación de gramaje:** la duplicación entre `apps/backend/src/lib/jovy/catalog-presentations.ts` y `apps/storefront/src/lib/commerce/weight.ts` se dejó fuera del alcance porque cada despliegue copia una sola app; unificarla exigiría crear un paquete workspace compilado y tocar Dockerfiles y el lockfile.

## 1. Código muerto y dependencias huérfanas (Knip)

### Comando ejecutado

```bash
npx --yes knip --production --reporter json
```

La ejecución inicial tuvo dos limitaciones de carga de configuración:

- `apps/backend/jest.config.js` exige `TEST_TYPE` definido.
- `apps/backend/playwright.config.ts` falla al cargarse fuera de su contexto de test.

Por eso se reejecutó Knip para backend con un manifiesto temporal que declara explícitamente los entry points dinámicos de Medusa (`medusa-config.ts`, `instrumentation.ts`, `src/api/**`, `src/admin/widgets|routes|custom-fields|i18n/**`, `src/jobs/**`, `src/subscribers/**`, `src/links/**`, `src/modules/**`, `src/scripts/**`). Con ese ajuste, **backend quedó con 0 archivos unused, 0 exports unused y 0 tipos unused**; los hallazgos reales de Knip están en storefront.

### 1.1 Archivos marcados como unused: clasificación agrupada

| Archivos | Ruta / grupo | Clasificación | Sustento |
|---:|---|---|---|
| 133 | `apps/backend/src/admin/features/**` | `FALSE_POSITIVE` | Features importadas por widgets/routes dinámicos de Medusa Admin. |
| 102 | `apps/backend/src/api/**` | `FALSE_POSITIVE` | `route.ts` y middlewares son entry points de Medusa. |
| 77 | `apps/backend/src/modules/**` | `FALSE_POSITIVE` | Módulos cargados desde `medusa-config.ts` / Medusa Module Loader. |
| 69 | `apps/backend/src/lib/**` | `FALSE_POSITIVE` | Consumidos por rutas, módulos, workflows y scripts; con entries explícitos Knip no marca ninguno. |
| 26 | `apps/backend/src/workflows/**` | `FALSE_POSITIVE` | Invocados por rutas, subscribers y otros workflows. |
| 20 | `apps/backend/src/admin/routes/**` | `FALSE_POSITIVE` | Entry points de rutas del Admin. |
| 20 | `apps/backend/src/scripts/**` | `FALSE_POSITIVE` | Entry points de `medusa exec` declarados en `package.json`. |
| 10 | `apps/backend/src/admin/shared/**` | `FALSE_POSITIVE` | Dependencias compartidas del Admin cargadas dinámicamente. |
| 9 | `apps/backend/src/admin/widgets/**` | `FALSE_POSITIVE` | Entry points de widgets del Admin. |
| 7 | `apps/backend/src/subscribers/**` | `FALSE_POSITIVE` | Subscribers cargados por Medusa. |
| 4 | `apps/backend/src/links/**` | `FALSE_POSITIVE` | Links de módulos cargados por Medusa. |
| 1 + 1 | `apps/backend/src/admin/custom-fields/**`, `src/admin/i18n/**` | `FALSE_POSITIVE` | Extensiones dinámicas del Admin. |
| 1 | `apps/backend/src/jobs/**` | `FALSE_POSITIVE` | Job cargado por Medusa. |
| 45 | `apps/backend/e2e/**`, `integration-tests/**`, `medusa-config.ts`, `instrumentation.ts` | `FALSE_POSITIVE` | Tests/config/entry point de framework. |
| 8 | `apps/storefront/e2e-campaign/**`, `playwright.campaign.config.ts`, `scripts/*.cjs|mjs` | `FALSE_POSITIVE` | Configs/tests/helpers ejecutados dinámicamente por `test:e2e:campaign`, `test:scripts` u operación manual. |
| 28 | `docs/proyecto/**/*.cjs` | `REVIEW` | Scripts de generación/evidencia ejecutados manualmente; confirmar si siguen vigentes antes de retirar. |
| 1 | `deploy/staging/backup-volumes.test.cjs` | `REVIEW` | Test operativo manual. |
| 2 | `scripts/bootstrap-lab.mjs`, `scripts/ux-lab.mjs` | `REVIEW` | Utilidades manuales de laboratorio; no son entry points de la app. |

**Total de archivos con código muerto confirmado (`SAFE_DELETE`): 0.** Los 570 archivos brutos son entry points dinámicos, tests, configuraciones o utilidades manuales.

### 1.2 Exports y tipos sin uso en storefront (58 hallazgos)

Todos los hallazgos siguientes provienen de Knip sobre `apps/storefront/src`. `SAFE_DELETE` significa borrar el símbolo completo; `SAFE_DELETE_EXPORT_ONLY` significa quitar únicamente la palabra `export` porque el símbolo sí se usa dentro del mismo archivo.

| # | Archivo | Tipo | Severidad | Clasificación | Acción sugerida |
|---:|---|---|---|---|---|
| 1 | `apps/storefront/src/components/icons.tsx` | unused_export | HIGH | `SAFE_DELETE` | Eliminar iconos estáticos legados; el proyecto usa `icons-animated`: `MenuIcon` (L40), `CloseIcon` (L48), `CartIcon` (L56), `UserIcon` (L65), `ArrowRightIcon` (L74), `DownloadIcon` (L82), `ArrowLeftIcon` (L127), `BookmarkIcon` (L135), `CheckIcon` (L163), `PencilIcon` (L171), `TrashIcon` (L180), `PlusIcon` (L188), `PackageIcon` (L196), `BellIcon` (L205) |
| 2 | `apps/storefront/src/components/ui/primitives.tsx` | unused_export | HIGH | `SAFE_DELETE` | Eliminar `SelectField` (L153); no tiene referencias. |
| 3 | `apps/storefront/src/features/account/account-visuals.tsx` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `initialsOf` (L9). |
| 4 | `apps/storefront/src/lib/cms/client.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `FALLBACK_CATEGORIES` (L328); se usa internamente. |
| 5 | `apps/storefront/src/lib/cms/client.ts` | unused_export | HIGH | `SAFE_DELETE` | Eliminar `FALLBACK_PRODUCTS` (L397), `FALLBACK_EVENTS` (L505), `FALLBACK_GALLERY` (L548); sin referencias. |
| 6 | `apps/storefront/src/lib/cms/client.ts` | unused_type | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `CmsLaunch` (L58), `CmsAnnouncement` (L80), `CmsEditorialPage` (L85). |
| 7 | `apps/storefront/src/lib/commerce/card-visual.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `CARD_VISUAL_MODES` (L13), `CARD_VISUAL_PRESETS` (L16), `CARD_VISUAL_PRESET_DEFINITIONS` (L30), `GLOBAL_CARD_VISUAL_PRESET` (L37), `isCardVisualMode` (L72), `isCardVisualPreset` (L76). |
| 8 | `apps/storefront/src/lib/commerce/card-visual.ts` | unused_type | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `CardVisualMode` (L14), `CardVisualPresetId` (L22), `CardVisualPreset` (L24). |
| 9 | `apps/storefront/src/lib/commerce/cart-availability.ts` | unused_type | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `CartAvailabilityStatus` (L9). |
| 10 | `apps/storefront/src/lib/commerce/cart-snapshot.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `CART_SNAPSHOT_RETURN_MS` (L11). |
| 11 | `apps/storefront/src/lib/commerce/order-access.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `ORDER_ACCESS_MAX_AGE_MS` (L12). |
| 12 | `apps/storefront/src/lib/commerce/order-access.ts` | unused_export | MEDIUM | `REVIEW` | `verifyOrderAccessToken` (L38) solo lo usa `e2e/catalog-data.spec.ts`; confirmar antes de retirar o mover a helper de test. |
| 13 | `apps/storefront/src/lib/commerce/order-status.ts` | unused_type | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `StatusTone` (L9). |
| 14 | `apps/storefront/src/lib/commerce/product-presentations.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `variantGrams` (L10). |
| 15 | `apps/storefront/src/lib/commerce/product-rating.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `emptyRatingDistribution` (L45). |
| 16 | `apps/storefront/src/lib/commerce/weight.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `gramsFromLabel` (L46). |
| 17 | `apps/storefront/src/lib/i18n/index.ts` | unused_export | HIGH | `SAFE_DELETE` | Eliminar `localePath` (L23); sin referencias. |
| 18 | `apps/storefront/src/lib/images.ts` | unused_export | HIGH | `SAFE_DELETE` | Eliminar `isLocalAsset` (L9); sin referencias. |
| 19 | `apps/storefront/src/lib/medusa/cart-session.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `CART_COOKIE` (L19), `ORDER_COOKIE` (L20), `setCartId` (L39). |
| 20 | `apps/storefront/src/lib/medusa/checkout-payment-contract.ts` | unused_export | MEDIUM | `REVIEW` | `PAYMENT_PREPARATION_ERROR_MESSAGE` (L4) solo lo usa `scripts/checkout-payment.test.cjs`; confirmar antes de retirar. |
| 21 | `apps/storefront/src/lib/medusa/customer-session.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `CUSTOMER_COOKIE` (L9), `VERIFICATION_COOKIE` (L10). |
| 22 | `apps/storefront/src/lib/medusa/customer.ts` | unused_type | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `CustomerOrderItem` (L98), `CustomerOrderAddress` (L110), `CustomerListVariant` (L463), `ProductRatingPublicSummary` (L597), `ProductRatingSummary` (L598). Los consumidores externos usan `product-rating-types`. |
| 23 | `apps/storefront/src/lib/medusa/product-rating-types.ts` | unused_type | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `ProductRatingSummary` (L6); se usa internamente en `ProductRatingPublicSummary`. |
| 24 | `apps/storefront/src/lib/medusa/store.ts` | unused_export | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `normalizeCart` (L594), `assertStoreCartAvailability` (L764), `normalizeOrder` (L1168). |
| 25 | `apps/storefront/src/lib/medusa/store.ts` | unused_type | MEDIUM | `SAFE_DELETE_EXPORT_ONLY` | Quitar `export` de `StorePromotion` (L500). |

**Conteo:** 58 hallazgos en 20 archivos → 20 `SAFE_DELETE`, 36 `SAFE_DELETE_EXPORT_ONLY`, 2 `REVIEW`.

### 1.3 Dependencias huérfanas

| Archivo | Dependencia | Clasificación | Evidencia / acción |
|---|---|---|---|
| `package.json` (raíz) | `zod` | `REVIEW` | Sin imports en scripts raíz; solo `apps/backend/src/lib/jovy/order-recovery.ts` importa `zod` y backend declara su propia dependencia. Verificar hoisting antes de retirar. |
| `apps/backend/package.json` | `@medusajs/admin-sdk`, `@medusajs/framework`, `@medusajs/icons`, `@medusajs/medusa`, `@medusajs/ui`, `exceljs`, `multer`, `nodemailer`, `sharp`, `zod` | `FALSE_POSITIVE` | Uso directo confirmado en `apps/backend/src` (10 paquetes). |
| `apps/backend/package.json` | `@medusajs/admin-shared`, `@medusajs/caching`, `@medusajs/dashboard`, `@medusajs/draft-order`, `@tanstack/react-query`, `react-i18next`, `react-router-dom` | `REVIEW` | Sin import directo en `src`; parecen dependencias de runtime/peer del Admin o del build de Medusa. Revisar con el equipo de Medusa antes de retirar. |

### 1.4 Variables/imports sin usar (backend)

ESLint con la regla base `no-unused-vars` reporta 378 warnings; la mayoría son falsos positivos sobre parámetros de firmas de tipos TypeScript. La verificación con `tsc --noEmit --noUnusedLocals --noUnusedParameters` confirmó **14 locales/imports realmente sin usar** en el diagnóstico inicial (inventario no reejecutado tras las tandas; algunos ítems se resolvieron al refactorizar los archivos correspondientes):

| Archivo | Local | Clasificación | Acción sugerida |
|---|---|---|---|
| `apps/backend/src/admin/features/access/components/access-page.tsx:1` | `Button` | `SAFE_DELETE` | Quitar import. |
| `apps/backend/src/admin/features/contacts/components/contact-table.tsx:17` | `locationText` | `SAFE_DELETE` | Eliminar variable/función sin uso. |
| `apps/backend/src/admin/features/novelties/hooks/use-novelties.ts:10` | `saveOrderRequest` | `SAFE_DELETE` | Quitar import/const sin uso. |
| `apps/backend/src/api/admin/custom/route.ts:4` | `req` | `REVIEW` | Parámetro de firma del handler; renombrar a `_req` o confirmar contrato. |
| `apps/backend/src/api/store/custom/route.ts:4` | `req` | `REVIEW` | Parámetro de firma del handler; renombrar a `_req` o confirmar contrato. |
| `apps/backend/src/lib/jovy/__tests__/order-access.test.ts:25` | `payload` | `SAFE_DELETE` | Variable local de test sin uso. |
| `apps/backend/src/lib/jovy/catalog-presentations.ts:19` | `STANDARD_SIZES` | `SAFE_DELETE` | Constante sin referencias. |
| `apps/backend/src/lib/jovy/runtime-preflight.ts:63` | `variable` | `REVIEW` | Parámetro de callback; revisar firma antes de eliminar. |
| `apps/backend/src/lib/jovy/runtime-preflight.ts:419` | `environment` | `REVIEW` | Parámetro de función; revisar firma antes de eliminar. |
| `apps/backend/src/migration-scripts/backfill-customer-email-verification.ts:5` | `Modules` | `SAFE_DELETE` | Quitar import. |
| `apps/backend/src/scripts/seed-initial-data.ts:17` | `createCollectionsWorkflow` | `SAFE_DELETE` | Quitar import. |
| `apps/backend/src/scripts/seed-initial-data.ts:25` | `createShippingProfilesWorkflow` | `SAFE_DELETE` | Quitar import. |
| `apps/backend/src/scripts/seed-initial-data.ts:136` | `store` | `SAFE_DELETE` | Eliminar variable local sin uso. |
| `apps/backend/src/workflows/jovy-lab-commerce/fulfillment-set.ts:4` | `ContainerRegistrationKeys` | `SAFE_DELETE` | Quitar import. |

## 2. Duplicación (jscpd)

Comando ejecutado:

```bash
npx jscpd "apps/storefront/src" "apps/backend/src" --min-tokens 50 --reporters console,json
```

### Totales

| Formato | Archivos | Clones | Líneas duplicadas | % líneas | Tokens duplicados |
|---|---:|---:|---:|---:|---:|
| TypeScript | 498 | 108 | 1,183 | 2.19% | 7,587 |
| TSX | 190 | 40 | 420 | 1.41% | 2,720 |
| CSS | 17 | 63 | 589 | 4.29% | 4,130 |
| JSON (snapshots/manifiestos) | 6 | 142 | 3,284 | 38.98% | 10,665 |
| Markdown | 8 | 0 | 0 | 0% | 0 |
| **Total** | **719** | **353** | **5,476** | **5.14%** | **25,102** |

Sin JSON de migraciones/snapshots, la duplicación real de código y estilos es **2,192 líneas (2.23%)**. Los 3 archivos JSON responsables son `.snapshot-jovy-content.json`, `.snapshot-jovy-marketing.json` y el manifiesto legacy; son infraestructura histórica, no prioridad de refactor.

### Principales bloques duplicados de código

| Archivo A (inicio-fin) | Archivo B (inicio-fin) | Formato | Líneas / tokens | Acción sugerida |
|---|---|---|---:|---|
| `backend/src/admin/features/contacts/components/inbox.ts:268-289` | `backend/src/admin/features/product-ratings/model.ts:174-191` | TS | 22 / 197 | Extraer helper compartido de normalización/parseo. |
| `storefront/src/app/[locale]/restablecer/page.tsx:8-33` | `storefront/src/app/[locale]/verificar/page.tsx:8-33` | TSX | 26 / 147 | Extraer layout/estado compartido de verificación. |
| `backend/src/lib/jovy/catalog-presentations.ts:22-43` | `storefront/src/lib/commerce/weight.ts:11-31` | TS | 22 / 143 | Unificar contrato de parseo de gramos/presentaciones. |
| `backend/src/admin/styles/login-brand.css:12-25` | `backend/src/admin/styles/login-brand.css:181-194` | CSS | 14 / 146 | Consolidar selectores repetidos. |
| `backend/src/admin/features/novelties/model.ts:148-160` | `backend/src/lib/jovy/events.ts:62-74` | TS | 13 / 135 | Extraer helper de parseo/validación de fechas. |
| `backend/src/lib/jovy/commercial-channel.ts:45-58` | `backend/src/lib/jovy/commercial-identity-bootstrap.ts:102-115` | TS | 14 / 120 | Compartir resolución de canal/identidad. |
| `backend/src/lib/jovy/catalogue.ts:169-186` | `backend/src/lib/jovy/launches.ts:70-85` | TS | 18 / 112 | Extraer regla común de estado/visibilidad. |
| `storefront/src/app/api/account/password/request/route.ts:4-20` | `storefront/src/app/api/account/verification/confirm-link/route.ts:5-26` | TS | 17 / 109 | Reutilizar helper BFF de respuesta/validación. |
| `storefront/src/styles/account/account.css:8-24` | `storefront/src/styles/catalog/recetario.css:8-24` | CSS | 17 / 135 | Evaluar tokens compartidos de tema (posible duplicación intencional). |

## 3. Code smells y complejidad (ESLint)

Se ejecutó ESLint 9 con las reglas adicionales:

- `complexity: ["warn", 15]`
- `max-lines-per-function: ["warn", 80]`
- `no-unused-vars` en storefront se sustituyó por `@typescript-eslint/no-unused-vars` para evitar falsos positivos en firmas TS; en backend la regla base marca 378 falsos positivos y se contrastó con TypeScript (14 confirmados).

Resultado inicial: **0 errores**, 739 warnings con las reglas añadidas. Otros warnings existentes relevantes: 46 `@medusajs/use-medusa-error-not-generic-error`, 40 `@next/next/no-img-element`. Tras las tandas #10–#39: **0 errores y 11 warnings de `complexity`**.

### Complejidad ciclomática restante (>15)

Tras las tandas #10–#39 se eliminaron 107 de las 118 alertas iniciales. Quedan **11 funciones en backend** y **0 en storefront**:

| # | Complejidad | Archivo | Función |
|---:|---:|---|---|
| 1 | 22 | `apps/backend/src/admin/widgets/sidebar-permissions.tsx:42` | función anónima |
| 2 | 21 | `apps/backend/src/api/admin/jovy/brand/gallery/[id]/route.ts:32` | `PUT` |
| 3 | 21 | `apps/backend/src/api/middlewares/filter-restricted-product-variants.ts:18` | `filterRestrictedProductVariants` |
| 4 | 21 | `apps/backend/src/workflows/jovy-customer-space/lists.ts:16` | función anónima |
| 5 | 19 | `apps/backend/src/subscribers/jovy-payment-failed.ts:72` | función anónima |
| 6 | 18 | `apps/backend/src/api/middlewares/filter-restricted-products.ts:14` | `filterRestrictedProducts` |
| 7 | 17 | `apps/backend/src/api/admin/jovy/authz/users/[id]/route.ts:36` | `PUT` |
| 8 | 17 | `apps/backend/src/api/middlewares/validate-cart-payment.ts:13` | `validateCartPayment` |
| 9 | 17 | `apps/backend/src/api/store/jovy/orders/recover/route.ts:24` | `POST` |
| 10 | 16 | `apps/backend/src/admin/shared/lib/admin-api.ts:31` | `adminRequest` |
| 11 | 16 | `apps/backend/src/workflows/jovy-contacts/contact.ts:59` | función anónima |

### Top funciones por longitud (>80 líneas, diagnóstico inicial)

| Líneas | Archivo | Función |
|---:|---|---|
| 876 | `apps/storefront/src/features/catalog/catalog-page.tsx:146-1021` | `CatalogPage` |
| 868 | `apps/backend/src/scripts/seed-initial-data.ts:33-900` | `initial_data_seed` |
| 741 | `apps/backend/src/admin/features/announcements/components/banner-form.tsx:42-782` | función anónima |
| 713 | `apps/storefront/src/features/commerce/checkout-page.tsx:77-789` | `CheckoutPage` |
| 607 | `apps/backend/src/scripts/seed-jovy-catalog.ts:77-683` | `seedJovyCatalog` |
| 560 | `apps/storefront/src/features/account/account-shell.tsx:43-602` | `AccountShell` |
| 532 | `apps/backend/src/admin/features/contacts/components/contact-inbox.tsx:45-576` | `ContactInbox` |
| 513 | `apps/backend/src/admin/features/announcements/components/banner-manager.tsx:83-595` | función anónima |
| 465 | `apps/storefront/src/features/commerce/save-to-list.tsx:36-500` | `SaveToList` |
| 437 | `apps/storefront/src/features/account/list-detail.tsx:21-457` | `AccountListDetail` |

## 4. Cobertura de tests

### Backend (Jest unitario)

```text
Test Suites: 88 passed, 88 total
Tests:       755 passed, 755 total
Cobertura global (329 archivos instrumentados):
  Lines:      48.33% (4437/9181)
  Statements: 48.33% (4437/9181)
  Branches:   49.66% (2729/5495)
  Functions:  44.86% (786/1752)
Cobertura de los 147 archivos importados por tests:
  Lines:      86.47% (4437/5131)
  Branches:   78.76% (2729/3465)
  Functions:  87.04% (786/903)
```

- `jest.config.js` sí declara `collectCoverageFrom`, por lo que el porcentaje global incluye 182 archivos con 0% que aún no son importados por ningún test unitario (principalmente rutas `api/**`, workflows y subscribers cubiertos por pruebas de integración).

### Archivos medidos con menor cobertura (no infraestructura)

Estado actual de los archivos señalados en el diagnóstico inicial:

| Archivo | Líneas | Branches | Funciones | Estado |
|---|---:|---:|---:|---|
| `src/modules/jovy-authz/service.ts` | 99.45% | 71.17% | 100% | **RESUELTO** en PR #40 (12 tests unitarios) |
| `src/api/middlewares/filter-restricted-product-variants.ts` | 100% | 91.18% | 100% | **RESUELTO** |
| `src/api/middlewares/ensure-owned-store-order.ts` | 100% | 93.75% | 100% | **RESUELTO** |
| `src/api/middlewares/validate-cart-payment.ts` | 100% | 100% | 100% | **RESUELTO** |
| `src/api/middlewares/sanitize-guest-order.ts` | 100% | 100% | 100% | **RESUELTO** |
| `src/api/middlewares/normalize-media-urls.ts` | 100% | — | 100% | **RESUELTO** |
| `src/modules/jovy-product-ratings/service.ts` | 15.63% | 0% | 0% | PENDIENTE (MEDIUM) |
| `src/modules/jovy-brand/service.ts` | 18.92% | 0% | 0% | PENDIENTE (MEDIUM) |
| `src/admin/shared/state/product-workspace.ts` | 31.25% | 50.00% | 6.25% | PENDIENTE (LOW) |

### Storefront

No hay runner unitario con cobertura (no hay Vitest/Jest en `apps/storefront`). Existen 23 archivos E2E Playwright y 6 tests de scripts Node (`test:scripts`), pero no producen porcentaje de cobertura de código. Recomendación: añadir un runner unitario (Vitest) para utilidades puras (`lib/commerce`, `lib/i18n`, `lib/medusa` sanitizadores) y mantener Playwright para flujos E2E.

## 5. Recomendación de priorización: qué borrar primero

1. **Primero (mayor impacto / menor riesgo): exports y símbolos muertos del storefront.**
   - `components/icons.tsx`: 14 iconos estáticos legados sin importadores; el proyecto ya usa `icons-animated`. Es un borrado limpio y de bajo riesgo.
   - `SelectField` en `components/ui/primitives.tsx`, `localePath`, `isLocalAsset`, `FALLBACK_PRODUCTS`, `FALLBACK_EVENTS`, `FALLBACK_GALLERY`.
   - Luego los 36 exports/tipos que solo requieren quitar la palabra `export` (no borrar implementación). Hacerlo en un PR pequeño y verificar `typecheck` + `lint`.
2. **Segundo: los 14 locales/imports sin usar del backend**, empezando por imports y constantes claramente muertas (`Button`, `STANDARD_SIZES`, `Modules`, workflows de seed). Dejar para revisión los parámetros de firma (`req`, `variable`, `environment`) y los módulos usados por tests.
3. **No borrar en bloque los 486 archivos del backend** marcados por Knip: son entry points dinámicos de Medusa. Mantener un `knip.json` versionado con los entries de Medusa para evitar este ruido en futuras ejecuciones.
4. **Dependencias:** revisar únicamente las 7 de backend clasificadas `REVIEW` y el `zod` raíz; no retirar paquetes de runtime/Admin sin validar el build de Medusa (`pnpm --dir apps/backend build`).
5. **Siguiente ola de calidad:** las 11 funciones de complejidad restantes están en `admin/shared`, `admin/widgets`, `api/**`, `subscribers/**` y `workflows/**`; empezar por `sidebar-permissions.tsx` (22) y los middlewares de restricción de productos (21 y 18). En paralelo, añadir tests a `jovy-product-ratings/service.ts` (15.63%) y `jovy-brand/service.ts` (18.92%).
6. **Duplicación:** el helper de parseo de gramos entre backend y storefront se dejó fuera de alcance por despliegues separados. Queda pendiente evaluar el layout de verificación/restablecimiento (`restablecer/page.tsx` ↔ `verificar/page.tsx`). Los snapshots JSON de migraciones no deben refactorizarse.

## Notas de metodología

- La auditoría inicial no borró ni modificó código fuente; los cambios posteriores corresponden a las tandas de remediación #10–#40 documentadas arriba.
- Los reportes temporales de herramientas se eliminaron; este documento resume sus resultados.
- Clasificaciones usadas: `SAFE_DELETE` (sin referencias o solo export sobrante), `REVIEW` (requiere confirmación: tests, firma de framework, dependencia de runtime) y `FALSE_POSITIVE` (entry point dinámico, test, script operativo o falso positivo de regla).
