# Auditoría de Seguridad de Aplicaciones — JovyCandy 3.0

**Fecha:** 2026-12-12  
**Ambiente auditado:** demo LAN `jovycandy-share` (`http://10.110.110.19:8080`)  
**Commit:** `fa1bede` (`feat(demo): prepare validated LAN demo`)  
**Rama:** `dev`  
**Tipo de auditoría:** AppSec defensiva, código + configuración + pruebas dinámicas acotadas  
**Dictamen general:** **CRÍTICO** para una LAN compartida en el estado actual. **NO-GO** para producción.

> Este expediente no contiene secretos, tokens, contraseñas ni datos personales. Las evidencias sensibles se conservan fuera del repositorio y se describen redactadas.

---

## 1. Resumen ejecutivo

La aplicación funciona y sus controles de negocio principales están bien construidos: autorización administrativa deny-by-default, comprobación de propiedad de pedidos, tokens HMAC ligados al pedido, validación de importes de pago, límites de subida de archivos, protección CSRF por origen y `SameSite=Lax`, y pruebas unitarias de los mecanismos críticos.

Sin embargo, la demo se está ejecutando con **secretos por defecto publicados en el repositorio** y con **credenciales de administrador por defecto**. Esto permite:

1. **Forjar un JWT de administrador** y acceder a `/admin/*` sin credenciales.
2. **Forjar un JWT de cliente** y consultar datos de cualquier cliente.
3. **Forjar enlaces de pedido invitado** con el secreto comercial por defecto.
4. Iniciar sesión en el Admin con el usuario y contraseña demo publicados.
5. Firmar revalidaciones de caché con el secreto de revalidación por defecto.

El riesgo no es teórico: se confirmó con peticiones HTTP reales y con el navegador. Por tanto, el dictamen previo de “GO CONDICIONADO” debe leerse como **suspendido** hasta rotar los secretos y la contraseña del Admin.

### Conteo de hallazgos

| Severidad | Hallazgos | Confirmados | Parcial / probable | No reproducido |
|---|---:|---:|---:|---:|
| P0 — Crítico | 2 | 2 | 0 | 0 |
| P1 — Alto | 2 | 2 (uno con finalización no ejecutada) | 1 | 0 |
| P2 — Medio | 7 | 7 | 0 | 1 |
| P3 — Bajo | 6 | 5 | 1 | 0 |
| INFO | 12 controles/observaciones | — | — | — |

### Resumen de hallazgos

| ID | Vulnerabilidad | Gravedad | Evidencia | Estado |
|---|---|---|---|---|
| P0-01 | JWT forjable con secreto demo | P0 | Token firmado con default → `/admin/users/me` 200 y `/store/customers/me` 200 | CONFIRMADO |
| P0-02 | Credenciales Admin públicas y MFA off | P0 | Login demo 200; JWT `mfa_enabled:false`; sin rate limit | CONFIRMADO |
| P1-03 | Proveedor manual `pp_system_default` alcanzable por Store API | P1 | Sesión de pago manual 200 sin BFF; no se completó pedido | CONFIRMADO (finalización PROBABLE) |
| P1-04 | Enlaces de pedido de 90 días y secreto demo | P1 | Token forjado para #40 → 200; token alterado/otro pedido → 404 | CONFIRMADO |
| P2-05 | Exceso de campos en pedido invitado | P2 | Respuesta incluye `payment_collections`, IDs y metadata interna | CONFIRMADO |
| P2-06 | `previewUrl` de recuperación en desarrollo | P2 | Código devuelve enlace firmado si el correo coincide y no hay transporte | CONFIRMADO por código |
| P2-07 | Rate limit evadible por XFF; Admin sin límite | P2 | `clientAddress` usa primera XFF; 2 logins fallidos sin 429 | CONFIRMADO |
| P2-08 | Dependencias vulnerables y CI rojo | P2 | `pnpm audit`: 1 high, 5 moderate; run `48972308438` failure | CONFIRMADO / NO REPRODUCIDO |
| P2-09 | Repo público sin protección de ramas | P2 | `visibility:PUBLIC`, `main/dev protected:false`, Actions amplios | CONFIRMADO |
| P2-10 | Bypass de preflight en modo demo | P2 | `NODE_ENV=production` + `DEPLOYMENT_ENV=development` + `MEDUSA_BUILD=true` | CONFIRMADO por configuración |
| P2-11 | Backups staging dentro del repo sin `.gitignore` | P2 | `backup.sh` escribe `deploy/staging/backups/`; no hay exclusión | CONFIRMADO |
| P3-12 | Sin CSP/XFO/HSTS/Referrer-Policy/TLS ni cookies Secure | P3 demo / bloqueante prod | Cabeceras HTTP y cookies observadas | CONFIRMADO |
| P3-13 | Token en URL; `Link` sin `prefetch={false}` | P3 | Token en query; prefetch 404 reportado previamente | CONFIRMADO token / PROBABLE prefetch |
| P3-14 | BFF privado sin `Cache-Control: no-store` | P3 | `/api/account` 200 sin cabecera de caché | CONFIRMADO |
| P3-15 | CTA permite `//host` | P3 | `safeCtaUrl` acepta cualquier `/...` | CONFIRMADO por código |
| P3-16 | Secreto de revalidación demo | P3 | Firma HMAC con default → `POST /api/revalidate` 202 | CONFIRMADO |
| P3-17 | `POST /api/cart` sin comprobación de origen | P3 | Ruta no llama `assertSameOrigin` | CONFIRMADO por código |

### Decisión inmediata

**No presentar la demo en una LAN compartida hasta rotar**, como mínimo:

- `JWT_SECRET`
- `COOKIE_SECRET`
- `JOVY_COMMERCE_SECRET`
- `JOVY_REVALIDATION_SECRET`
- `AUTH_MFA_ENCRYPTION_KEY`
- contraseña del usuario administrador demo
- contraseña de PostgreSQL

La rotación es de configuración, no requiere cambios de código. No se aplicó en esta auditoría porque es una acción de credenciales compartidas y quedó fuera del alcance autorizado.

---

## 2. Versión auditada

| Elemento | Valor |
|---|---|
| Repositorio | `opdatos-del/jovycandy-store` |
| Rama | `dev` |
| Commit | `fa1bede` |
| Gateway | `http://10.110.110.19:8080` |
| Storefront | `/es` |
| Admin | `/app` |
| Backend | Medusa 2.22.6 |
| Storefront | Next.js 16.4.6, React 19.3.1 |
| Base | PostgreSQL 16, `jovycandy_demo` |
| Contenedores | 4 healthy; solo el gateway publicado en `0.0.0.0:8080` |
| Checkout | Manual de laboratorio (`pp_system_default`) |
| Stripe | Deshabilitado (`JOVY_STRIPE_SANDBOX_ENABLED=false`) |
| `NODE_ENV` backend/storefront | `production` |
| `DEPLOYMENT_ENV` backend/storefront | `development` |
| `MEDUSA_BUILD` | `true` (omite preflight de runtime) |

El estado real se verificó antes de empezar: contenedores, commit, variables de entorno, base de datos, rutas HTTP y navegador. No se asumió el estado descrito en reportes anteriores.

---

## 3. Alcance y exclusiones

### Incluido

- Código del backend, storefront, Admin, módulos propios, scripts de demo y despliegue.
- Configuración de Docker Compose, Caddy, variables de entorno y preflight.
- Historial Git y configuración visible de GitHub.
- Dependencias de producción.
- Rutas públicas, autenticación, sesiones, autorización, pedidos invitados, recuperación, carrito, checkout, Admin, subidas y webhooks.
- Pruebas dinámicas acotadas con `curl` y OpenCode Browse MCP.
- Consultas SQL de solo lectura para verificar estado de datos y configuración.

### Excluido o no ejecutado

- Cobros reales, capturas, reembolsos y Stripe live.
- Pruebas destructivas, fuerza bruta, fuzzing masivo, DoS o escaneo activo.
- Modificación de pedidos históricos, catálogo, contenido o taxonomía.
- Rotación de credenciales compartidas, cambios de políticas de GitHub o despliegues.
- Auditoría completa ASVS 5.0 de todos los requisitos; se aplicó base nivel 1 y controles nivel 2 seleccionados.
- Prueba en dispositivo físico distinto al host de la demo.
- Restauración real de respaldos.
- Análisis con Semgrep, CodeQL, Trivy, OSV-Scanner o ZAP: no estaban instalados.

### Efectos secundarios controlados

Para verificar el flujo de pago se creó un **carrito sintético** y una **sesión de pago `pp_system_default`** sin completar el pedido. Después se eliminó la línea del carrito. **No se creó ningún pedido nuevo** y no se modificaron los pedidos #39 ni #40.

