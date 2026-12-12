# Remediación AppSec — Sprint 2

**Fecha:** 2026-12-12
**Documento base:** `docs/seguridad/AUDITORIA-APPSEC-JOVYCANDY-3.0.md`
**Antecedente:** `docs/seguridad/REMEDIACION-CRITICA-2026-12-12.md`
**Commit de partida:** `3ddd9ad` (`fix(security): harden demo secrets and preflight`)
**Último commit de código validado:** `60e0b2f` (`test(ci): align no-role shell expectations`)
**Ambiente validado:** Docker LAN `jovycandy-share`
**Estado:** hallazgos de Sprint 2 corregidos y validados. CI remoto **verde** en `60e0b2f`. Producción continúa **NO-GO**.

> Este expediente no contiene secretos, tokens, contraseñas, cookies ni enlaces firmados completos. Las capturas y artefactos sensibles quedan fuera del repositorio.

---

## 1. Matriz de hallazgos

| ID | Severidad | Estado | Cambio aplicado | Evidencia |
|---|---|---|---|---|
| P1-03 | Alta | **CERRADO** con excepción demo explícita | `payment-provider-policy.ts` permite solo `pp_stripe_stripe`; `pp_system_default` exige `JOVY_DEMO_MODE=true`, `DEPLOYMENT_ENV=development` y `JOVY_MANUAL_CHECKOUT_FOR_E2E=true`. Se aplica al crear sesión y al completar el carrito. | Backend aislado tipo comercial: sesión manual `400`; `complete` `400 not_allowed`, sin orden. Demo: sesión manual `200`. |
| P2-05 | Alta | **CERRADO** | Proyección pública del pedido invitado y middleware que reemplaza `res.json` solo para actores sin sesión. | `GET /store/orders/:id` devuelve únicamente `id`, totales, estado e items públicos; sin `email`, direcciones, `payment_collections`, metadata, `raw_*`, IDs de pago ni detalle interno. Página `Pedido #40` renderiza sin filtrar datos. |
| P2-07 | Alta | **CERRADO** | Caddy sobrescribe `X-Forwarded-For` y `X-Real-IP`; backend limita login admin/customer por IP e identidad; storefront usa `X-Real-IP` y el último XFF. | 10 intentos fallidos `401`; intento 11 `429` aun rotando `X-Forwarded-For`. Login admin válido `200`. Tests unitarios del limitador y del proxy. |
| P2-08 | Media | **MITIGADO** | Override `exceljs@4.4.0>unzipper@0.12.5`; auditoría de producción con umbral alto en CI. | `pnpm audit --prod --audit-level high` → exit `0`. Quedan 5 avisos moderados fuera del umbral. |
| P3-13 | Baja | **CERRADO** | `prefetch={false}` en enlaces con token; `Referrer-Policy: no-referrer` en pedido, confirmación y retorno; se dejó de registrar la URL de pedido en logs de Next. | Respuesta de `/es/pedido/...` y `/es/checkout/confirmacion` con `Referrer-Policy: no-referrer`; enlace de confirmación sin prefetch. |
| P3-14 | Baja | **CERRADO** | Helper `privateJson` con `Cache-Control: private, no-store` en BFF de cuenta, carrito y errores. | `/api/account` autenticado → `Cache-Control: private, no-store`. |
| P3-15 | Baja | **CERRADO** | Política central de CTA: rutas internas de un solo `/` o HTTPS válido; rechaza `//host`, HTTP, `javascript:`, `data:`, barras invertidas, credenciales y caracteres de control. | Tests de marketing y política de URL: 16/16. |
| P3-17 | Baja | **CERRADO** | `POST /api/cart` valida mismo origen. | Origen externo → `400`; mismo origen → `200`. |
| P2-09 | Media | **ABIERTO** | Requiere decisión del propietario del repositorio; no se modificaron reglas remotas. | Sin cambios en protección de ramas, visibilidad ni políticas de GitHub. |
| P2-11 | Media | **ABIERTO / PARCIAL** | Backups fuera del repo desde Sprint 1; cifrado y copia off-site siguen pendientes de autorización operativa. | No se ejecutaron cambios de infraestructura ni respaldos nuevos. |
| P3-12 | Baja | **ABIERTO** | TLS, CSP, HSTS, XFO y cookies `Secure` dependen del despliegue; la demo sigue en HTTP local. | Riesgo de producción documentado, sin cambios de despliegue. |

---

## 2. Evidencia de validación

