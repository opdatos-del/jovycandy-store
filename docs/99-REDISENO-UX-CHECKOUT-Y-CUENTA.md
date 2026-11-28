# Rediseño UX/UI de checkout y espacio del cliente

**Estado:** Fase 0 ejecutada · Fases 1–10 implementadas y probadas en laboratorio ·
Stripe conectado pendiente de rotación de claves. Rama
`feat/campaign-2-stabilization`, base publicada `2eadd1c`. Esta segunda
pasada está sin commit ni push.

**Segunda pasada:** carrito, drawer y auditoría de accesibilidad en
[100-AUDITORIA-UX-INTEGRAL.md](100-AUDITORIA-UX-INTEGRAL.md).

Este documento es operativo: registra qué se verificó, qué evidencia existe y en qué
orden se implementará el rediseño. No sustituye a `71-UX-UI-ECOMMERCE.md`,
`96-PAGOS-SANDBOX-REQUISITOS-Y-CONTRATO.md` ni `97-MATRIZ-STRIPE-CHECKOUT-CUENTA.md`.

---

## 1. Fase 0 — seguridad y entornos

### 1.1 Credenciales comprometidas

Una clave secreta de Stripe se expuso en el chat del reporte anterior. Se trata como
**comprometida** y no se reprodujo, ni se leyó, ni se registró su valor en ningún
momento de esta sesión.

Credenciales afectadas (solo nombres, nunca valores):

| Variable | Dónde vive | Estado |
|---|---|---|
| `STRIPE_API_KEY` (`sk_test_…`/`rk_test_…`) | `apps/backend/.env` (fuera de Git) | **Rotar** |
| `STRIPE_WEBHOOK_SECRET` (`whsec_…`) | `apps/backend/.env` | **Rotar** (emitido por el listener de la CLI) |
| `STRIPE_PUBLISHABLE_KEY` (`pk_test_…`) | `apps/storefront/.env` | Rotar por higiene; no es secreta |

Comprobaciones realizadas sin imprimir valores:

- El árbol de trabajo no contiene claves reales. Los únicos aciertos del patrón
  `sk_test_`/`pk_test_`/`whsec_` están en `apps/backend/src/lib/jovy/__tests__/stripe-sandbox.test.ts`
  y `apps/storefront/scripts/checkout-payment.test.cjs`, y son fixtures de prueba.
- `.env` nunca estuvo versionado: `git log --all -- apps/*/.env` no devuelve commits;
  solo se versionan `.env.example`.
- `git log -S'sk_live_'` no encuentra claves live en el historial.

Rotación (la ejecuta el operador, en su panel, nunca en este repositorio):

1. Stripe Dashboard → sandbox de JovyCandy → Developers → API keys → *Roll* de la
   clave secreta. Invalidar la anterior, no solo crear otra.
2. Regenerar el signing secret: `stripe listen` con la clave nueva y volcar el
   `whsec_…` resultante en `apps/backend/.env`.
3. Actualizar `STRIPE_PUBLISHABLE_KEY` del mismo sandbox en `apps/storefront/.env`.
4. Verificar que el sandbox nuevo/tarjeta de prueba siguen funcionando con
   `pnpm --dir apps/backend test:unit` y el contrato offline de
   `stripe-sandbox.test.ts` (no usa red).
5. Registrar en el gestor de secretos del equipo qué clave quedó activa y desde qué
   fecha. No pegar valores en tickets, chats ni reportes.

### 1.2 Opt-in contra la base de desarrollo: retirado

`JOVY_STRIPE_SANDBOX_ALLOW_SHARED_DATABASE` ya no es un permiso. En
`apps/backend/src/lib/jovy/stripe-sandbox.ts`:

- Si la variable vale `true`, el arranque **falla** con
  `JOVY_STRIPE_SANDBOX_ALLOW_SHARED_DATABASE está retirado…`.
- Sin la variable, los puertos `5432` y `55432` siguen rechazados y el sandbox exige
  PostgreSQL local con puerto explícito, sin parámetros en la URL.

Cobertura: `stripe-sandbox.test.ts` prueba ambos puertos con y sin la variable
retirada (25 pruebas del archivo, en verde). Documentación alineada en
`docs/02-CONFIGURACION-LOCAL.md` y `docs/96-PAGOS-SANDBOX-REQUISITOS-Y-CONTRATO.md`.

