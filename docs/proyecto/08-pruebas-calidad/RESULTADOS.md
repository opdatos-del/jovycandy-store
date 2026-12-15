# Registro de ejecuciones y errores

**Versión:** 1.1 · **Fecha:** 2026-12-03 · **Estado:** verificaciones locales y remotas; gate comercial abierto
**Alcance:** SHA `24a35656478993bb759001cf196ddfa5c93f4d83`, salvo fuentes históricas expresas.
**Referencias:** [QA](QA.md), [índice de evidencias](../10-evidencias/INDICE-EVIDENCIAS.md).
**Limitaciones:** PostgreSQL 18 local difiere de 16 en CI; sin cobertura porcentual. Logs y trazas sin publicar.
**Historial:** 1.0 — registro de la auditoría.

Soporte local: `%TEMP%\opencode\jovy-audit-24a3565`. Base de código extraída con `git archive`; no se copiaron `.env` locales. Las primeras ejecuciones usaron dependencias instaladas vía junction; para Next/Turbopack se usó una extracción independiente y se materializó el lockfile existente con `pnpm install --offline --frozen-lockfile`. Sin cambios de versiones ni configuración en el repositorio.

| Fecha | Comando / ambiente | Resultado | Evidencia / límite |
|---|---|---|---|
| 2026-12-03 | CI `47151044572`, GitHub / PostgreSQL 16 | **5/5 jobs exitosos**; HTTP **15 suites, 125 aprobadas, 3 omitidas por la suite**; módulos **7 suites, 47/47** | [Run](https://github.com/opdatos-del/jovycandy-store/actions/runs/47151044572), [job HTTP](https://github.com/opdatos-del/jovycandy-store/actions/runs/47151044572/job/144412278341), [job módulos](https://github.com/opdatos-del/jovycandy-store/actions/runs/47151044572/job/144412278379); no prueba E2E campaña ni despliegue. |
| 2026-12-03 | `pnpm --dir apps/backend lint`, `build`, `typecheck` / copia | Los tres devuelven 0 | `backend-*-retry.log`. |
| 2026-12-03 | `pnpm --dir apps/storefront lint`, `typecheck` / copia | Ambos devuelven 0 | `storefront-*-retry.log`. |
| 2026-12-03 | `pnpm --dir apps/storefront build` / copia limpia | Devuelve 0 | `storefront-build-clean.log`; intento previo con junction falla por resolución de `next/package.json` fuera de la raíz Turbopack. |
| 2026-12-03 | `pnpm --dir apps/backend test:unit` / copia | **61 suites, 552/552** | `test-unit-retry.log`. |
| 2026-12-03 | `pnpm --dir apps/storefront test:scripts` / copia | **16/16** | `test-scripts-retry.log`. |
| 2026-12-03 | `pnpm --dir apps/backend test:integration:launcher` / copia | **12/12** | `test-integration-launcher-retry.log`. |
| 2026-12-03 | `pnpm --dir apps/backend test:integration:modules:ephemeral <archivo>` / clúster por suite | **44/44**: authz 10, catálogo 6, marca 9, contactos 11, lanzamientos 3 y editorial 5; limpieza correcta | `modules-jovy-*.log`. |
| 2026-12-03 | `pnpm --dir apps/backend test:integration:http:ephemeral <archivo>` / clúster por suite | Cinco suites seleccionadas **66/66**: operaciones comerciales 25, modo comercial 12, authz 18, medios 7, contenido público 4. Familias 9/9 y catálogo/lanzamientos 14/14 en copia adicional. Limpieza correcta | `http-clean-*.log` y `http-authorized-*.log`. Carrito B HTTP 200 en 171 ms. |
| 2026-12-03 | `pnpm exec playwright test --config=playwright.audit-resolver.config.cjs` / copia | Resolver visual **13/13** | `visual-resolver.log`; configuración auxiliar selecciona la spec existente sin iniciar servidores. |
| 2026-12-03 | `pnpm audit --prod --json` / copia del lockfile | **4 moderadas; 0 altas, 0 críticas**, sale 1 | `audit.json` y [resumen](../06-seguridad/SEGURIDAD.md). |
| 2026-12-03 | `pnpm --dir apps/storefront test:e2e:campaign` / copia limpia y LAB | **11 aprobadas, 1 fallida, 2 no ejecutadas** en `1917d80a-58cd-4857-ad53-e9b9462daeab`; limpieza verificada | `campaign-isolated.log`, registros de servicios y trace privado. |
| 2026-12-03 | Mismo comando / segundo clúster independiente y limpio | **11 aprobadas, 1 fallida, 2 no ejecutadas** en `f37d2832-548f-4b93-8eae-259d94d06210`; limpieza verificada | `campaign-isolated-2.log`; mismo caso y misma aserción. |
| 2026-12-03 | Recepción gráfica V1 / Chromium | **89 recursos abiertos**: 26 SVG, 30 láminas, 4 muestras y 21 capturas auxiliares, 7 soportes y galería; 0 activos fallidos en `mockups.html` | Diez hojas agrupadas; `inventario-original.json` y soporte externo. |
| 2026-12-03 | Revisión documental V2 / Chromium | **47 comprobaciones** sobre 19 diagramas, 10 láminas a 1440 y 390 y 4 fichas de evidencia; hashes, enlaces, anclas, imágenes y geometría verificados; **43 PNG** de exportación y 8 hojas | [REVISION-FINAL](../12-revision-visual/REVISION-FINAL.md) y `verificar.cjs`; sin errores de página ni recortes de texto. |
| 2026-12-03 | `test:e2e:campaign` / clúster `54a8f0c3` para capturas | Dashboard autenticado, Visual Manager, carga WebP, swap persistido, Rings reposo/hover y móvil; limpieza verificada | 13 PNG; 11 seleccionados, 2 excluidos por transición/estado redundante. |
| 2026-12-03 | Checkout de invitado / clúster `9ddc0047` | Formulario, envío, pago manual y **pedido confirmado $139.00**; limpieza verificada | 4 PNG seleccionados en EV-017. Intento previo `cbac30f3` completó pero sus capturas se excluyeron por miniatura CDN y transiciones. |
| 2026-12-03 | Intento de fallback / clúster `e38f0457` | Fallo antes de confirmar rebote de overlay/base; no se promueve como evidencia | Limpieza verificada; se documenta el límite, no un resultado. |

## Corte 2026-12-12 — cierre Sprint 2

| Fecha | Comando / ambiente | Resultado | Evidencia / límite |
|---|---|---|---|
| 2026-12-12 | CI `49007711632`, commit `cf44962` | **5/5 jobs**; HTTP 15 suites/125 aprobadas/3 omitidas; módulos 50; unitarias 596; scripts 18 | [Run](https://github.com/opdatos-del/jovycandy-store/actions/runs/49007711632); no acredita staging ni producción. |
| 2026-12-12 | `pnpm audit --prod --audit-level high` | Exit 0; 5 moderadas | CI job “Secretos y dependencias”. |
| 2026-12-12 | Typecheck backend/storefront, builds | Correctos | Cache local y CI. |
| 2026-12-12 | Revisión incremental `570cda1..cf44962` | 48 archivos; sin cambios de runtime después de `b411e20` | Diff documental. |

Las 3 pruebas omitidas corresponden a `commerce-operations.spec.ts` con `JOVY_CI_POSTGRES_SERVICE=1`: el servicio CI usa el puerto protegido 5432 y no es un clúster efímero verificable. El flujo se cubre en unitarias y E2E aislado; no se suma como aprobado.

**504:** la causa local del runner quedó cerrada con tres campañas 14/14 (`bdeda3d1`, `54f38845`, `c9b5879d`); la regresión sobre `cf44962` no se ejecutó. Ver [análisis de causa raíz](ANALISIS-CAUSA-RAIZ-504.md).

**Histórico:** las ejecuciones del 3 de diciembre (61 suites/552 unitarias, HTTP local 128/128, campañas 11/14) se conservan abajo; no se suman a este corte ni se presentan como porcentaje de cobertura.

## Desglose HTTP local

Además de las cinco suites seleccionadas de la copia limpia, se ejecutó la matriz HTTP completa por archivo, en clústeres independientes con PostgreSQL 18: **15 suites exitosas, 128/128 casos, limpieza confirmada en todas**. El lote local y CI tienen condiciones de ejecución distintas; no se contabilizan juntos ni se trasladan los omitidos de CI al resultado local.

| Suite | Casos aprobados |
|---|---:|
| `authz` | 18 |
| `brand-families` | 9 |
| `catalogue-launches` | 14 |
| `commerce-operations` | 25 |
| `commercial-mode` | 12 |
| `contacts-admin` | 15 |
| `contacts-rate-limit` | 1 |
| `contacts-store` | 4 |
| `content-store` | 4 |
| `events-media` | 7 |
| `events-soft-delete` | 1 |
| `legacy-import` | 2 |
| `legacy-import-full-manifest` | 1 |
| `marketing-store` | 4 |
| `product-editorial` | 11 |

La prueba anterior seleccionada y sus repeticiones aquí son ejecuciones separadas; no se acumulan como cobertura única. El detalle por ambiente se preserva en los logs locales.

## Resultados fallidos y diagnóstico

- **QA-01, campaña comercial:** ambas ejecuciones fallan en `campaign.spec.ts:553` esperando «Tu último pedido». Checkout del caso completó HTTP 200; `GET /api/account/orders?limit=1` devolvió 504 a los 12.5 s y 12.1 s respectivamente. En Medusa el `GET /store/orders` correspondiente quedó sin estado/duración. El contraste con la creación HTTP del carrito B (171 ms) acota condiciones de reproducción; no se capturó estado SQL/pool/workflow en la espera y la causa permanece abierta.
- **QA-02, preparación local:** intento inicial de scripts con junction fue bloqueado por pnpm al detectar raíz distinta; no se aceptó reinstalar módulos enlazados. Se retomaron las suites compatibles con `pnpm_config_verify_deps_before_run=false` y Turbopack con instalación desconectada del lockfile en una copia aparte. Un intento E2E sin secretos sintéticos explícitos abortó en preflight; siguiente intento con junction falló al iniciar storefront; un intento simultáneo fue rechazo legítimo del lock. Ninguno cuenta como ejecución de escenarios.
- **QA-03, integraciones:** los comandos sin suite explícita fueron rechazados por el launcher. Las primeras invocaciones HTTP con plantilla incompleta no inicializaron correctamente el runtime y produjeron errores en setup/teardown; no son fallos funcionales confirmados de los casos.
- **QA-04, accesibilidad y medición:** el sondeo independiente de catálogo/teclado agotó la espera de carga y no produjo métricas válidas de rendimiento. La galería documental sí se comprobó a 1440/390 px. El acceso nativo Admin fue visible en una toma independiente; no inferir validación de login ni de permisos por esa captura.
- **QA-05, cobertura visual V2:** los intentos de fallback de overlay, herencia familiar persistida y movimiento reducido no completaron una aserción suficiente. Se excluyeron el desplegable de familia durante su transición, el fotograma de movimiento reducido sin medición y el primer checkout con miniatura CDN bloqueada. No se maquillaron esos estados ni se reemplazaron por los mockups.
- **Referencia histórica separada:** en el cierre de `24a3565`, la prueba mínima registró creación de carrito B HTTP 200 en 126 ms, GET y línea válidos, más carrito anónimo. No sustituye una campaña.

## Pendientes

Completar validación de accesibilidad con lector de pantalla, rendimiento reproducible con presupuesto, regresión visual contra línea base aprobada y E2E Admin de paridad completo. No se ejecutaron Stripe B2 conectado, logística, fiscal, deploy, backup/restore ni rollback de staging. El gate 14/14 dos veces sigue abierto.

Para la investigación posterior de QA-01: reproducir el primer request lento en un proceso continuo, correlacionar ID de petición y timestamps en BFF/Medusa, y tomar `pg_stat_activity`, `pg_locks`, bloqueadores y estado del pool/workflow durante la espera desde una conexión separada al clúster efímero. Contrastar `/health`, Store API directo y BFF en el mismo instante. La distinción entre lock SQL, pool, transacción abierta y workflow pendiente es el criterio de diagnóstico; el timeout por sí solo no lo satisface.