---

## 4. Skills y herramientas utilizadas

### Skill de seguridad

Se cargó e aplicó la skill instalada **`security-review`**, orientada a:

- autenticación rota;
- autorización rota y falta de comprobación de propiedad;
- inyección;
- XSS;
- SSRF;
- redirecciones inseguras;
- fuga de secretos;
- exposición de datos sensibles;
- manejo inseguro de archivos;
- ausencia de límites de peticiones;
- dependencias y uso inseguro de paquetes.

La skill aporta una lista de comprobación AppSec y criterios de cierre, pero **no sustituye ASVS 5.0 ni una auditoría completa de todos los capítulos**. No se encontró una skill instalada específica de “OWASP ASVS” o “Threat Modeling”; se complementó con OWASP Top 10, API Security Top 10, WSTG y revisión manual.

### Herramientas ejecutadas

| Herramienta | Uso | Resultado |
|---|---|---|
| Revisión manual de código | Rutas, middleware, authz, tokens, pagos, uploads, CMS | Base principal de hallazgos |
| `pnpm audit --prod --json` | Dependencias de producción | 1 high, 5 moderate |
| `gh` CLI | Visibilidad, ramas, protección, workflows, runs | Repo público, ramas sin protección, CI rojo |
| `curl` | Pruebas HTTP negativas y de configuración | Evidencia de P0/P1/P2 |
| OpenCode Browse MCP | Login Admin, pedido invitado, token inválido, cambio de idioma, consola | Evidencia dinámica |
| Consultas SQL de solo lectura | `payment_provider`, `region_payment_provider`, pedidos | Evidencia de proveedor manual |
| `git log -G` / `git grep` | Historial y archivos versionados | Sin claves live; defaults demo presentes |
| Gitleaks vía CI | Acción fijada por SHA en `ci.yml` | Sin hallazgos de claves live |
| Jest dirigido | `order-access`, `order-recovery`, `payment-integrity`, `runtime-preflight` | 32/32 pruebas pasan |

### Limitaciones declaradas

- Gitleaks no estaba instalado localmente; se usó la ejecución de CI y un escaneo manual con patrones.
- No se ejecutó ZAP ni un escáner DAST completo.
- No se ejecutó un análisis SAST formal (Semgrep/CodeQL).
- No se probó Stripe conectado, webhook real ni operaciones de captura/reembolso.
- No se ejecutó la suite HTTP completa de integración: en CI falló por plantillas de base de datos ausentes, no por un resultado de seguridad concluyente.
- Los secretos y variables de GitHub Actions no pudieron enumerarse con el token disponible; no se expusieron valores. La ausencia de protección de ramas y la visibilidad pública sí se confirmaron.

---

## 5. Metodología OWASP

Se aplicó un enfoque por capas:

1. **Revisión de código y configuración** de todos los límites de confianza.
2. **Pruebas negativas HTTP** de autenticación, autorización, IDOR, tokens, CSRF y exposición de datos.
3. **Pruebas de navegador** con OpenCode Browse MCP para login, sesión, pedido invitado y cambio de idioma.
4. **Revisión de dependencias** con `pnpm audit`.
5. **Revisión de cadena de suministro** con GitHub CLI e historial Git.
6. **Modelo de amenazas STRIDE** acotado a activos de dinero, identidad, PII y Admin.

Referencias:

- OWASP ASVS 5.0: base nivel 1; profundización nivel 2 en autenticación, autorización, datos personales, pagos y Admin.
- OWASP Top 10 2021.
- OWASP API Security Top 10 2023.
- OWASP Web Security Testing Guide.
- Buenas prácticas de Next.js, Medusa y Stripe.

**No se declara conformidad integral con ASVS 5.0.** Varios requisitos no aplican a una demo local o no pudieron probarse sin Stripe, TLS y dispositivo físico.

---

## 6. Modelo de amenazas

### Activos

- Sesiones y JWT de administradores y clientes.
- Datos personales de clientes y solicitudes de contacto.
- Pedidos, importes, estados de pago y direcciones.
- Contenido editorial y medios subidos.
- Credenciales de infraestructura, base de datos y respaldos.
- Reputación de marca y disponibilidad de la demo.

### Actores

- Visitante anónimo.
- Cliente con cuenta.
- Comprador invitado con enlace.
- Administrador global, editor CMS, gestor de producto, ventas.
- Operador de la demo.
- Atacante en la LAN.
- Atacante en Internet si la demo se expone.
- Cadena de suministro (dependencias, GitHub Actions, imágenes).

### Límites de confianza

```text
Navegador
  │  HTTP/HTTPS
  ▼
Caddy (gateway)
  ├── /, /api/revalidate ─────────────► Next.js storefront
  └── /app, /admin, /store, /auth,
      /static, /hooks, /cloud ───────► Medusa backend
                                           │
                                           ├── PostgreSQL
                                           ├── File Module local
                                           ├── Stripe (deshabilitado)
                                           └── Resend/SMTP (opcional)

GitHub público ──► CI ──► imágenes GHCR ──► staging
```

### STRIDE resumido

| Amenaza | Escenario | Control existente | Brecha |
|---|---|---|---|
| Spoofing | Forjar JWT o usar credenciales demo | Firma JWT, roles | Secreto por defecto público; contraseña demo pública |
| Tampering | Alterar carrito, precio, envío o pago | Medusa calcula precios; integridad de pago | Proveedor manual habilitado; sin allowlist de proveedor |
| Repudiation | Niegas acciones administrativas | Auditoría de contactos, authz, CMS | Cobertura variable por módulo |
| Information disclosure | Acceder a pedidos o PII | Token HMAC, allowlist de campos | Secreto demo; campos de pago internos; preview en desarrollo |
| Denial of service | Abuso de login, recuperación, revalidación | Límites en memoria | IP spoofable; Admin sin límite; sin límite de borde |
| Elevation of privilege | Admin no autorizado o cliente impersonado | RBAC deny-by-default; actor_type | JWT forjable por secreto demo |

---

## 7. Superficies de ataque identificadas

| Superficie | Rutas / componentes | Riesgo principal |
|---|---|---|
| Storefront público | `/es`, `/catalogo`, `/productos/*`, `/carrito`, `/checkout` | XSS, open redirect, exposición de datos, CSRF |
| Pedido invitado | `/es/pedido/:id?token=`, `/store/orders/:id` | Token de larga vida, fuga por URL, exceso de campos |
| Recuperación | `/api/orders/recover`, `/store/jovy/orders/recover` | Enumeración, abuso de correo, preview en desarrollo |
| Cuenta | `/api/account/*`, `/store/customers/*` | IDOR, secuestro de sesión, rate limit |
| Admin | `/app`, `/admin/*` | JWT forjable, RBAC, MFA, CSRF, XSS almacenado |
| APIs CMS | `/admin/jovy/*` | Autorización por recurso/operación, IDOR de contactos |
| Uploads | `/admin/jovy/*/media`, `/events/media/video` | MIME falso, SVG/XSS, DoS, path traversal |
| Pagos | `/store/payment-collections`, `/store/carts/:id/complete`, webhooks | Bypass de pago, importes, idempotencia |
| Infraestructura | Caddy, Compose, PostgreSQL, volúmenes | Secretos, puertos, TLS, headers, backups |
| Cadena de suministro | GitHub, Actions, dependencias, GHCR | Repo público, ramas sin protección, dependencias vulnerables |

---

## 8. Vulnerabilidades confirmadas

### P0-01 — Forja de JWT con el secreto demo por defecto

| Campo | Detalle |
|---|---|
| Severidad | **P0 — Crítico** |
| Componente | Medusa Auth / JWT |
| Archivo | `compose.yaml:19`, `apps/backend/medusa-config.ts:33` |
| Endpoint | `/auth/user/emailpass`, `/admin/*`, `/store/*` |
| Estado | **CONFIRMADO** |
| OWASP | A01 Broken Access Control, A02 Cryptographic Failures, A07 Identification and Authentication Failures |

**Escenario defensivo.** El contenedor del backend se ejecuta con el `JWT_SECRET` por defecto documentado en `compose.yaml`. Como el repositorio es público, cualquier persona que pueda alcanzar el gateway conoce el secreto. Con él se puede firmar un JWT HS256 con `actor_type: "user"` y el `actor_id` de un administrador existente, o con `actor_type: "customer"` y el ID de un cliente.

**Evidencia reproducible (redactada).**

1. Se comparó la variable del contenedor con el valor por defecto de `compose.yaml`: coincidencia exacta.
2. Se firmó un JWT con `actor_type: "user"` y el `actor_id` del administrador demo.
3. `GET /admin/users/me` respondió **200** con el perfil del administrador.
4. `GET /admin/products?limit=1` respondió **200**.
5. Se firmó un JWT con `actor_type: "customer"` y el ID de un cliente sintético.
6. `GET /store/customers/me` respondió **200** con el cliente y su correo.