> Verificado en esta sesión: `apps/backend/.env` apunta a
> `jovycandy_prototipo_medusa` en `127.0.0.1:5432`, sin
> `JOVY_STRIPE_SANDBOX_ALLOW_SHARED_DATABASE` y con
> `JOVY_STRIPE_SANDBOX_ENABLED=false`. El storefront también quedó con el
> sandbox desactivado. El puerto `56943` sigue ocupado por el cluster huérfano
> del launcher; no se detuvo ni eliminó.

### 1.3 Laboratorio PostgreSQL del puerto 56943

No es un laboratorio persistente: es un **cluster efímero huérfano** del launcher de
integraciones.

- Proceso `postgres.exe` (PID 16936) con
  `-D %LOCALAPPDATA%\JovyCandy\integration-runs\031f920b-5724-4eb0-97ec-021517529cda\data`.
- `run.json` lo identifica como `jovy_it_031f920b57244eb097ec`, puerto 56943,
  estado `created` (la limpieza nunca se ejecutó).
- Ese directorio contiene `backend.env.before`, `storefront.env.before` y
  `admin.env`. Nada en el repositorio escribe esos ficheros: los generó una sesión
  manual anterior que respaldó `apps/*/.env` antes de apuntarlos al laboratorio.

Consecuencia: **no se puede afirmar** que `apps/backend/.env` apunte hoy a la base de
desarrollo y no a ese cluster. Verificación pendiente (el operador, porque `.env`
está protegido para el agente):

```powershell
Select-String -Path apps/backend/.env -Pattern '^DATABASE_URL=' |
  ForEach-Object { ($_.Line -replace '://[^@]*@','://<oculto>@') }
```

Debe mostrar `127.0.0.1:5432` (desarrollo) o un puerto de laboratorio propio. Si
muestra `56943`, restaurar desde `backend.env.before` antes de seguir.

No se detuvo ni eliminó el cluster: la propiedad no está confirmada por el operador.
Cuando se decida, la vía es la del launcher (`pg_ctl -D <data> -m fast stop`) sobre
ese directorio, nunca `taskkill` sobre `postgres.exe`.

### 1.4 `superadmin:create`

El script era local-only pero no pedía confirmación y podía reescribir la contraseña
de una identidad existente con solo conocer el correo. Endurecido en
`apps/backend/src/scripts/create-superadmin.ts`:

- Exige `--confirm=local-lab`; sin esa marca no ejecuta nada.
- Sigue rechazando `NODE_ENV=production` y `DEPLOYMENT_ENV` distinto de `development`.
- Una identidad existente con contraseña distinta ya **no** se repara en silencio:
  hay que pasar `--rotate-password` de forma explícita.
- Sigue sin imprimir ni registrar contraseñas.

### 1.5 Laboratorio aislado reutilizable

Añadido `scripts/ux-lab.mjs` (no reemplaza al runner de campañas, lo reutiliza):

```powershell
node scripts/ux-lab.mjs start     # cluster efímero nuevo + migraciones + seed + servicios
node scripts/ux-lab.mjs resume    # reinicia backend/storefront sobre el cluster vivo
node scripts/ux-lab.mjs status
node scripts/ux-lab.mjs stop      # detiene servicios, cluster y borra el directorio
```

- PostgreSQL efímero en puerto libre, nunca `5432`/`55432`.
- No edita `apps/*/.env`: pasa las variables por entorno del proceso.
- Storefront y backend en `3100` y `9100` con `distDir` propio, sin tocar el `.next`
  del `pnpm dev` habitual.
- `JOVY_STRIPE_SANDBOX_ENABLED=false`. El checkout de laboratorio usa
  `JOVY_MANUAL_CHECKOUT_FOR_E2E=true` (proveedor `pp_system_default`), que es la vía
  documentada para pedidos de prueba sin Stripe.
- Estado y credenciales locales en `%LOCALAPPDATA%\JovyCandy\ux-lab\state.json`
  (fuera del repositorio).
- `stop` restaura `apps/storefront/tsconfig.json`, que `next dev` reescribe.

---

## 2. Fase 1 — evidencia capturada (ANTES)

Script: `apps/storefront/scripts/ux-capture.mjs` (Playwright). Salida:
`.test-results/ux-audit/before/` (ignorado por Git).