### 2.1 P1-03 — política de proveedores de pago

Se clonó la base demo en `jovycandy_security_commercial` y se levantó un backend aislado con `JOVY_DEMO_MODE=false`, `DEPLOYMENT_ENV=development` y `JOVY_MANUAL_CHECKOUT_FOR_E2E=false`. El contenedor y la base se eliminaron al terminar.

| Escenario | Resultado |
|---|---|
| Crear sesión con `pp_system_default` en perfil comercial | `400`; mensaje de proveedor no autorizado |
| Completar carrito con sesión manual en perfil comercial | `400 not_allowed`; sin orden creada |
| Crear sesión manual en demo con flags explícitos | `200` |
| Checkout manual demo por la UI | Llega a “Pago y revisión final” con “Pago manual”; no se confirmó para no crear pedidos |

La política también se aplica en el hook de finalización, por lo que no depende de que el cliente use el storefront.

### 2.2 P2-05 — contrato del pedido invitado

`GET /store/orders/order_...` con token válido respondió `200` con estas claves exactas:

```text
id, display_id, status, total, currency_code, created_at, subtotal,
shipping_total, discount_total, payment_status, fulfillment_status, items
```

Items públicos:

```text
id, title, variant_title, quantity, unit_price, total, thumbnail
```

Comprobaciones negativas:

| Dato | Presente |
|---|---|
| `email` | No |
| `shipping_address` | No |
| `payment_collections` | No |
| `metadata` / `raw_*` / IDs de pago | No |
| `items[].metadata`, `items[].detail`, `variant_id`, `product_id` | No |

La página `Pedido #40` mostró productos, subtotal y total, sin correo, dirección ni datos internos. Un token inválido mostró “No pudimos abrir este pedido” sin filtrar información. Capturas fuera del repositorio:

- `sprint2-03-pedido-final.png`
- `sprint2-02-pedido-invalido.png`

### 2.3 P2-07 — rate limiting y proxies

| Prueba | Resultado |
|---|---|
| 11 intentos de login admin con contraseña incorrecta y `X-Forwarded-For` rotado | `401` × 10, luego `429` |
| `Retry-After` presente en el bloqueo | Sí |
| Login admin válido posterior | `200` |
| Login admin, listado de pedidos y logout por navegador | `200`, pedidos #39/#40 visibles, logout a `/app/login` |
| Tests unitarios del limitador, incluido `X-Real-IP` | 10/10 |

Caddy es la única entrada publicada al backend en el despliegue compartido; el backend no publica el puerto `9000` en `compose.share.yaml`.

### 2.4 P3-13 / P3-14 / P3-15 / P3-17