No se incluyen los tokens ni los valores del secreto en este expediente.

**Impacto.** Toma de control total del Admin, lectura y modificación de catálogo, pedidos, clientes, contenido y accesos; impersonación de clientes y acceso a sus pedidos y datos. Es el hallazgo más grave de la auditoría.

**Recomendación.**

- Generar un `JWT_SECRET` aleatorio de al menos 32 bytes para la demo y para cualquier ambiente.
- No reutilizar el valor de `compose.yaml` ni el de `.env.demo.example`.
- Rotar también `COOKIE_SECRET`, `JOVY_COMMERCE_SECRET`, `JOVY_REVALIDATION_SECRET`, `AUTH_MFA_ENCRYPTION_KEY` y la contraseña de PostgreSQL.
- Invalidar sesiones y tokens emitidos antes de la rotación.
- Hacer que el preflight rechace los valores demo incluso cuando `MEDUSA_BUILD=true`.

**Complejidad.** Baja (configuración). **Prioridad.** Inmediata, antes de cualquier demo compartida.

---

### P0-02 — Credenciales de administrador demo públicas y MFA deshabilitado

| Campo | Detalle |
|---|---|
| Severidad | **P0 — Crítico** (demo compartida) |
| Componente | Admin / autenticación |
| Archivo | `compose.yaml:121` |
| Endpoint | `/auth/user/emailpass`, `/auth/session` |
| Estado | **CONFIRMADO** |
| OWASP | A07 Identification and Authentication Failures |

**Escenario defensivo.** El usuario y la contraseña del superadministrador demo están en `compose.yaml` y se usaron para iniciar sesión desde el navegador. El JWT resultante declara `mfa_enabled: false`. Cualquier persona con acceso al repositorio o a la LAN puede iniciar sesión con esas credenciales.

**Evidencia.**

- Login con las credenciales demo: **200** y redirección a `/app/orders`.
- El Admin mostró los pedidos #39 y #40.
- El payload del JWT indicó `mfa_enabled: false`.
- La cookie de sesión `connect.sid` es `HttpOnly` y `SameSite=Lax`, pero en la demo no lleva `Secure`.
- No se observó límite de intentos en `/auth/user/emailpass` (dos intentos incorrectos consecutivos devolvieron 401 sin `Retry-After`).

**Impacto.** Acceso administrativo completo sin credenciales secreta si el atacante conoce el repositorio o la LAN. Combinado con P0-01, la rotación del JWT no basta si la contraseña sigue siendo pública.

**Recomendación.**

- Cambiar la contraseña antes de la demo; no versionar credenciales reales.
- Exigir variables obligatorias y fallar el arranque si faltan, en lugar de usar defaults.
- Habilitar MFA para administradores y exigirla en producción.
- Añadir límite de intentos y bloqueo progresivo en `/auth/*`.
- No publicar el repositorio con credenciales de demo, o rotarlas antes de hacerlo público.

**Complejidad.** Baja. **Prioridad.** Inmediata.

---

### P1-03 — Checkout manual y proveedor `pp_system_default` habilitado en el backend

| Campo | Detalle |
|---|---|
| Severidad | **P1 — Alto** para staging/producción; **informativo** para la demo (checkout manual intencional) |
| Componente | Medusa Payment / Store API |
| Archivos | `apps/storefront/src/lib/medusa/checkout-payment-contract.ts:2`, `apps/backend/src/api/middlewares/validate-cart-payment.ts`, `apps/backend/src/workflows/hooks/jovy-commercial-mode.ts:46` |
| Endpoints | `POST /store/payment-collections`, `POST /store/payment-collections/:id/payment-sessions`, `POST /store/carts/:id/complete` |
| Estado | **CONFIRMADO** hasta creación de sesión; finalización **PROBABLE** (no se completó para no crear pedido) |
| OWASP | A04 Insecure Design, API06 Business Flow, A01 Broken Access Control |

**Escenario defensivo.** El storefront bloquea el pago manual fuera de `DEPLOYMENT_ENV=development`, pero la Store API de Medusa sigue siendo accesible con la publishable key pública. En la base, `pp_system_default` está **habilitado** y vinculado a la región MXN. Un cliente puede crear carrito, añadir líneas, dirección, envío, payment collection y sesión con `pp_system_default` sin pasar por el BFF. La validación del backend comprueba importes y cantidades, pero **no limita el proveedor** a Stripe.

**Evidencia.**

- `payment_provider`: `pp_system_default` con `is_enabled = true`.
- `region_payment_provider`: región MXN vinculada a `pp_system_default` y `pp_stripe_stripe`.
- Prueba directa contra `/store/*` con publishable key:
  - `POST /store/payment-collections` → **200**, importe 354 MXN.
  - `POST /store/payment-collections/:id/payment-sessions` con `provider_id: "pp_system_default"` → **200**.
- No se llamó a `/complete`; por tanto no se creó pedido. La aceptación de la sesión demuestra que el proveedor manual es alcanzable fuera del BFF.
- `validateCartPayment` valida carrito, canal y variantes, pero no el proveedor.
- `assertCartPaymentIntegrity` valida montos y moneda, pero no un allowlist de proveedores.

**Impacto.** En un ambiente desplegado con el proveedor por defecto, un atacante podría crear pedidos sin pago real, consumir inventario y generar operaciones no cobradas. En la demo es intencional, pero la configuración no debe heredarse a staging/producción.

**Recomendación.**

- Deshabilitar `pp_system_default` fuera de `development`.
- Añadir un allowlist de proveedores en `validateCartPayment` y en el hook de finalización: solo `pp_stripe_stripe` en staging/producción; `pp_system_default` solo si `DEPLOYMENT_ENV=development` y una bandera explícita de demo.
- Añadir una prueba de integración que intente completar con `pp_system_default` fuera de desarrollo y espere 403/409.
- Revisar el preflight para que falle si el proveedor manual está habilitado en un ambiente desplegado.

**Complejidad.** Media. **Prioridad.** Antes de staging/producción.

---

### P1-04 — Enlaces de pedido invitado de 90 días y secreto comercial demo forjable

| Campo | Detalle |
|---|---|
| Severidad | **P1 — Alto** (demo); **P2** en producción si el secreto es aleatorio |
| Componente | Token HMAC de pedido invitado |
| Archivos | `apps/storefront/src/lib/commerce/order-access.ts:12`, `apps/backend/src/lib/jovy/order-access.ts:12`, `compose.yaml:23` |
| Endpoints | `/es/pedido/:id?token=`, `GET /store/orders/:id` |
| Estado | **CONFIRMADO** |
| OWASP | A01 Broken Access Control, A02 Cryptographic Failures |

**Escenario defensivo.** El token es un bearer HMAC-SHA256 con payload `{o: orderId, e: exp}`. Es correcto que esté ligado al pedido y que use comparación en tiempo constante. Pero:

- La caducidad es de **90 días**, no de 30 como podría esperarse de una política de enlaces de seguimiento.
- No hay `jti`, versión ni revocación: un enlace filtrado sigue siendo válido hasta expirar.
- El secreto `JOVY_COMMERCE_SECRET` de la demo es el valor por defecto público.
- El token viaja en la query string.

**Evidencia.**

- Con el secreto demo se firmó un token para el pedido #40 y `GET /store/orders/order_...` respondió **200** con estado, importes y líneas.
- Un token para otro `order_` respondió **404**.
- Un token con firma alterada respondió **404**.
- Un token expirado respondió **404**.
- Esto confirma que el binding y la validación funcionan, pero también que el secreto demo permite forjar tokens si se conoce el ID del pedido.

**Impacto.** Exposición de historial de compra, importes, estado de pago y líneas a quien conozca el ID. En producción el ID es opaco y el secreto debe ser aleatorio, pero un enlace de 90 días sin revocación sigue siendo un riesgo si se filtra por historial, logs, capturas o compartición accidental.

**Recomendación.**

- Rotar `JOVY_COMMERCE_SECRET` antes de la demo.
- Reducir la caducidad a 30 días o al plazo aprobado; permitir regeneración/revocación.
- Añadir un identificador de versión o `jti` y una tabla de revocación si el negocio lo requiere.
- Enviar `Referrer-Policy: no-referrer` en `/pedido/*` y confirmación.
- Evitar el token en la URL cuando sea posible (intercambio POST por cookie `HttpOnly`), o al menos limpiar la URL con `history.replaceState` tras cargar.
- No registrar la query string en logs de acceso.

**Complejidad.** Media. **Prioridad.** Inmediata la rotación; media la revocación/30 días.