```powershell
UX_CAPTURE_ORDERS=true UX_CAPTURE_OUT=.test-results/ux-audit/before `
  node apps/storefront/scripts/ux-capture.mjs
```

Recorridos capturados en 1440×900, 768×1024 y 390×844, ES; escritorio también en EN:

| Recorrido | Pantallas |
|---|---|
| Catálogo → producto | home, catálogo, detalle |
| Carrito | carrito con ítem |
| Checkout | paso 1 dirección, 2 envío, 3 pago, 4 revisión |
| Confirmación | pedido confirmado |
| Cuenta | acceso invitado y cuenta autenticada |

No se auditó con capturas: pedido rechazado, 3DS, retorno desde Stripe, listas
personales con ítems, detalle de pedido y notificaciones con datos reales. Requieren
Stripe sandbox con claves rotadas o datos que el seed de laboratorio no genera; se
marcan como **no verificadas** en este documento.

---

## 3. Hallazgos

Severidad: **A** rompe confianza o descuadra importes · **B** fricción clara ·
**C** pulido.

| # | Sev | Hallazgo | Evidencia |
|---|---|---|---|
| H1 | ~~A~~ **corregido** | En revisión y confirmación el **Subtotal incluía el envío**: subtotal $144.00 + envío $99.00 con total $144.00. Origen: `mapCart`/`normalizeOrder` usaban `raw.subtotal`, que en Medusa v2 es `item_subtotal + shipping_subtotal`. Ahora se usa `item_subtotal` (`cartItemSubtotal` en `src/lib/medusa/store.ts`). Verificado con un pedido real del laboratorio: $45.00 + $99.00 = $144.00. | `before/desktop-es-09b` vs `after-subtotal/desktop-es-09b` |
| H2 | A | La confirmación muestra `pending` en crudo como «estado del pedido», sin traducir ni explicar el siguiente paso. | `desktop-es-09b` |
| H3 | B | El resumen del checkout no lista los productos: solo subtotal, cupón y total. El comprador no ve qué está pagando sin volver atrás. | `desktop-es-05` |
| H4 | B | Cuatro pasos con un paso 3 («Pago») que no contiene el pago: solo un botón «Revisar pedido». Es una transición artificial que duplica la confirmación final. | `desktop-es-07`, `desktop-es-08` |
| H5 | B | En móvil el resumen del pedido queda **debajo** del formulario: el total solo aparece tras recorrer todos los campos. | `mobile-es-05` |
| H6 | B | El pie del sitio (Instagram y Facebook embebidos) ocupa varias pantallas en el embudo y en la cuenta; compite con la acción principal y penaliza el rendimiento. | todas |
| H7 | B | `/cuenta` es una sola página con anclas. Sin jerarquía: perfil, direcciones, pedidos, listas y avisos comparten el mismo peso visual. | `desktop-es-10` |
| H8 | B | El acceso a cuenta es una tarjeta estrecha sin argumentos de valor, sin enlaces de recuperación y sin acceso visible al catálogo o al carrito. | `desktop-es-09` |
| H9 | B | Botones y etiquetas: casi todo en `font-black uppercase` con tamaños entre `0.62rem` y `0.75rem`. La jerarquía se apoya solo en mayúsculas y peso. | transversal |
| H10 | C | Valores de marca repetidos en hexadecimal (`#0d3b6e`, `#5b6f82`, `#fffdf7`, `#0f8b8d`…) dentro de cada componente, sin tokens. | `checkout-page.tsx`, `account-*.tsx` |
| H11 | C | Los campos de dirección no muestran el error junto al campo afectado: un único mensaje al pie del formulario. | `checkout-page.tsx` |
| H12 | C | El país es un campo de solo lectura con valor fijo «México»: se lee como campo editable deshabilitado. | `desktop-es-05` |

Verificado también: el pago manual no crea sesión Stripe, el retorno no confía en
query params y la compra como invitado funciona con `email` propio.

---

## 4. Dirección visual (una sola, incremental)

Identidad actual: azul profundo `#0d3b6e`, turquesa `#00afaa`, frambuesa `#b4234a`,
crema `#fffaf0` y `#fffdf7`, texto secundario `#5b6f82`. La marca se sostiene en el
logotipo, la tipografía condensada y el turquesa. **No se reemplaza la identidad: se
ordena.**

Principios:

1. **Comercial, no dashboard.** Superficies cálidas, mucho aire, una sola acción
   primaria por pantalla.
2. **Legibilidad antes que énfasis.** Escala tipográfica real: `1.75rem` títulos de
   sección, `1.125rem` subtítulos, `0.9375rem` cuerpo, `0.8125rem` metadatos. Sin
   mayúsculas en cuerpos; las versalitas quedan solo para etiquetas cortas de estado.
3. **Marca dosificada.** Turquesa y frambuesa como acento y confirmación, nunca como
   decoración de fondo de formularios.
4. **Un solo embudo visual.** Checkout, confirmación y cuenta usan el mismo lenguaje;
   el pie se compacta en esas rutas.

Tokens (CSS custom properties en el tema del storefront, sin biblioteca nueva):

```css
--jovy-ink:#0d3b6e  --jovy-ink-soft:#5b6f82  --jovy-ink-line:rgb(13 59 110 / .12)
--jovy-cream:#fffaf0  --jovy-sand:#fffdf7  --jovy-surface:#fff
--jovy-teal:#00afaa  --jovy-teal-deep:#007f7b  --jovy-teal-soft:#eafaf6
--jovy-berry:#b4234a  --jovy-danger:#b4234a  --jovy-danger-soft:#fdeef2
--jovy-radius-sm:10px --jovy-radius:14px --jovy-radius-lg:20px --jovy-radius-pill:999px
--jovy-shadow-card:0 1px 2px rgb(13 59 110 / .06), 0 12px 28px -18px rgb(13 59 110 / .35)
--jovy-space-1..6: .25rem .5rem .75rem 1rem 1.5rem 2rem
```

Convenciones:

| Elemento | Regla |
|---|---|
| Títulos | Texto normal capitalizado, `font-semibold`, tracking normal; sin `uppercase` |
| Botón primario | Píldora, `--jovy-ink`, altura mínima 48 px, texto 15 px `font-semibold`, sin versalitas |
| Botón secundario | Borde `--jovy-ink-line`, fondo `--jovy-surface`, mismo tamaño táctil |
| Campos | Etiqueta visible sobre el campo, 48 px de alto, error propio bajo el campo con `aria-describedby` |
| Tarjetas | `--jovy-surface`, borde `--jovy-ink-line`, `--jovy-radius`, `--jovy-shadow-card` |
| Alertas | Franja suave + icono: teal para información, frambuesa para error, nunca solo color |
| Skeletons | Bloques `--jovy-sand` con la forma real del contenido, sin spinner global |
| Estados vacíos | Título, una frase y la acción que lo resuelve |
| Feedback | Toast para acciones globales, mensaje en línea para acciones locales |

Accesibilidad: foco visible en todos los controles, contraste AA, `aria-live` en
errores, navegación por teclado en el menú de cuenta, `prefers-reduced-motion`
respetado en las animaciones ya existentes, ES/EN con las mismas claves.

---

## 5. Plan incremental

Cada incremento se valida antes de pasar al siguiente: `pnpm typecheck`,
`pnpm lint`, captura ANTES/DESPUÉS del recorrido afectado y las pruebas del paquete.

**I1 · Sistema visual y defectos del embudo.** Tokens y utilidades nuevas; H1 ya
corregido; faltan H2 (estados traducidos), H9 (escala tipográfica) y H12. Pie
compacto en checkout, confirmación y cuenta (H6).

**I2 · Checkout en tres pasos.** Datos y dirección → envío → pago y revisión con
Stripe Payment Element integrado. Resumen con productos y desglose correcto en
columna secundaria (escritorio) y bloque expandible sobre la acción (móvil). H3, H4,
H5, H11. Sin tocar el contrato de pago ni `capture: false`.

**I3 · Centro de cuenta con rutas reales.** `/cuenta`, `/cuenta/pedidos`,
`/cuenta/pedidos/[id]`, `/cuenta/listas`, `/cuenta/listas/[id]`, `/cuenta/direcciones`,
`/cuenta/perfil`, `/cuenta/notificaciones`, bajo `[locale]`, con redirección desde los
anclas antiguos. Dashboard con datos reales y `null` explícito cuando falten.

**I4 · Pedidos.** Historial con miniaturas, importes, estado de pedido, pago y envío
traducidos; detalle con productos, descuentos, dirección y envío disponibles. «Volver
a comprar» conserva validaciones de variante, stock y precio.

