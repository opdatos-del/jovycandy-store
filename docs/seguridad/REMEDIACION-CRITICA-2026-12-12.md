# Remediación de vulnerabilidades críticas — JovyCandy 3.0

**Fecha:** 2026-12-12  
**Documento base:** `docs/seguridad/AUDITORIA-APPSEC-JOVYCANDY-3.0.md`  
**Commit de partida:** `fa1bede`  
**Ambiente intervenido:** Docker LAN `jovycandy-share`  
**Estado:** P0 cerrados y verificados. Producción continúa **NO-GO**.

> Este expediente no contiene secretos, tokens, contraseñas ni enlaces firmados. Los valores nuevos viven en `.env` local, ignorado por Git. Las evidencias sensibles se conservan fuera del repositorio.

---

## 1. Versión intervenida

| Elemento | Valor |
|---|---|
| Gateway | `http://10.110.110.19:8080` |
| Storefront | `/es` |
| Admin | `/app` |
| Backend | Medusa 2.22.6, imagen reconstruida |
| Storefront | Next.js 16.4.6, imagen reconstruida |
| PostgreSQL | 16.10, rol `jovy` con contraseña rotada |
| Contenedores | 4 healthy |
| Checkout | Manual de laboratorio |
| Stripe | Deshabilitado |
| Modo demo | `JOVY_DEMO_MODE=true` explícito |
| Preview de recuperación | `JOVY_ORDER_RECOVERY_PREVIEW=false` |

No se modificaron los pedidos #39 ni #40. No se eliminaron volúmenes. No se hizo commit ni push.

---

## 2. Hallazgos corregidos

| ID | Estado anterior | Corrección | Prueba | Estado final |
|---|---|---|---|---|
| P0-01 | JWT forjable con secreto público | `JWT_SECRET` y `COOKIE_SECRET` nuevos; preflight rechaza defaults; tokens viejos invalidados | JWT viejo → 401; login nuevo Admin → 200; `/admin/users/me` → 200 | **CERRADO** |
| P0-02 | Credenciales Admin públicas y MFA off | Contraseña Admin rotada; script rechaza la contraseña demo; factor TOTP disabled eliminado; MFA key rotada | Contraseña vieja → 401; nueva → 200; logout → `/app/login` | **CERRADO** |
| P1-04 | Enlaces de pedido forjables con secreto comercial público | `JOVY_COMMERCE_SECRET` rotado; sin fallback público; token viejo invalidado; segundo rotado final tras exposición en log local | Token con secreto viejo → 404; token nuevo → 200; token alterado → 404 | **CERRADO** |
| P2-06 | `previewUrl` en desarrollo | Flag explícito `JOVY_ORDER_RECOVERY_PREVIEW`, default `false`, solo demo/development | Recuperación con correo correcto → `{accepted:true}` sin `previewUrl` | **CERRADO** |
| P2-10 | Preflight evadible con `MEDUSA_BUILD=true` | Preflight corre en runtime; solo el comando de build queda exento; modo demo explícito | Runtime con defaults + `MEDUSA_BUILD=true` → exit 1; runtime válido → healthy | **CERRADO** |
| P3-16 | Secreto de revalidación demo | `JOVY_REVALIDATION_SECRET` rotado en backend y storefront | Firma con default viejo → 401; firma actual → 202 | **CERRADO** |
| P2-11 | Backups staging dentro del repo | `.gitignore` excluye `deploy/staging/backups/`; respaldos nuevos fuera del repo | `git check-ignore`/status sin dumps | **MITIGADO** (cifrado/off-site pendiente) |

### Hallazgos que permanecen abiertos