---

### P2-05 — Exceso de datos en la respuesta de pedido invitado

| Campo | Detalle |
|---|---|
| Severidad | **P2 — Medio** |
| Componente | Backend `/store/orders/:id` |
| Archivo | `apps/backend/src/api/middlewares/ensure-owned-store-order.ts:10-27` |
| Endpoint | `GET /store/orders/:id` |
| Estado | **CONFIRMADO** |
| OWASP | API3 Excessive Data Exposure |

**Escenario defensivo.** El middleware filtra los campos solicitados por raíz permitida. `email` y `shipping_address` se eliminaron correctamente en la prueba. Sin embargo, `*items` expande todos los campos de línea, incluidos IDs internos, metadata y montos internos; además la respuesta incluyó `payment_collections` con IDs, importes autorizados/capturados/reembolsados, aunque no se solicitó explícitamente.

**Evidencia.**

- Petición con `fields=id,status,display_id,total,currency_code,email,shipping_address,*items`.
- Respuesta **200** sin `email` ni `shipping_address`.
- Respuesta con `items[].detail`, IDs internos, `metadata`, `raw_*` y `payment_collections` con IDs y montos.

**Impacto.** No se observó PII directa, pero se exponen identificadores internos y estado financiero más allá de lo necesario para el comprador. Facilita correlación y reconocimiento.

**Recomendación.** Proyección explícita de campos permitidos (no `*items`), sin `payment_collections`, sin `metadata`, sin `raw_*` y sin IDs internos que no use la UI. Añadir una prueba de contrato que falle si aparece un campo no permitido.

**Complejidad.** Baja. **Prioridad.** Antes de producción.

---

### P2-06 — `previewUrl` de recuperación devuelve el enlace firmado en desarrollo

| Campo | Detalle |
|---|---|
| Severidad | **P2 — Medio** en demo; **P3** en producción |
| Componente | Recuperación de pedidos |
| Archivo | `apps/backend/src/api/store/jovy/orders/recover/route.ts:74-76` |
| Endpoints | `POST /api/orders/recover`, `POST /store/jovy/orders/recover` |
| Estado | **CONFIRMADO por código**; no se solicitó el enlace correcto para no generar correo |
| OWASP | A01 Broken Access Control, A07 Identification and Authentication Failures |

**Escenario defensivo.** La recuperación responde 202 de forma genérica y no confirma si el pedido existe. Con correo incorrecto se confirmó la respuesta genérica. Pero cuando el correo coincide y el transporte de correo no entregó, en `DEPLOYMENT_ENV=development` el backend añade `previewUrl` con el enlace firmado completo. En la demo, `DEPLOYMENT_ENV=development`. Por tanto, quien conozca folio y correo puede obtener el enlace sin acceso al buzón.

**Impacto.** En la demo, un participante que conozca el correo de un comprador y el folio secuencial puede abrir su pedido. En producción el `previewUrl` no se devuelve, por lo que el riesgo baja; la posesión del buzón sigue siendo la única prueba de titularidad.

**Recomendación.** Cambiar el flag de preview por una variable explícita de laboratorio (por ejemplo `JOVY_ORDER_RECOVERY_PREVIEW=true`) y no por `DEPLOYMENT_ENV=development`. En producción, nunca devolver el enlace en la respuesta. Considerar un código OTP adicional para pedidos con datos sensibles.

**Complejidad.** Baja. **Prioridad.** Antes de compartir la demo fuera del equipo.

---

### P2-07 — Límites de autenticación evadibles por `X-Forwarded-For` y Admin sin límite

| Campo | Detalle |
|---|---|
| Severidad | **P2 — Medio** |
| Componente | Rate limiting del storefront y login Admin |
| Archivos | `apps/storefront/src/lib/security/rate-limit.ts:50-53`, `apps/backend/src/api/...` (login Medusa) |
| Endpoints | `/api/account`, `/api/account/register`, `/api/account/password/*`, `/auth/user/emailpass` |
| Estado | **CONFIRMADO por código y prueba acotada**; no se ejecutó fuerza bruta |
| OWASP | A07 Identification and Authentication Failures |

**Escenario defensivo.** `clientAddress` toma **la primera** entrada de `x-forwarded-for`. Caddy añade la IP real al final de la cadena, pero no elimina un valor previo del cliente. Un atacante puede enviar `X-Forwarded-For: valor-aleatorio` y obtener una clave de límite distinta en cada intento. Además, el login nativo de Medusa (`/auth/user/emailpass`) no aplica límite: dos intentos incorrectos consecutivos devolvieron 401 sin `Retry-After`.

**Impacto.** Credential stuffing, fuerza bruta y abuso de recuperación/registro desde una sola IP; en el Admin, intentos ilimitados contra la contraseña.

**Recomendación.**

- Usar la IP del socket o la última IP no confiable de la cadena, no la primera.
- Configurar `trusted_proxies` en Caddy y limpiar `X-Forwarded-For` entrante.
- Mover los límites a Redis/WAF/Caddy para que sean distribuidos.
- Añadir límite específico a `/auth/user/emailpass` y bloqueo progresivo.
- Mantener los límites en memoria solo como respaldo local.

**Complejidad.** Media. **Prioridad.** Antes de producción; recomendable antes de demo compartida.

---

### P2-08 — Dependencias vulnerables y job de seguridad en rojo

| Campo | Detalle |
|---|---|
| Severidad | **P2 — Medio** |
| Componente | Dependencias / CI |
| Archivo | `apps/backend/package.json` (`exceljs`), `pnpm-lock.yaml`, `.github/workflows/ci.yml:201` |
| Estado | **CONFIRMADO** el advisory; **NO REPRODUCIDO** el exploit |
| OWASP | A06 Vulnerable and Outdated Components |

`pnpm audit --prod` reportó:

| Advisory | Paquete | Severidad | Versión | Corregido | Ruta |
|---|---|---|---|---|---|
| GHSA-2756-j7rr-9464 | `unzipper` | **High** | 0.10.14 | >=0.12.5 | `exceljs@4.4.0` |
| GHSA-c6wh-w8c3-cv3g | `glob` | Moderate | 14.0.2 | >=14.0.6 | múltiples rutas Medusa |
| GHSA-1251594 | `glob` | Moderate | 14.0.2 | >=14.0.6 | múltiples rutas |
| GHSA-1113715 | `ajv` | Moderate | 8.13.0 | >=8.18.0 | Medusa/umzug |
| GHSA-1119441 | `uuid` | Moderate | 9.0.1 | >=11.1.1 | Medusa |
| GHSA-1250194 | `i18next` | Moderate | 23.7.11 | >=26.3.4 | Admin |

**Alcance real.** `exceljs` se usa solo para **escribir** XLSX de contactos; no se encontró una ruta que lea ZIPs subidos por el usuario. `ajv`, `uuid`, `i18next` y `glob` son dependencias transitivas de Medusa/Admin/build. No se demostró una ruta de explotación en la aplicación. Aun así, el job `security` de CI falla por el high, por lo que la puerta de seguridad está en rojo.

**Evidencia CI.** Run `48972308438` (commit `fa1bede`):

- `Secretos y dependencias`: **failure** en `pnpm audit --prod --audit-level high`; Gitleaks se ejecutó antes sin hallazgos.
- `Integración HTTP`: **failure** por 4 suites y 39 tests, con errores de plantillas de base de datos `...-template` inexistentes.
- `Tipos, lint y unitarias`: **failure** por 7 pruebas de scripts del storefront (`Unexpected import: @/lib/media/public-url`).
- `Tipos Medusa y build`: **success**.
- `Integración de módulos`: **success**.

**Recomendación.**

- Actualizar `exceljs` o forzar `unzipper >=0.12.5` con un override revisado; regenerar lockfile y probar exportaciones.
- Actualizar transitivas cuando Medusa lo permita; no hacer actualizaciones masivas sin pruebas.
- Corregir los scripts del storefront y la infraestructura de tests HTTP para que CI vuelva a verde.
- Mantener Gitleaks y `pnpm audit` como gates obligatorios.

**Complejidad.** Media. **Prioridad.** Antes de producción; el high debe resolverse o documentarse como no alcanzable con aprobación.

---

### P2-09 — Repositorio público sin protección de ramas y permisos de Actions amplios

| Campo | Detalle |
|---|---|
| Severidad | **P2 — Medio** |
| Componente | GitHub / cadena de suministro |
| Archivos | `.github/workflows/ci.yml`, configuración del repositorio |
| Estado | **CONFIRMADO** |
| OWASP | A05 Security Misconfiguration, A08 Software and Data Integrity Failures |

**Evidencia.**