**I5 · Listas y favoritos.** Tarjetas de producto con precio vigente y disponibilidad
leídas del catálogo, nunca almacenadas en la lista. Gestión de listas con propiedad y
privacidad actuales.

**I6 · Direcciones, perfil y notificaciones.** Tarjetas por dirección con
predeterminada identificada; perfil separado en datos personales, acceso y
preferencias; centro de avisos con filtros solo si aportan.

**I7 · Regresión.** Typecheck, lint, builds, `test:unit`, suites de integración y
`test:e2e` del storefront; matriz de navegación nueva; revisión de teclado, foco,
contraste y motion reducido. Evidencia DESPUÉS de la Fase 10.

---

## 6. Riesgos abiertos

- Las claves de Stripe siguen sin rotar hasta que el operador lo haga: no se planifica
  ninguna prueba de pago real ni sandbox conectado antes de eso.
- No se auditó el camino de pago rechazado, 3DS ni el retorno desde Stripe.
- Los estados `pending/authorized/captured` del pago deben mostrarse con `capture:
  false` sin sugerir captura: se resolverá en I2 y I4.
- `.env` está fuera de mi alcance de lectura; toda verificación de credenciales la
  confirma el operador.

---

## 7. Implementación y evidencia (DESPUÉS)

### 7.1 Sistema visual

- Tokens de marca en `apps/storefront/src/app/globals.css` (`jovy-ink`,
  `jovy-ink-soft`, `jovy-line`, `jovy-cream`, `jovy-sand`, `jovy-teal`,
  `jovy-berry`, radios y sombras). Se eliminaron los hexadecimales repetidos
  de los componentes nuevos.
- Primitivas en `apps/storefront/src/components/ui/primitives.tsx`: botón
  primario/secundario/ghost/peligro, tarjeta, campos con etiqueta y error
  asociados por `aria-describedby`, alertas, badges de estado, estados vacíos,
  skeletons y bloque de carga.
- Escala tipográfica legible: títulos de 1.5–2.25 rem en caja normal, cuerpo de
  0.875–1 rem, metadatos de 0.75 rem. Las versalitas quedan solo para
  etiquetas cortas de sección.
- Movimiento corto y funcional; se conserva `prefers-reduced-motion` global.
- El pie del sitio oculta el muro social en checkout, confirmación y cuenta, y
  conserva navegación y enlaces legales (`.app-footer-compact`).

### 7.2 Checkout

- De cuatro pasos a tres: **Datos y dirección ? Envío ? Pago y revisión**.
- El paso de pago ya no es una transición vacía: contiene el resumen de
  entrega editable, los productos en móvil y el Payment Element o el pago
  manual en la misma pantalla.
- Resumen de pedido con miniaturas, cantidades, precio unitario, cupón,
  descuento, envío y total. En escritorio es una columna sticky; en móvil es un
  bloque expandible con el total siempre visible.
- Validación por campo con `aria-invalid`, `aria-describedby`, foco en el
  primer error y conservación de datos al volver a un paso anterior.
- Reutilización de direcciones guardadas; país presentado como dato estático,
  no como campo deshabilitado.
- Envío gratuito se muestra como «Gratis»; el desglose no duplica el envío en el
  subtotal (se usa `item_subtotal`).
- Un solo botón primario por paso. El botón de Stripe conserva el elemento
  montado hasta que `confirmPayment` resuelve.
- Stripe usa solo la Appearance API oficial (colores, radios, tipografía,
  estados de foco y tabs); no se inyecta CSS en los iframes de Stripe.

### 7.3 Cuenta

- Rutas reales bajo `/{locale}/cuenta`: resumen, pedidos, detalle de pedido,
  listas, detalle de lista, direcciones, perfil y notificaciones.
- `AccountShell` centraliza sesión, login/registro, logout, navegación activa y
  estado de carga. En escritorio el menú es lateral; en móvil envuelve en varias
  filas sin scroll horizontal.
- Resumen con datos reales y `null` explícito: último pedido, carrito, listas,
  direcciones y avisos sin leer. Sin datos ficticios.
- Pedidos: tarjetas con miniaturas, fecha, unidades, importe, estado de pedido,
  pago y envío traducidos; «Volver a comprar» conserva las validaciones de
  variante, stock y precio.