| ID | Tema | Estado |
|---|---|---|
| P1-03 | `pp_system_default` sigue habilitado para la demo manual | **ABIERTO** como riesgo de producción; intencional en demo |
| P2-05 | Pedido invitado expone `payment_collections` e IDs internos | **ABIERTO** |
| P2-07 | Rate limiting y confianza en proxies | **ABIERTO** |
| P2-08 | Dependencias vulnerables y CI rojo | **ABIERTO** |
| P2-09 | Repo público sin protección de ramas | **ABIERTO** |
| P3-12 | TLS, CSP, HSTS, XFO, cookies Secure en demo HTTP | **ABIERTO** como riesgo de producción |
| P3-13 | Token de pedido en URL y prefetch | **ABIERTO** (TTL 90 días en código) |
| P3-14 | BFF privado sin `Cache-Control: no-store` | **ABIERTO** |
| P3-15 | CTA permite `//host` | **ABIERTO** |
| P3-17 | `POST /api/cart` sin comprobar origen | **ABIERTO** |

No se cerró ningún hallazgo sin evidencia. Los P0 no se declaran cerrados por “HTTP 200”: se probó rechazo de credenciales/tokens viejos, aceptación de credenciales nuevas, integridad de pedidos y restauración de respaldo.

---

## 3. Cambios de código y configuración

### Preflight y runtime

- `apps/backend/src/lib/jovy/runtime-preflight.ts`
  - Lista de secretos públicos/demo conocidos.
  - Rechazo de vacíos, placeholders, baja entropía, longitud insuficiente y reutilización.
  - `JOVY_DEMO_MODE` solo con `DEPLOYMENT_ENV=development`.
  - `JOVY_ORDER_RECOVERY_PREVIEW` solo en demo explícito.
  - `isBuildCommand()`: únicamente `npm_lifecycle_event=build` o el comando `build` omiten el preflight. `MEDUSA_BUILD=true` ya no lo omite.
- `apps/backend/src/lib/jovy/runtime-configuration.ts`
  - Campo `demoMode`; el flag demo no se acepta en staging/producción.
- `apps/backend/medusa-config.ts`
  - Usa `isBuildCommand()` y elimina el bypass por `MEDUSA_BUILD`.
- `apps/backend/src/lib/jovy/order-access.ts`
  - Sin fallback local público; rechaza secretos comerciales públicos; fail-closed sin secreto.
- `apps/backend/src/api/store/jovy/orders/recover/route.ts`
  - `previewUrl` solo con `JOVY_ORDER_RECOVERY_PREVIEW=true`, `JOVY_DEMO_MODE=true` y development.
- `apps/storefront/src/lib/medusa/checkout-payment-contract.ts`
  - Checkout manual/Stripe exige `JOVY_DEMO_MODE=true`.
  - `hasCommerceSigningSecret` rechaza defaults y valores de baja entropía.
- `apps/storefront/src/lib/medusa/cookie-security.ts`
  - Sin fallback de secreto; cookies HTTP solo con modo demo explícito.
- `apps/storefront/src/app/api/revalidate/route.ts`
  - Rechaza el secreto público/placeholder con 503.
- `apps/backend/src/scripts/create-superadmin.ts`
  - Rechaza la contraseña demo pública histórica.

### Compose y operación

- `compose.yaml`
  - `POSTGRES_PASSWORD`, `JWT_SECRET`, `COOKIE_SECRET`, `JOVY_COMMERCE_SECRET`, `JOVY_REVALIDATION_SECRET`, `AUTH_MFA_ENCRYPTION_KEY`, `DEMO_ADMIN_PASSWORD` son obligatorios (`:?`).
  - `JOVY_DEMO_MODE` obligatorio.
  - `JOVY_ORDER_RECOVERY_PREVIEW=false` por defecto.
  - `MEDUSA_BUILD` retirado.
  - `JOVY_REVALIDATION_SECRET` disponible también en backend para el preflight.
- `compose.local.yaml`
  - Sin defaults de PostgreSQL ni secreto comercial.
- `.env.demo.example` y `.env.example`
  - Plantillas sin valores utilizables; instrucciones de generación.
- `scripts/demo/generate-demo-env.ps1`
  - Genera `.env` con secretos aleatorios independientes sin imprimirlos.
