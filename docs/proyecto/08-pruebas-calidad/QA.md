# Plan maestro de pruebas y resultados

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** ejecución parcial; aceptación abierta
**Alcance:** corte `24a35656478993bb759001cf196ddfa5c93f4d83`, CI y laboratorio aislado.
**Referencias:** [requerimientos](../02-requerimientos/REQUERIMIENTOS.md), [matriz histórica](../../105-MATRIZ-E2E-Y-ACEPTACION-DEV.md), [resultados](RESULTADOS.md), [validación V3](../13-refinamiento-v3/RESULTADOS-VALIDACION.md).
**Limitaciones:** suites sin cobertura instrumental no acreditan porcentaje de cobertura; local no equivale a staging.
**Historial:** 1.0 — plan, ejecución y gates.

## Corte 2026-12-12 — Sprint 2

**Línea base:** `cf44962`. **CI remoto:** run [`49007711632`](https://github.com/opdatos-del/jovycandy-store/actions/runs/49007711632), **5/5 jobs exitosos**.

| Comprobación | Resultado |
|---|---|
| Unitarias backend | 70 suites / 596 pruebas |
| Scripts storefront | 18/18 |
| Integración de módulos | 50 pruebas |
| Integración HTTP | 15 suites / 125 aprobadas / 3 omitidas / 128 |
| Build backend y storefront | Correctos |
| `pnpm audit --prod --audit-level high` | Exit 0; 5 moderadas restantes |
| Typecheck backend/storefront | Correctos |

Las 3 pruebas HTTP omitidas son el bloque `Campaña de laboratorio` de `commerce-operations.spec.ts`, omitido cuando `JOVY_CI_POSTGRES_SERVICE=1`: el servicio CI usa el puerto protegido 5432 y no es un clúster efímero verificable. El flujo se cubre en unitarias y E2E aislado; no se contabiliza como aprobado.

El suite HTTP local no se ejecutó en Windows porque el launcher rechaza la ruta de servicios `win32`; CI es la ejecución autoritativa. Los resultados de diciembre 3 se conservan como históricos y no se suman a este corte. El workflow responsive es opcional por configuración y no se trata como gate obligatorio.

Referencias: [resultados](RESULTADOS.md), [504](ANALISIS-CAUSA-RAIZ-504.md), [matriz AppSec](../06-seguridad/MATRIZ-REMEDIACION-APPSEC.md).

## Estrategia e inventario

| Capa | Suites / comando efectivo | Condición |
|---|---|---|
| Estática | `pnpm --dir apps/backend lint`, `build`, `typecheck`; equivalentes `apps/storefront` | Copia limpia y dependencias resueltas desde lockfile. Medusa build genera tipos. |
| Unitaria | Backend `test:unit`; storefront `test:scripts`; backend `test:integration:launcher` valida preflight/aislamiento de runner | Sin datos reales. `pnpm test` raíz no sustituye estas suites. |
| Integración | `test:integration:modules:ephemeral <archivo>`; `test:integration:http:ephemeral <archivo>` | Runner exige exactamente una suite explícita por invocación. CI ejecuta matriz en PostgreSQL 16. |
| E2E campaña | `pnpm --dir apps/storefront test:e2e:campaign` | Chromium y PostgreSQL efímero, fixtures sintéticos, pago manual habilitado solo en LAB, Stripe desactivado. |
| E2E catálogo y Admin | Configs Playwright propios; `e2e/` en ambos workspaces | Antes de arrancar, comprobar base, fixture y puerto. Storefront reutiliza servidores por defecto; no apuntar a DEV persistente. |
| Visual | Captura representativa Playwright y revisión imagen; comparar por viewport y estado | Mockup no es evidencia. Captura no acredita flujo completo. |
| Accesibilidad y rendimiento | Teclado, foco, estados y movimiento reducido; baseline local por ruta y viewport | Pendiente fijar presupuesto, revisar lector de pantalla y ejecutar repetición controlada. |

## Casos

| ID | Escenario y oráculo | Referencia |
|---|---|---|
| CP-001 | Borrador no aparece; contenido publicado y revalidado aparece | `content-store.spec.ts`, `jovy-content.spec.ts` |
| CP-002 | Navegación portada/catálogo/colectivo consistente sin overflow en tamaños meta | `catalog.spec.ts`, capturas Playwright |
| CP-003 | Producto válido visible; bloqueado no vendible y canal inmutable | `commercial-mode.spec.ts`, `commerce-operations.spec.ts` |
| CP-004 | Zoom/swap/layered/none, precedencias y fallo de imagen; Rings y movimiento reducido | `card-visual.spec.ts`, `jovy-product-card-visual.spec.ts` |
| CP-005 | Compra LAB manual o total cero; no confirmar con retorno solo; carrito siguiente válido | `campaign.spec.ts`, `commerce-operations.spec.ts` |
| CP-006 | Cliente legítimo lee/muta recursos, tercero denegado; eliminación y preferencias comprobadas | `campaign.spec.ts` |
| CP-007 | Reserva, stock, promoción y pedido se mantienen correctos bajo concurrencia | `commerce-operations.spec.ts`, [78](../../78-INVENTORY-RESERVAS-Y-CONCURRENCIA.md) |
| CP-008 | Sandbox conectado: confirmado, rechazo, 3DS, webhook y recuperación incierta | [97](../../97-MATRIZ-STRIPE-CHECKOUT-CUENTA.md); diferido |
| CP-009 | Tarifa, entrega, rastreo y fiscalidad contra reglas autorizadas | Propuesta para despliegue futuro |
| CP-010 | Sesión y RBAC/propiedad: permitir al autorizado y denegar al resto | `authz.spec.ts`, suites HTTP de contactos y catálogo |
| CP-011 | 14/14 dos veces con IDs distintos y limpieza comprobable | `run-campaign-e2e.cjs`, Playwright |
| CP-012 | Smoke y restore/rollback reproducibles con datos sintéticos; medir tiempos | `deploy/staging/`, no ejecutado en staging |
| CP-013 | Comparación visual, teclado y rendimiento bajo presupuesto ratificado | Plan pendiente de validación completa |
| CP-014 | Auditoría de producción, resultado de secretos y visibilidad atribuibles al SHA | EV-002, EV-004, EV-006 |

### Gates

- **Staging desplegado: NO-GO.** Faltan acreditación de autorización, infraestructura y recuperación. El CI verde es evidencia de código, no de despliegue.
- **Producción: NO-GO.** Además de lo anterior faltan aceptación comercial, recuperación B1.1, servicios externos y políticas de operación.

### Evidencia de aceptación por recorrido

| Recorrido | Casos | Decisión en este corte |
|---|---|---|
| Publicación y lectura pública | CP-001 | Aceptación técnica HTTP acotada; pendiente repetir edición y publicación desde Admin. |
| Catálogo, canal y operaciones básicas | CP-002, CP-003, CP-007 | Validación LAB por HTTP y escenarios ejecutados; UX y visto bueno operativo pendientes. |
| Presentación visual | CP-004, CP-013 | Resolver 13/13. Falta registrar configuración real y paridad del widget, incluida carga que persiste. |
| Checkout y posventa | CP-005, CP-006, CP-011 | Checkout LAB ejecutado y regresión de carrito verificada por HTTP; E2E post-orden bloqueado. |
| Acceso y secretos | CP-010, CP-014 | Authz HTTP 18/18 en copia limpia. Visibilidad y alcance histórico de exposición quedan abiertos. |
| Servicios externos y continuidad | CP-008, CP-009, CP-012 | Sin evidencia de operación conectada ni recuperación en staging. |

### Preparación de repetición

| Caso | Datos y precondición | Verificación negativa y evidencia |
|---|---|---|
| CP-001 | Página editorial DEMO, editor autorizado y usuario sin permiso | Intento no permitido, borrador ausente; registrar estados Store y Admin por SHA. |
| CP-003, CP-007 | Producto permitido y restringido, variantes con o sin stock, publicación y carrito de canal Jovy | Verificar denegación o exclusión, idempotencia de fixture y consistencia del stock, sin depender del botón visible. |
| CP-004 | Fixture con base/capa/alternativa y otro sin medios; familia con preset y override | Con capa inválida comprobar imagen base; con `none` comprobar ausencia de efecto; con reducción de movimiento comprobar transición efectiva. Distinguir persistencia de previa. |
| CP-005, CP-006, CP-011 | Dos clientes sintéticos, invitado, dirección y lista DEMO; pago LAB | Comprobar que otro cliente no lea pedido ni dirección, que el retorno aislado no confirme y que la cuenta eliminada no acceda. Durante los 14 escenarios, mantener trazas privadas y comprobar limpieza por corrida. |
| CP-010 | Actor Admin autorizado, operador limitado, comprador y usuario anónimo | Evaluar respuestas y cambios persistidos para cada actor, no sólo navegación de menú. |
| CP-013 | Chrome en 1440×900, 1920×1080, 768×1024 y 390×844; medios LAB locales | Revisar scroll horizontal, foco, salto, labels y errores con teclado/lector; con red aislada separar tiempos de compilación, consulta y render. Comparar contra umbral previamente acordado. |