- `gh repo view`: `visibility: PUBLIC`, `isPrivate: false`.
- `main` y `dev`: `protected: false`.
- Actions: `allowed_actions: all`; `sha_pinning_required: false` (aunque los workflows fijan SHA manualmente).
- `ci.yml` no declara `permissions:`; el token por defecto puede ser más amplio de lo necesario.
- El repositorio público contiene los defaults de demo y el password del Admin.

**Impacto.** Cualquiera puede leer el código y los defaults; no hay revisión obligatoria ni protección contra pushes directos; un workflow o acción comprometida tendría más margen del necesario.

**Recomendación.**

- Hacer el repositorio privado o rotar todos los defaults antes de mantenerlo público.
- Proteger `main` y `dev`: PR obligatorio, revisión, checks requeridos, prohibición de force-push.
- Declarar `permissions: contents: read` en CI y permisos mínimos por job.
- Restringir acciones permitidas y exigir SHA pinning.
- Revisar secretos/variables de Actions y entornos.

**Complejidad.** Baja. **Prioridad.** Antes de producción.

---

### P2-10 — El modo demo puede saltar el preflight y trasladarse a producción

| Campo | Detalle |
|---|---|
| Severidad | **P2 — Medio** |
| Componente | Configuración de runtime |
| Archivos | `compose.yaml:9-23`, `apps/backend/medusa-config.ts:17-19`, `apps/storefront/src/lib/medusa/checkout-payment-contract.ts:4-20` |
| Estado | **CONFIRMADO** por configuración; no explotado |
| OWASP | A05 Security Misconfiguration |

**Escenario defensivo.** `compose.yaml` ejecuta `NODE_ENV=production` con `DEPLOYMENT_ENV=development`, `MEDUSA_BUILD=true` y secretos demo. `medusa-config.ts` omite `assertRuntimePreflight` cuando `MEDUSA_BUILD=true`. Ese bypass es razonable para el build, pero si el mismo valor llega al runtime de un servidor expuesto, se saltan las comprobaciones de secretos, CORS, HTTPS, base de datos y almacenamiento. El storefront, además, habilita checkout manual con `DEPLOYMENT_ENV=development`.

**Impacto.** Una copia accidental de `compose.yaml` a un host público podría arrancar sin TLS, con cookies sin `Secure`, secretos demo y checkout manual. No es una vulnerabilidad de la demo aislada, pero es un riesgo de traslado a producción.

**Recomendación.**

- Separar el bypass de build (`npm_lifecycle_event=build`) del runtime; no aceptar `MEDUSA_BUILD=true` como sustituto del preflight en un servidor.
- Exigir una variable explícita `JOVY_DEMO_UNSAFE=true` para el modo demo y rechazarla si `DEPLOYMENT_ENV=production`.
- Hacer que el preflight falle si `DEPLOYMENT_ENV=development` y `NODE_ENV=production`, salvo la bandera demo explícita.
- No publicar `compose.yaml` como plantilla de despliegue.

**Complejidad.** Baja. **Prioridad.** Antes de producción.

---

### P2-11 — Respaldos de staging dentro del repositorio y sin exclusión en Git

| Campo | Detalle |
|---|---|
| Severidad | **P2 — Medio** |
| Componente | Operación / protección de datos |
| Archivo | `deploy/staging/backup.sh:10` |
| Estado | **CONFIRMADO** por código; no hay respaldos versionados actualmente |
| OWASP | A02 Cryptographic Failures, A05 Security Misconfiguration |

**Escenario defensivo.** `backup.sh` escribe `postgres.sql.gz`, `media.tgz`, `redis.tgz` y `staging-data.tgz` en `deploy/staging/backups/<timestamp>`. `.gitignore` no excluye `deploy/staging/backups/`. El repositorio es público. Un operador que ejecute el script y haga `git add -A` podría versionar un dump con PII, solicitudes de contacto y datos de pedidos.

**Impacto.** Fuga de datos personales y secretos operativos a GitHub; los respaldos también contienen datos de clientes y posiblemente tokens.

**Recomendación.**

- Añadir `deploy/staging/backups/` a `.gitignore` y una comprobación en CI que falle si aparece un dump.
- Guardar respaldos fuera del repositorio, cifrados, con permisos 600/700 y retención definida.
- No incluir `.env.staging` ni secretos en los respaldos.
- Probar restauración en un entorno aislado antes de declarar el respaldo válido.

**Complejidad.** Baja. **Prioridad.** Antes de ejecutar respaldos de staging.

---

### P3-12 — Ausencia de cabeceras de seguridad, TLS y cookies `Secure` en la demo

| Campo | Detalle |
|---|---|
| Severidad | **P3 — Bajo** en demo; **bloqueante** en producción |
| Componente | Caddy / Next.js / cookies |
| Archivos | `deploy/demo/Caddyfile`, `apps/storefront/next.config.ts:19-23`, `compose.yaml` |
| Estado | **CONFIRMADO** por cabeceras HTTP |
| OWASP | A05 Security Misconfiguration, A02 Cryptographic Failures |

**Evidencia.**

- Respuesta del storefront sin `Content-Security-Policy`, `X-Frame-Options`, `Strict-Transport-Security`, `Referrer-Policy` ni `Permissions-Policy`.
- `X-Powered-By: Next.js` y `X-Powered-By: Express`.
- Demo sobre HTTP; cookies de carrito/cuenta sin `Secure` por `DEPLOYMENT_ENV=development`.
- `connect.sid` del Admin: `HttpOnly; SameSite=Lax`, sin `Secure` en la demo.
- `next.config.ts` solo aplica `Referrer-Policy: no-referrer` a `/checkout/retorno`.

**Impacto.** En la demo aislada el riesgo es acotado; en producción faltan defensas contra clickjacking, sniffing, fuga de referrer y downgrade. Los tokens y credenciales viajan sin TLS en la LAN.

**Recomendación.**

- Caddy: TLS, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP compatible con Next y `frame-ancestors`.
- Cookies `Secure` y, si aplica, prefijo `__Host-`.
- Eliminar `X-Powered-By`.
- Mantener HTTP solo en loopback o en una LAN explícitamente aislada.

**Complejidad.** Baja. **Prioridad.** Antes de producción; recomendable antes de demo compartida.

---

### P3-13 — Token de pedido en URL y prefetch sin `prefetch={false}`

| Campo | Detalle |
|---|---|
| Severidad | **P3 — Bajo** |
| Componente | Confirmación / pedido invitado |
| Archivos | `apps/storefront/src/app/[locale]/checkout/confirmacion/page.tsx:145`, `apps/storefront/src/lib/commerce/order-access.ts` |
| Estado | Token en URL **CONFIRMADO**; 404 de prefetch **PROBABLE** (hallazgo previo, no reejecutado en esta sesión) |
| OWASP | A01 Broken Access Control, A02 Cryptographic Failures |

**Escenario defensivo.** El enlace “Ver estado actualizado” usa un `Link` con token en la query. No tiene `prefetch={false}`. Un informe previo observó que el prefetch RSC pierde el token y produce 404. En esta auditoría se confirmó que el enlace real funciona y que el token se conserva al cambiar de idioma; no se reprodujo el 404 de prefetch con el navegador.

**Impacto.** Solo ruido de consola/red y una petición 404; no se observó fuga de datos. El token queda en historial y puede quedar en logs si se habilitan.

**Recomendación.**

- Añadir `prefetch={false}` al `Link` de confirmación.
- `Referrer-Policy: no-referrer` en `/pedido/*`.
- Limpiar la query con `history.replaceState` una vez cargado el pedido, si el producto lo permite.
- No registrar query strings con token.

**Complejidad.** Baja. **Prioridad.** Mejora.

---

### P3-14 — Respuestas privadas del BFF sin `Cache-Control: no-store`

| Campo | Detalle |
|---|---|
| Severidad | **P3 — Bajo** |
| Componente | BFF de cuenta |
| Archivos | `apps/storefront/src/app/api/account/route.ts`, `orders/route.ts`, `addresses/route.ts` |
| Estado | **CONFIRMADO** por cabeceras |
| OWASP | A04 Insecure Design, A05 Security Misconfiguration |

**Evidencia.** `GET /api/account` con un token de cliente aceptado por el backend respondió **200** con datos de cliente, sin `Cache-Control`. Caddy no cachea por defecto, pero un proxy intermedio o una configuración futura podría hacerlo.

**Recomendación.** Añadir `Cache-Control: private, no-store` y `Vary: Cookie` a todas las respuestas autenticadas del BFF. Igual para pedidos, direcciones, listas, avisos y suscripciones.

**Complejidad.** Baja. **Prioridad.** Antes de producción.

---

### P3-15 — URL de CTA permite `//host` (redirección externa)