- `compose.containment.yaml`
  - Overlay temporal para publicar el gateway solo en `127.0.0.1`.
- `.gitignore`
  - Excluye `deploy/staging/backups/`.

### Documentación

- `docs/110-DOCKER-PRESENTACION-LOCAL.md` y `docs/76-AUDITORIA-CONFIGURACION-MEDUSA.md` actualizados para reflejar que `MEDUSA_BUILD` ya no omite el preflight.

---

## 4. Rotaciones ejecutadas

No se imprimieron valores.

| Credencial | Acción | Estado |
|---|---|---|
| `JWT_SECRET` | Rotado, aleatorio 64 URL-safe | Aplicado |
| `COOKIE_SECRET` | Rotado, aleatorio 64 URL-safe | Aplicado |
| `JOVY_COMMERCE_SECRET` | Rotado; segundo rotado final para invalidar token expuesto en log local | Aplicado |
| `JOVY_REVALIDATION_SECRET` | Rotado en backend/storefront | Aplicado |
| `AUTH_MFA_ENCRYPTION_KEY` | Rotado | Aplicado |
| `POSTGRES_PASSWORD` | Rotado en `.env` y `ALTER ROLE` dentro de PostgreSQL | Aplicado |
| Contraseña Admin | Rotada mediante `AUTH.updateProvider`; login nuevo verificado | Aplicado |
| Factor TOTP disabled + 10 códigos | Eliminados para no conservar cifrado con clave pública | Aplicado; requiere reenrolamiento |
| `JOVY_DEMO_MODE` | `true` explícito | Aplicado |
| `JOVY_ORDER_RECOVERY_PREVIEW` | `false` | Aplicado |

### PostgreSQL

- Se verificó que el cambio de `POSTGRES_PASSWORD` no altera una base existente por sí solo.
- Se ejecutó `ALTER ROLE "jovy" WITH PASSWORD ...` dentro del contenedor.
- Prueba desde otro contenedor en la red Compose:
  - contraseña anterior → autenticación fallida (exit 2);
  - contraseña nueva → conexión correcta (exit 0).
- El backend arrancó healthy con la contraseña nueva.

### MFA

- Existía **1 factor TOTP** y **10 códigos de recuperación**, con estado `disabled`.
- Se eliminaron únicamente esos registros de la identidad Admin antes de rotar la clave.
- No se tocaron identidades de clientes.
- El Admin deberá reenrolar MFA si se activa; no hay pérdida de acceso porque MFA no estaba exigido.

### Contención

- Antes de la rotación se aplicó `compose.containment.yaml`: gateway en `127.0.0.1:8080`.
- Se confirmó que `10.110.110.19:8080` dejó de responder durante la ventana.
- Tras cerrar y validar los P0 se retiró la contención y se restauró `0.0.0.0:8080` con secretos nuevos.
- No se modificó firewall del host ni reglas de otras aplicaciones.

---

## 5. Pruebas negativas

| Prueba | Resultado |
|---|---|
| JWT Admin firmado con secreto público anterior | **401** |
| JWT cliente firmado con secreto público anterior | **401** |
| Cookie de sesión Admin anterior | **401** |
| Contraseña Admin anterior | **401** |
| Token de pedido firmado con secreto comercial anterior, vigente | **404** |
| Token de pedido alterado | **404** |
| Token de otro pedido | **404** |
| Token inválido en UI | “No pudimos abrir este pedido” |
| Firma de revalidación con secreto anterior | **401** |
| Runtime con defaults + `MEDUSA_BUILD=true` | **exit 1**, preflight enumera JWT/COOKIE/COMMERCE/REVALIDATION/MFA |
| Contraseña PostgreSQL anterior desde otro contenedor | **fallo de autenticación** |
| Pedido invitado con correo correcto y preview deshabilitado | **202** `{accepted:true}`, sin `previewUrl` |