| Control | Evidencia |
|---|---|
| `Referrer-Policy` | `/es/pedido/...` y `/es/checkout/confirmacion` → `no-referrer` |
| Cache privada | `/api/account` → `Cache-Control: private, no-store` |
| Origen del carrito | `POST /api/cart` con `Origin` externo → `400`; sin origen externo → `200` |
| CTA segura | Acepta `/tienda` y `https://...`; rechaza `//host`, `http://`, `javascript:`, `data:`, `\`, credenciales y control |
| Prefetch | Enlace “Ver estado actualizado” con `prefetch={false}` |

### 2.5 Pruebas locales ejecutadas

| Comprobación | Resultado |
|---|---|
| Backend `tsc --noEmit` | Sin errores |
| Storefront `tsc --noEmit` | Sin errores |
| Backend unitarias | 70 suites, 596 tests, 0 fallos |
| Storefront `test:scripts` | 18/18 |
| Backend build (`medusa build`) | Correcto; 0 errores, 48 warnings existentes |
| Storefront build (`next build`) | Correcto; 98 páginas generadas |
| Imágenes Docker backend/storefront | Reconstruidas y contenedores healthy |
| `pnpm audit --prod --audit-level high` | Exit `0`; 5 moderadas restantes |

---

## 3. Resultado de CI

### Cambios preparados en el workflow

- `permissions: contents: read` en CI y Responsive E2E.
- Secretos efímeros por ejecución para `JWT_SECRET`, `COOKIE_SECRET`, `JOVY_COMMERCE_SECRET` y `JOVY_REVALIDATION_SECRET`; se eliminaron los literales `ci-integration-*`.
- `DEPLOYMENT_ENV=development`, `JOVY_DEMO_MODE=true` y `JOVY_MANUAL_CHECKOUT_FOR_E2E=true` en los jobs de integración que usan el proveedor manual.
- Gitleaks por CLI fijado en `v8.28.0`, con `--redact` y `--exit-code 2`, en lugar de la action que fallaba al subir artefactos.
- Stub de `@/lib/media/public-url` en la prueba de publicación del CMS.
- Override de `unzipper` y auditoría de producción con umbral alto.

El YAML fue parseado localmente: jobs `build`, `static`, `integration-modules`, `integration-http` y `security`; permisos de solo lectura; flags demo presentes en los jobs de integración.

### Estado remoto

**CI verde.** La ejecución [`49006662945`](https://github.com/opdatos-del/jovycandy-store/actions/runs/49006662945), commit `60e0b2f`, terminó con los cinco jobs en `success`:

- Tipos Medusa y build
- Integración de módulos: 50 pruebas
- Integración HTTP (matriz de seguridad): 125 pruebas, 3 omitidas
- Tipos, lint y unitarias: 70 suites, 596 pruebas
- Secretos y dependencias

La ejecución documental posterior `49007118054` (commit `7d606be`) también terminó en `success`.

La primera ejecución del Sprint (`49002762503`) quedó roja por un falso positivo de Gitleaks y por el preflight de `DATABASE_URL`; las ejecuciones intermedias destaparon fixtures de producto sin familia y expectativas de shell sin roles. Todo quedó corregido antes de la ejecución verde.

Commits de cierre:

- `b411e20` controles de Sprint 2;
- `742835a` falso positivo de Gitleaks;
- `62e152c` validación de la contraseña PostgreSQL de CI;
- `0040c5d`, `7c77093` fixtures HTTP con familia de producto;
- `ee86d4a`, `60e0b2f` expectativas del shell sin roles.

El suite HTTP sigue sin ejecutarse localmente en Windows porque el launcher rechaza la ruta de servicios `win32`; CI es la ejecución autoritativa.
---

## 4. Estado de la demo

| Elemento | Estado |
|---|---|
| Gateway | `http://10.110.110.19:8080` |
| Backend | Healthy, imagen final con política de pagos, rate limit y sanitización |
| Storefront | Healthy, imagen con headers privados, `no-referrer` y sin prefetch de tokens |
| Gateway Caddy | Healthy, sobrescribe `X-Forwarded-For` y `X-Real-IP` |
| PostgreSQL | Healthy |
| Pedidos totales | 40 |
| Pedidos #39 y #40 | `pending`, intactos |
| Checkout manual | Funcional; muestra “Pago manual / Pedido de prueba — No se realizará ningún cobro” |
| Admin | Login y logout funcionales; pedidos visibles |
| Pedido invitado | Sanitizado y visible con token válido; token inválido rechazado |
| Carrito de prueba | Vaciado; no se creó ningún pedido nuevo |

---

## 5. Riesgos y pendientes

1. **P2-09 — protecciones de GitHub:** visibilidad, protección de ramas y reglas remotas requieren autorización del propietario.
2. **P2-11 — backups:** falta cifrado y copia off-site; no se ejecutaron cambios operativos.
3. **Dependencias:** quedan 5 avisos moderados; el gate de CI solo falla en `high`. Revisar en el próximo ciclo.
4. **Gitleaks:** el workflow escanea el último commit (`--log-opts=-1`), no todo el historial. Los literales `ci-*` históricos son valores de test no productivos y no se reescribió historia.
5. **Integración HTTP local:** el launcher sigue bloqueado en Windows por la ruta de servicios; CI cubre el suite completo (125 pruebas, 3 omitidas).
6. **Rate limit en proceso:** no se comparte entre réplicas. La demo usa una sola instancia; un despliegue multi-réplica necesita almacenamiento compartido.
7. **Confianza de proxy:** `X-Real-IP` es confiable solo mientras Caddy sea la única entrada al backend. Mantener el puerto `9000` sin publicar.
8. **CTA externas:** se permite cualquier HTTPS válido; la allowlist de hosts queda como decisión de negocio. Los esquemas ejecutables y las rutas protocol-relative están bloqueados.
9. **P3-12:** TLS, CSP, HSTS, XFO y cookies `Secure` siguen siendo riesgos de producción; la demo opera en HTTP local.
10. **Cambios publicados:** el código de Sprint 2 quedó en `dev` (`60e0b2f`); el cierre documental posterior no altera código. El único cambio ajeno sin incluir es `docs/.obsidian/workspace.json`.