| Campo | Detalle |
|---|---|
| Severidad | **P3 — Bajo** |
| Componente | Marketing / banners |
| Archivo | `apps/backend/src/lib/jovy/marketing.ts:8-13` |
| Estado | **CONFIRMADO** por código; no explotado |
| OWASP | A01 Broken Access Control, A03 Injection (UI redress) |

`safeCtaUrl` acepta cualquier valor que empiece por `/` o `https://`. Un valor como `//evil.example` empieza por `/` y el navegador lo interpreta como URL protocol-relative externa. Solo un administrador puede crear contenido, pero una cuenta comprometida o un error operativo podría publicar un enlace de phishing.

**Recomendación.** Parsear la URL y aceptar solo rutas same-origin que empiecen por un único `/`, o HTTPS absoluto con host permitido. Añadir prueba de contrato para `//`, `\\`, `javascript:` y `data:`.

**Complejidad.** Baja. **Prioridad.** Mejora.

---

### P3-16 — Secreto de revalidación demo permite invalidar caché

| Campo | Detalle |
|---|---|
| Severidad | **P3 — Bajo** |
| Componente | Revalidación CMS |
| Archivos | `compose.yaml:37`, `apps/storefront/src/app/api/revalidate/route.ts` |
| Estado | **CONFIRMADO** |
| OWASP | A05 Security Misconfiguration |

Con el secreto demo se firmó un `POST /api/revalidate` y se obtuvo **202** con `{"revalidated":["jovy-content"]}`. El endpoint solo permite la etiqueta `jovy-content` y tiene límite de cuerpo/ventana, pero un atacante puede forzar revalidaciones repetidas.

**Recomendación.** Rotar el secreto; limitar el endpoint por IP/ventana; considerar una lista de fuentes firmadas y un nonce. No es un riesgo de datos, sino de disponibilidad/coste.

**Complejidad.** Baja. **Prioridad.** Rotación inmediata; rate limit antes de producción.

---

### P3-17 — `POST /api/cart` sin comprobación de origen

| Campo | Detalle |
|---|---|
| Severidad | **P3 — Bajo** |
| Componente | BFF de carrito |
| Archivo | `apps/storefront/src/app/api/cart/route.ts` |
| Estado | **CONFIRMADO** por código |
| OWASP | A01 Broken Access Control |

`POST /api/cart` crea un carrito sin `assertSameOrigin`. No permite añadir líneas ni fijar precios, pero un sitio externo podría inicializar un carrito en el navegador de la víctima (CSRF de baja consecuencia). Las demás mutaciones de carrito sí validan origen.

**Recomendación.** Aplicar `assertSameOrigin` también a `POST /api/cart`; usar `SameSite=Lax` ya ayuda, pero la comprobación explícita es barata.

**Complejidad.** Baja. **Prioridad.** Mejora.

---

### INFO — Controles que sí funcionaron

Estos controles se revisaron y no mostraron una vulnerabilidad explotable en el alcance:

- **RBAC deny-by-default:** `/admin/*` exige usuario; rutas Jovy no inventariadas se deniegan; `actor_type` distinto de `user` recibe 401. Un token de cliente contra `/admin/products`, `/admin/orders` y `/admin/jovy/authz/roles` devolvió **401**.
- **IDOR de pedidos:** con un actor cliente distinto al titular, `GET /store/orders/:id` devolvió **404** sin datos.
- **API keys secretas:** un `x-medusa-access-token` falso contra `/admin/products` devolvió **401**.
- **Token de pedido:** binding al `order_`, firma alterada, token expirado y token de otro pedido devolvieron **404**; el token válido devolvió solo campos permitidos (sin correo ni dirección).
- **CSRF de origen:** `POST /api/account` y `/api/orders/recover` con `Origin: https://evil.example` o `Sec-Fetch-Site: cross-site` devolvieron **400** “Origen de solicitud no permitido”.
- **Uploads:** se validan tamaño, firma binaria, MIME declarado y decodificación con `sharp`; SVG está bloqueado; nombres se generan con UUID; video/GIF tiene límite y lock.
- **Pagos:** `assertCartPaymentIntegrity` compara total, moneda, importe de colección y sesión; el hook cubre finalizaciones internas. No se observó manipulación de importes.
- **SQL:** no se encontraron consultas concatenadas con entrada de usuario; los `db.raw` revisados son estáticos. Los filtros de contactos usan parámetros.
- **XSS:** no hay `dangerouslySetInnerHTML` ni `innerHTML` en el código de aplicación; React escapa contenido. Los enlaces CMS se validan parcialmente (ver P3-15).
- **Secretos live:** no se encontraron claves Stripe live ni claves privadas en el historial; los `sk_live_`/`whsec_` encontrados son fixtures de pruebas. Los defaults demo sí son secretos reales para esta instancia.
- **Pruebas unitarias:** 32/32 pasan en `order-access`, `order-recovery`, `payment-integrity` y `runtime-preflight`.
- **Datos:** pedidos #39 y #40 intactos; no se creó pedido nuevo; no se modificó catálogo ni taxonomía.

---

## 9. Hallazgos pendientes de validación

| Tema | Motivo | Cómo validarlo |
|---|---|---|
| Stripe real: captura, reembolso, webhook, idempotencia | Stripe deshabilitado en la demo | Laboratorio aislado con claves test y webhook firmado |
| Proveedor manual en staging/producción | No hay base desplegada conectada | Arrancar staging y repetir la prueba de `payment-sessions`/`complete` esperando bloqueo |
| RBAC con usuario de baja privilegia | No se creó un usuario sintético adicional para no alterar datos | Ejecutar `authz.spec.ts` en base efímera y repetir por HTTP |
| Suite HTTP completa | CI falló por plantillas de base ausentes | Reparar infraestructura de tests y ejecutar `test:integration:http` |
| MFA | Deshabilitada | Configurar enrolment y probar login sin segundo factor |
| TLS/cabeceras en staging | No hay despliegue público | Revisar Caddy staging y cabeceras reales |
| Restauración de respaldos | No se restauró para no tocar datos | Restaurar en PostgreSQL/volumen aislado y comparar |
| Dispositivo físico LAN | No disponible | Smoke test desde otro equipo de la LAN |
| ZAP/SAST/fuzzing | Herramientas no instaladas | Ejecutar en copia aislada con autorización |
| Backups en Git | No se ejecutó `backup.sh` | Revisar `.gitignore` y ejecutar backup en copia |

---

## 10. Riesgos de secretos y configuración

| Elemento | Estado | Riesgo | Acción |
|---|---|---|---|
| `JWT_SECRET` | Default demo, confirmado en contenedor | **P0** forja de admin/cliente | Rotar ya |
| `COOKIE_SECRET` | Default demo | Firma de sesión predecible | Rotar ya |
| `JOVY_COMMERCE_SECRET` | Default demo | Forja de enlaces de pedido | Rotar ya |
| `JOVY_REVALIDATION_SECRET` | Default demo | Revalidación no autorizada | Rotar ya; rate limit |
| `AUTH_MFA_ENCRYPTION_KEY` | Default demo | Clave de MFA conocida si se habilita | Rotar ya |
| `POSTGRES_PASSWORD` | Default demo | Acceso local si se publica el puerto | Rotar; no publicar |
| Password Admin | Default público | **P0** login admin | Cambiar ya |
| Stripe live keys | No encontradas | — | Mantener fuera de Git |
| Fixtures `sk_test`/`whsec` | En tests | Falsos, no live | Mantener como fixtures |
| Historial Git | Defaults demo y fixtures | Los defaults siguen siendo válidos en la demo | Rotar, no solo borrar del historial |
| Backups staging | En ruta del repo, sin ignore | PII en Git | Ignorar/cifrar/fuera del repo |
| GitHub | Repo público, ramas sin protección | Supply chain / exposición | Privado o protecciones |
| CI | Audit high y tests en rojo | Gate de seguridad no confiable | Corregir y exigir verde |

**Historial Git.** Se revisaron los commits que contienen los patrones `sk_live_`, `rk_live_` y `whsec_` (`c822eeb`, `696b983`, `2eadd1c`, `ad1f931`). Los hits corresponden a fixtures de pruebas, expresiones regulares y documentación, no a claves live. También se confirmó que los defaults demo y el password demo están en el historial; rotarlos es necesario aunque se limpien los archivos actuales.

**Nota importante:** Gitleaks no marcó los defaults demo porque son valores de baja entropía y están en archivos de ejemplo/compose. Eso **no significa** que sean seguros: en esta instancia son los secretos reales del runtime.

### 10.1 Fugas de información confirmadas