### Pruebas positivas

| Prueba | Resultado |
|---|---|
| Login Admin con contraseña nueva | **200** |
| `/admin/users/me` con token nuevo | **200** |
| Login cliente sintético verificado | **200** |
| Cliente autenticado intenta `/admin/users/me` | **401** |
| Token nuevo de pedido #40 | **200** |
| Enlace nuevo abre exclusivamente #40 | **200** |
| Cambio ES/EN conserva token | **PASS** |
| Pedido invitado no muestra correo, teléfono ni dirección | **PASS** |
| Pedidos #39/#40 intactos | **PASS**, 40 pedidos totales |
| Restauración del dump pre-remediación en PostgreSQL aislado | **PASS**, 40 pedidos y #39/#40 presentes |

---

## 6. Resultado de OpenCode Browse MCP

| Recorrido | Resultado |
|---|---|
| Inicio `/es` | **PASS**; 54 imágenes, sin errores de consola; imágenes locales 200 |
| Catálogo / producto | **PASS**; Ositos Surtidos, variantes 170/250/500 g |
| Carrito | **PASS**; 250 g agregado, carrito con 1 producto |
| Checkout manual | **PASS**; datos, envío estándar $99 y “Pago manual — Pedido de prueba — No se realizará ningún cobro” |
| Admin login | **PASS**; sesión nueva, `/app/orders` con #39/#40 |
| Admin logout | **PASS**; redirección a `/app/login` |
| Admin productos | **PASS**; `/app/products` carga |
| Pedido nuevo #40 | **PASS**; estado, importes y líneas; sin PII en UI |
| Enlace inválido | **PASS**; “No pudimos abrir este pedido” |
| ES/EN en pedido | **PASS**; token conservado |
| Consola final | 0 errores en Admin y pedido |

**Nota de manejo de secretos:** para no escribir la contraseña nueva en las llamadas de Browse, el login Admin se ejecutó con un harness local (`127.0.0.1:9999`) que hizo la petición de autenticación y entregó al navegador la cookie de sesión. El harness se detuvo al terminar y no forma parte del código de la aplicación.

**Nota sobre el token de pedido:** una URL con token quedó registrada en el log local de la herramienta Browse. Por eso se hizo una **segunda rotación** de `JOVY_COMMERCE_SECRET`; ese token quedó inválido. El enlace definitivo para #40 se generó después y se guardó fuera del repositorio en:

```text
C:\Users\opdatos\AppData\Local\Temp\opencode\jovy-order40-final-link.txt
```

No se incluyó el token en este expediente.

---

## 7. Disponibilidad y estado de la demo

| Servicio | Estado |
|---|---|
| Gateway | healthy, `0.0.0.0:8080` |
| Backend | healthy |
| Storefront | healthy |
| PostgreSQL | healthy |
| `/health/ready` | 200 |
| `/es` | 200 |
| `/app/login` | 200 |
| Imagen de producto local | 200 |

La demo volvió a estar disponible en la LAN después de cerrar los P0. La exposición es HTTP, sin TLS, con checkout manual y sin cobros reales. **No debe exponerse a Internet.**

---

## 8. Respaldos y recuperación

Directorio:

```text
C:\Users\opdatos\AppData\Local\Temp\opencode\jovy-remediation-2026-12-12\
```

| Archivo | SHA-256 |
|---|---|
| `jovycandy_demo-pre-remediation.sql.gz` | `6083584E0BCA23DC81619BCEE245228D982E371028D436AB4C9E2D6632E9180B` |
| `media-pre-remediation.tar.gz` | `E8E0D3E6100AE5277E720625BBEB918D95A781E4076A0D2263F029069806F76E` |
| `jovycandy_demo-post-remediation.sql.gz` | `23E2B6E8F0B5FBEC4F16968A4B887EA96FD19395836E92872CEA4E134C87833C` |
| `media-post-remediation.tar.gz` | `E8E0D3E6100AE5277E720625BBEB918D95A781E4076A0D2263F029069806F76E` |