- Detalle: productos con miniatura, importes, descuento, envío, dirección real y
  estado de preparación. No se inventa guía ni tracking.
- Listas: tarjetas de producto con precio y disponibilidad leídos del catálogo
  en el momento; favoritos y listas propias; crear, renombrar, eliminar, agregar
  al carrito y quitar. La lista solo guarda el vínculo a la variante.
- Direcciones: tarjetas con predeterminada, alta, edición, borrado y cambio de
  predeterminada. La primera dirección se marca como predeterminada.
- Perfil: datos personales, datos de acceso (correo bloqueado) y preferencias
  separados.
- Notificaciones: filtro todos/sin leer, enlace al pedido (`order_id`), marcado
  individual y masivo, consentimiento comercial.
- Acceso: pieza de marca con panel editorial, selector Entrar/Crear cuenta,
  validación contextual, revelado de contraseña accesible, aviso de Bloq Mayús y
  nota de sesión HttpOnly. Se eliminaron las tres tarjetas de beneficios.
- Seguridad de acceso: validación de servidor, mismo origen, `Sec-Fetch-Site`,
  mensajes genéricos y límite de intentos por IP y correo.
- Se retiraron `account-page.tsx`, `account-orders.tsx`, `account-lists.tsx` y
  `account-notices.tsx`, sin consumidores tras la migración.

### 7.4 Evidencia visual

Capturas reales en `.test-results/ux-audit/after/` (ignorado por Git), tomadas
con el navegador real sobre el laboratorio aislado:

| Grupo | Archivos |
|---|---|
| Checkout escritorio | `desktop-es-01..03` |
| Confirmación escritorio | `desktop-es-04` |
| Cuenta escritorio | `desktop-es-05..14` |
| Checkout móvil 390 | `mobile-es-01..03` |
| Confirmación y cuenta móvil | `mobile-es-04..14` |
| Tableta 768 | `tablet-es-01..06` |

El ANTES sigue en `.test-results/ux-audit/before/` y la corrección del subtotal
en `.test-results/ux-audit/after-subtotal/`.

### 7.5 Verificación ejecutada

- `pnpm --filter storefront typecheck`: correcto.
- `pnpm --filter storefront lint`: 0 errores (quedan avisos `no-img-element`
  preexistentes y de las miniaturas).
- `pnpm --filter storefront build`: correcto, con las rutas nuevas registradas.
- `pnpm --filter storefront test:scripts`: 9/9.
- `pnpm --dir apps/backend test:unit`: 54 suites, 498 pruebas.
- `pnpm --filter storefront test:e2e:campaign`: **13/13** en laboratorio
  aislado, incluida la navegación móvil del resumen, pedidos, detalle,
  direcciones, listas y notificaciones; limpieza del directorio verificada.
- Navegador real: compra autenticada y compra como invitado, validación de
  correo y código postal, conservación de datos al volver de envío a dirección,
  creación de lista, guardado en favoritos, precio y disponibilidad en la lista,
  alta/edición de dirección, edición de perfil, aviso real marcado como leído,
  detalle de pedido con dirección y totales, ES/EN.
- Acceso: validación contextual de los cuatro campos, foco en el primer error,
  revelado de contraseña y aviso de Bloq Mayús. El limitador respondió `429` con
  `Retry-After: 600` tras 10 intentos fallidos con el mismo correo.
- Sin overflow horizontal a 390 px (`document.documentElement.scrollWidth` = 390).

### 7.6 No verificado

- Pago conectado con Stripe: las claves del sandbox se consideran comprometidas
  y deben rotarse antes de cualquier nueva prueba de cobro.
- 3DS visual, rechazo bancario con reintento y Link con cuenta real.
- Reembolsos iniciados desde el Stripe Dashboard: el provider 2.22.6 no los
  reconcilia.
- Cupón con promoción real: la interfaz reutiliza el flujo ya probado en
  `test:scripts`, pero el seed de laboratorio no crea una promoción elegible.

### 7.7 Pendiente operativo

- Rotar `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET` y la clave publicable; no
  volver a habilitar Stripe hasta hacerlo.
- Correo transaccional, push y avisos de pago/fulfillment.
- Producción: TLS, staging, custodia de secretos, backups, observabilidad,
  impuestos/CFDI y conciliación.