| Fuga | Datos | Vector | Estado |
|---|---|---|---|
| Forja de JWT | Acceso a perfil Admin, productos y perfil de cliente | Secreto demo público | CONFIRMADO |
| Forja de enlace de pedido | Estado, importes y líneas de un pedido si se conoce el ID | Secreto comercial demo | CONFIRMADO |
| Pedido invitado | IDs internos y `payment_collections` | Respuesta de `/store/orders/:id` | CONFIRMADO |
| Recuperación | Enlace firmado completo | `previewUrl` en `development` | CONFIRMADO por código |
| Backups staging | Dump de PostgreSQL, medios y datos | `backups/` dentro del repo | RIESGO CONFIRMADO (sin dump actual) |
| Cabeceras | Versión de Next/Express | `X-Powered-By` | CONFIRMADO |
| Admin shell | HTML del Admin sin autenticar | `/app` responde 200; API 401 | INFO (no datos) |

No se encontraron datos personales reales expuestos a Internet durante esta auditoría; la demo solo publica el gateway en la LAN. Tampoco se encontraron claves live de Stripe ni claves privadas en el historial.

---

## 11. Riesgos de autenticación y autorización

### Autenticación

- **Admin:** JWT HS256, TTL 24 h; sesión `connect.sid` de 10 h; MFA deshabilitada; sin rate limit nativo; contraseña demo pública.
- **Cliente:** JWT en cookie `HttpOnly`, `SameSite=Lax`, 7 días; token bearer hacia Medusa; sin revocación central visible; rate limit por IP/email evadible por XFF.
- **Invitado:** token HMAC de 90 días; sin revocación; secreto demo forjable.
- **Recuperación:** respuesta genérica; rate limit en memoria; `previewUrl` en desarrollo.
- **CSRF:** `assertSameOrigin` en mutaciones principales; `SameSite=Lax`; `POST /api/cart` sin origen (P3).

### Autorización

- **Positivo:** RBAC deny-by-default, inventario de endpoints, separación de bandejas de contactos, comprobación de tipo real en el handler, `actor_type` obligatorio, revocación en siguiente petición, límites de delegación.
- **Negativo:** forja de JWT por secreto demo (P0); IDOR de pedidos bloqueado (404); token de pedido ligado al pedido; API keys secretas rechazadas.
- **Pendiente:** prueba dinámica con un usuario de baja privilegia real; la suite `authz.spec.ts` cubre 401, denegación por defecto, aislamiento de bandejas, delegación y API keys, pero no se ejecutó completa por el fallo de infraestructura de CI.

### Sesiones

- Cookies `HttpOnly` y `SameSite=Lax`; `Secure` solo en producción/staging, no en demo HTTP.
- Sin `__Host-`; sin rotación de sesión explícita tras login (Medusa emite nuevo token/sesión).
- Sin límite de sesiones concurrentes ni revocación global visible.

---

## 12. Riesgos comerciales y financieros

| Tema | Estado | Riesgo | Comentario |
|---|---|---|---|
| Checkout manual | Activo en demo | Intencional | No cobra; no debe llegar a producción |
| `pp_system_default` | Habilitado y ligado a MXN | **P1** bypass de pago en producción | Allowlist y deshabilitar fuera de desarrollo |
| Stripe sandbox | Deshabilitado | No probado | No se ejecutaron cobros |
| Captura/reembolso | No probado | Duplicados/estado inconsistente | Requiere laboratorio Stripe |
| Webhooks | No probados | Replay/firma | Medusa/Stripe validan; verificar en staging |
| Importes | Validados en BFF y hook | Bajo | `assertCartPaymentIntegrity` compara total/moneda |
| Idempotencia de finalización | Reintento seguro | Bajo | `completeCartWorkflow` devuelve pedido existente |
| Pedido #40 | Autorizado, no capturado | Evidencia | No se alteró; #39 intacto |
| Inventario | No se completó pedido sintético | Bajo | El carrito sintético se limpió |

### 12.1 Catálogo, carrito y checkout

| Control | Resultado | Evidencia / nota |
|---|---|---|
| Productos DRAFT o fuera de sales channel | PASS por diseño | `filterRestrictedProducts`, `filterRestrictedProductVariants`, `assertVariantsSellable`; pruebas de integración de modo comercial |
| Variante de otro producto | PASS | El BFF envía `variant_id`; Medusa valida contra el carrito y el canal |
| Precio enviado por el cliente | PASS | El BFF solo acepta `variant_id` y `quantity`; Medusa calcula precio |
| Cantidad | PASS | `parseQuantity` limita entero 1–99; inventario/backorder se valida en servidor |
| Cupones | PASS | Medusa valida código, vigencia y elegibilidad; no se acepta precio manual |
| Envío | PASS | El BFF envía `option_id`; Medusa valida opción/región; el importe se recalcula |
| Propiedad del carrito | Parcial | Cookie `jovy_cart_id` opaca y no firmada; un ID filtrado es bearer. No se encontró fuga remota del ID. |
| Checkout manual | Riesgo de producción | Ver P1-03: `pp_system_default` alcanzable por Store API |
| Idempotencia de finalización | PASS | Reintento seguro y prueba de no duplicación en integración |
| Importes de pago | PASS | `assertCartPaymentIntegrity` compara total, moneda y sesión |

### 12.2 Stripe y operaciones financieras

| Control | Estado | Observación |
|---|---|---|
| Separación test/live | PASS por código | `stripe-sandbox` exige `sk_test_`/`rk_test_`; rechaza live y bases no locales |
| Claves en repositorio | PASS | No se encontraron claves live; fixtures de test |
| Firma de webhook | NO PROBADO | Se delega en el provider de Medusa/Stripe; no hay Stripe activo |
| Idempotencia de eventos | NO PROBADO | Requiere laboratorio con eventos duplicados/retrasados |
| Asociación pago-pedido | PASS por código | `matchingStripeSession` valida monto, moneda, `livemode:false`, metadata y sesión |
| Captura/reembolso | NO PROBADO | No se ejecutaron operaciones financieras |
| Doble captura/reembolso | NO PROBADO | Requiere prueba en sandbox |
| Estados inconsistentes | PARCIAL | `assertCartPaymentIntegrity` cubre importes; estados post-webhook no probados |

**Conclusión comercial:** la demo es apta para mostrar el flujo manual sin cobro; **no** es apta para procesar pagos comerciales mientras el proveedor manual siga habilitado y no se pruebe Stripe de extremo a extremo.

---

## 13. Recomendaciones priorizadas

### Inmediatas (antes de cualquier LAN compartida)

1. Rotar `JWT_SECRET`, `COOKIE_SECRET`, `JOVY_COMMERCE_SECRET`, `JOVY_REVALIDATION_SECRET`, `AUTH_MFA_ENCRYPTION_KEY` y `POSTGRES_PASSWORD`.
2. Cambiar la contraseña del superadministrador demo y no versionarla.
3. Reiniciar backend/storefront y invalidar sesiones/tokens emitidos.
4. Confirmar que el gateway no está expuesto más allá de la LAN prevista (`0.0.0.0:8080` solo si es necesario).
5. Revisar que no existan respaldos con PII dentro del repositorio.

### Antes de producción

1. Deshabilitar `pp_system_default` y añadir allowlist de proveedores en validación y finalización.
2. Habilitar MFA para Admin y rate limiting en `/auth/*`.
3. Corregir la confianza en `X-Forwarded-For` y mover límites a un almacén compartido/WAF.
4. TLS, HSTS, CSP, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`, `Permissions-Policy` y cookies `Secure`.
5. Resolver dependencias vulnerables y dejar CI verde (audit, HTTP, scripts).
6. Proteger ramas, permisos mínimos de Actions y, preferiblemente, repositorio privado.
7. Ignorar/cifrar respaldos y probar restauración aislada.
8. Reducir la vida del token de pedido o añadir revocación; eliminar `previewUrl` fuera de un flag local explícito.
9. Proyectar campos del pedido invitado sin `payment_collections` ni metadata interna.
10. Añadir `Cache-Control: private, no-store` a respuestas autenticadas.
11. Validar CTA URLs contra `//host` y esquemas peligrosos.
12. Añadir `prefetch={false}` y `Referrer-Policy: no-referrer` en pedido/confirmación.
13. Probar Stripe test de extremo a extremo, incluyendo webhook, captura y reembolso.

### Acciones que requieren autorización expresa

- Rotar secretos y contraseñas compartidas de la demo y de staging.
- Invalidar sesiones/tokens emitidos y reiniciar contenedores.
- Cambiar visibilidad del repositorio, protección de ramas o permisos de Actions.
- Deshabilitar `pp_system_default` o cambiar la configuración de pagos.
- Modificar `pnpm-workspace.yaml`, lockfile o dependencias que afecten el Admin.
- Actualizar políticas de retención, backups o cifrado.
- Ejecutar pruebas con Stripe test, webhooks o datos de staging.