También se conservaron copias de `compose.yaml`, `compose.share.yaml`, `Caddyfile` y los archivos de runtime modificados.

**Prueba de recuperación:** el dump pre-remediación se restauró en un contenedor PostgreSQL aislado (`jovy-restore-verify`) y se verificaron 40 pedidos, incluidos #39 y #40. El contenedor temporal se eliminó. No se restauró sobre la base original.

**Procedimiento si la rotación deja sin acceso:**

1. No borrar el volumen `jovycandy-share_postgres-data`.
2. Detener solo backend/storefront.
3. Revisar `docker logs` del backend para confirmar si el fallo es de contraseña o preflight.
4. Restaurar `.env` desde la copia protegida local o reejecutar `ALTER ROLE` con la contraseña vigente.
5. Arrancar `postgres`, luego `backend` y `storefront` con `--no-deps` para no disparar `seed`.
6. Si el problema es de datos, restaurar el dump solo en una base/volumen aislado y comparar; no hacer `down -v`.

---

## 9. Riesgos todavía abiertos

1. **P1-03:** `pp_system_default` sigue habilitado y puede usarse por Store API directa. En demo es intencional; en producción es bloqueante.
2. **P2-05:** el pedido invitado aún devuelve `payment_collections` e IDs internos; no se observó PII, pero es exposición innecesaria.
3. **P2-07:** rate limiting en memoria y confianza en `X-Forwarded-For`; Admin sin límite de login.
4. **P2-08:** `pnpm audit --prod` sigue con 1 high y 5 moderate; CI de seguridad sigue rojo.
5. **P2-09:** repositorio público y ramas sin protección.
6. **P2-11:** `.gitignore` ya excluye backups de staging, pero falta cifrado, retención y almacenamiento fuera del host.
7. **P3-12:** demo HTTP sin CSP/HSTS/XFO/cookies `Secure`; no apto para producción.
8. **P3-13:** el código sigue emitiendo tokens de 90 días; el enlace final de prueba se generó a 30 días, pero la constante no cambió.
9. **MFA:** el factor anterior era `disabled` y se eliminó; el Admin debe reenrolar si se activa MFA.
10. **Stripe:** no se probaron cobros, captura, reembolso ni webhooks reales.

---

## 10. Dictamen actualizado

### Demo LAN

**GO CONDICIONADO** para una LAN de confianza, con estas condiciones:

- No exponer a Internet.
- Mantener checkout manual y no realizar cobros reales.
- Usar los secretos nuevos de `.env`; no reutilizar los valores históricos.
- Aceptar que P2-05, P2-07 y P3 siguen abiertos.
- Reenrolar MFA si se va a exigir.

Los P0 que impedían la demo quedaron cerrados y verificados.

### Producción

**NO-GO.** Bloqueantes vigentes:

- `pp_system_default` habilitado.
- Dependencias high/moderate y CI de seguridad en rojo.
- Rate limiting y MFA no cerrados.
- Sin TLS/cabeceras de seguridad.
- Exposición de campos del pedido invitado.
- Repositorio público sin protecciones.
- Stripe real, webhook, captura y reembolso no probados.
- Respaldos sin cifrado/almacenamiento off-site.
- P3 de caché, CSRF y CTA pendientes.

No se declara “100 % seguro” ni conformidad ASVS completa.

---

## 11. Registro de cambios de esta remediación

- Se creó este expediente.
- Se modificaron código, configuración, plantillas, documentación y `.gitignore`.
- Se creó `.env` local con secretos nuevos; está ignorado por Git.
- No se hizo commit ni push.
- No se modificó `docs/.obsidian/workspace.json`.
- No se eliminaron volúmenes ni pedidos.
- El carrito sintético de checkout quedó sin líneas; no se creó pedido.
- El factor MFA disabled y sus códigos se eliminaron con autorización.