### Mejoras recomendadas

- MFA obligatoria para superadmin y para roles con acceso a pedidos/PII.
- Alertas de auditoría para cambios de roles, exports y accesos a pedidos.
- Revisión periódica de dependencias y SBOM.
- Pruebas de seguridad automatizadas (SAST/DAST) en CI.
- Runbook de rotación de secretos y de respuesta a incidentes.
- Revisión de retención/purga de contactos y backups.

---

## 14. Matriz de remediación

| ID | Acción | Responsable | Esfuerzo | Verificación | Prioridad |
|---|---|---|---|---|---|
| P0-01 | Rotar secretos y JWT | Operación | Bajo | Token forjado con default debe dar 401 | Inmediata |
| P0-02 | Cambiar password Admin; MFA | Operación | Bajo | Login con password anterior debe fallar | Inmediata |
| P1-03 | Deshabilitar `pp_system_default` fuera de dev | Backend | Medio | `payment-sessions` con system debe dar 403 | Producción |
| P1-04 | Rotar commerce secret; 30 días/revocación | Backend/Storefront | Medio | Token forjado debe dar 404; expiración correcta | Inmediata/Producción |
| P2-05 | Proyección explícita de pedido invitado | Backend | Bajo | Respuesta sin campos internos | Producción |
| P2-06 | Preview solo con flag local | Backend | Bajo | Sin `previewUrl` en staging/prod | Demo compartida |
| P2-07 | IP confiable y rate limit Admin | Storefront/Infra | Medio | 429 tras N intentos; XFF spoof no evade | Producción |
| P2-08 | Actualizar `unzipper`/deps; CI verde | Backend | Medio | `pnpm audit --prod` sin high; CI success | Producción |
| P2-09 | Protección de ramas/permisos | Repo owner | Bajo | `protected: true`; `permissions` mínimos | Producción |
| P2-10 | Eliminar bypass de preflight en runtime | Backend | Bajo | Arranque con defaults debe fallar | Producción |
| P2-11 | Ignorar/cifrar backups | Operación | Bajo | `git status` no ve dumps; restore aislado | Staging |
| P3-12 | Headers/TLS/cookies Secure | Infra | Medio | Headers presentes; cookies Secure | Producción |
| P3-13 | `prefetch={false}`/Referrer-Policy | Storefront | Bajo | Sin 404 de prefetch; sin referrer | Mejora |
| P3-14 | `Cache-Control` en BFF | Storefront | Bajo | Respuestas privadas con no-store | Producción |
| P3-15 | Validar CTA URL | Backend | Bajo | `//evil` rechazado | Mejora |
| P3-16 | Rate limit revalidación | Storefront | Bajo | 429 por abuso | Staging |
| P3-17 | `assertSameOrigin` en cart POST | Storefront | Bajo | Origen cruzado 400 | Mejora |

---

## 15. Criterios de verificación posterior

### Secretos y configuración

- [ ] `JWT_SECRET`, `COOKIE_SECRET`, `JOVY_COMMERCE_SECRET`, `JOVY_REVALIDATION_SECRET` y `AUTH_MFA_ENCRYPTION_KEY` son aleatorios y distintos entre sí.
- [ ] Un JWT firmado con el valor de `compose.yaml` recibe 401.
- [ ] El login con la contraseña demo anterior falla.
- [ ] `pnpm audit --prod --audit-level high` no reporta high.
- [ ] Gitleaks sigue pasando en CI y no hay defaults reales en archivos de ejemplo.
- [ ] `deploy/staging/backups/` está ignorado y no hay dumps versionados.

### Autorización

- [ ] Sin token: `/admin/*` y `/admin/jovy/*` → 401.
- [ ] Token de cliente: `/admin/*` → 401.
- [ ] Cliente A no puede leer pedido de cliente B → 404.
- [ ] API key secreta falsa → 401.
- [ ] Token de pedido alterado/expirado/otro pedido → 404.
- [ ] Token de pedido válido no devuelve email, dirección, `payment_collections` ni metadata interna.

### Pagos

- [ ] En staging/producción, `pp_system_default` está deshabilitado o no vinculado a la región.
- [ ] `POST /store/payment-collections/.../payment-sessions` con system provider → 403/409.
- [ ] `POST /store/carts/:id/complete` sin pago Stripe válido → 403/409.
- [ ] Total manipulado después de crear sesión → 409.
- [ ] Webhook Stripe con firma inválida → 400/401.
- [ ] Reembolso/captura duplicados no generan doble operación.

### Infraestructura y navegador

- [ ] HTTPS/HSTS/CSP/XFO/Referrer-Policy/Permissions-Policy presentes.
- [ ] Cookies de sesión con `Secure`, `HttpOnly`, `SameSite`.
- [ ] `X-Forwarded-For` spoof no evade rate limit.
- [ ] Login Admin responde 429 tras el límite.
- [ ] Confirmación sin 404 de prefetch.
- [ ] Pedido invitado sin token → 404; token válido → 200; cambio ES/EN conserva token.
- [ ] Admin login/logout sin errores de consola.
- [ ] Backup restaurado en entorno aislado y comparado.

### CI

- [ ] `Tipos Medusa y build` success.
- [ ] `Tipos, lint y unitarias` success.
- [ ] `Integración de módulos` success.
- [ ] `Integración HTTP` success.
- [ ] `Secretos y dependencias` success.
- [ ] `main` y `dev` protegidas; PR obligatorio.

---

## 16. Evidencia local

Las evidencias se guardaron fuera del repositorio, en:

```text
C:\Users\opdatos\AppData\Local\Temp\opencode\
```

| Evidencia | Contenido |
|---|---|
| `jovy-evidence\sec-01-pedido-token-invalido.png` | Pedido con token inválido: “No pudimos abrir este pedido” |
| `jovy-evidence\40-e2e-home.png` … `63-e2e-pedido-sin-token.png` | Evidencia E2E previa |
| `jovy-audit-prod.json` | Salida JSON de `pnpm audit --prod` |
| `jovy-admin-session-cookies.txt` | Atributos de cookie de sesión Admin (valores redactados en este informe) |
| `jovy-forged-jwt.txt` | Token de prueba usado para confirmar P0-01 (no se publica) |
| `jovy-forged-customer-jwt.txt` | Token de prueba de cliente (no se publica) |
| `jovy-security-payment-probe.mjs` | Secuencia de prueba de payment collection/sesión manual |
| `jovy-revalidate-probe.cjs` | Prueba de firma de revalidación con secreto demo |

**No se versionaron tokens, cookies, dumps ni capturas con datos personales.** Las capturas de pantalla se conservan locales.

---

## 17. Dictamen final

### ¿La versión actual tiene vulnerabilidades confirmadas que impedirían presentarla en una LAN confiable?

**Sí, en el estado actual.** La demo funciona, pero los secretos y credenciales por defecto permiten a cualquier persona con acceso al repositorio o a la LAN:

- forjar un JWT de administrador;
- iniciar sesión con la contraseña demo;
- impersonar clientes;
- forjar enlaces de pedido;
- firmar revalidaciones.

Por tanto:

- **LAN compartida con personas que puedan conocer el repositorio o la red:** **NO-GO** hasta rotar secretos y contraseña.
- **LAN estrictamente aislada, de una sola persona, sin exposición y con riesgo aceptado:** la demo puede mostrarse, pero sigue siendo una configuración insegura y no debe promocionarse como lista.

### ¿Está preparada desde seguridad para exponerse públicamente y procesar pagos comerciales?

**No. Producción: NO-GO.** Bloqueantes vigentes:

- secretos y contraseña demo;
- proveedor manual `pp_system_default` habilitado;
- MFA y rate limiting insuficientes;
- HTTP/TLS y cabeceras de seguridad;
- tokens de pedido de 90 días sin revocación;
- exposición de campos internos;
- dependencias vulnerables y CI de seguridad en rojo;
- ramas sin protección y repo público;
- respaldos potencialmente versionables;
- Stripe real, webhook, captura y reembolso no probados;
- ausencia de cierre formal de ASVS, accesibilidad, rendimiento y operación.

**No se declara “100 % seguro” ni conformidad ASVS completa.** La evaluación es de diagnóstico y debe repetirse después de las correcciones.

---

## 18. Registro de cambios de esta auditoría

- Se creó este expediente en `docs/seguridad/AUDITORIA-APPSEC-JOVYCANDY-3.0.md`.
- No se modificó código de aplicación, configuración, datos comerciales, pedidos, catálogo, taxonomía ni credenciales.
- No se hizo commit ni push.
- `docs/.obsidian/workspace.json` no se tocó.
- El carrito sintético de prueba se limpió; no se creó pedido.
