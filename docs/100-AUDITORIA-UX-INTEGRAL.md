# Auditoría UX/UI integral — carrito, drawer y accesibilidad

**Estado:** implementado y validado en laboratorio efímero. Sin commit ni push.
**Base:** `2eadd1c feat(ux): redesign checkout, account and sign-in`.
**Complementa:** `docs/99-REDISENO-UX-CHECKOUT-Y-CUENTA.md`.

Este documento registra la segunda pasada de auditoría: recorridos reales,
hallazgos con evidencia, cambios implementados y pruebas. No sustituye la
matriz de Stripe de `docs/97` ni las reglas de cuenta de `docs/69`.

---

## 1. Método

- Navegador real sobre storefront y backend en PostgreSQL efímero
  (`3100`/`9100`), nunca sobre `5432` ni `55432`.
- Resoluciones 1440×900, 768×1024 y 390×844.
- Capturas ANTES y DESPUÉS en
  `.test-results/ux-audit/round2/{before,after}/`.
- axe-core 4.14 con etiquetas WCAG 2.0/2.1/2.2 A y AA sobre las pantallas
  principales.
- Medición de LCP/CLS en local con PerformanceObserver; valores indicativos,
  no sustituyen Lighthouse ni una medición de producción.

---

## 2. Matriz de hallazgos

| Pantalla | Hallazgo | Evidencia | Impacto | Severidad | Propuesta | Validación |
|---|---|---|---|---|---|---|
| Carrito y drawer | Conservaban tipografía diminuta en mayúsculas, botones de 36–40 px y estructura de listado administrativo | `before/desktop-carrito.png`, `before/desktop-drawer.png` | Rompía la continuidad con checkout y reducía la legibilidad táctil | P1 | Reescribir con tokens y primitivas; línea de carrito compartida; controles de 44 px | `after/desktop-carrito.png`, `after/mobile-carrito.png`, `after/desktop-drawer.png`; campaña 13/13 |
| Carrito y drawer | Mostraban siempre «Compra de laboratorio. No se realizará ningún cobro real.» | Captura ANTES | Mensaje falso fuera del laboratorio; erosiona confianza | P1 | Eliminar el aviso global; el contexto de pruebas queda en checkout | Texto ausente en capturas DESPUÉS y en DOM |
| Header global | «Próximos eventos» tenía contraste 3,78:1 sobre blanco con texto de 10,56 px | axe: `color-contrast` en `.border-[#ff5f6d]` | Baja legibilidad para visión reducida | P1 | Texto a frambuesa `#b4234a` | axe 0 violaciones en catálogo, producto, carrito, drawer y checkout |
| Header global | El nombre accesible del botón de carrito no contenía el número visible | axe: `label-content-name-mismatch` | Usuarios de voz/lector no pueden referirse al botón por su texto visible | P1 | `Abrir carrito: 1 producto` / `2 productos` | axe 0; E2E actualizado y 13/13 |
| Carrito vacío | No tenía `h1`; el estado vacío era solo párrafos | Inspección DOM | Mala estructura para lectores de pantalla | P2 | `EmptyState` admite `titleAs="h1"` | DOM y axe sin violaciones |
| Carrito | El skeleton inicial no reservaba la altura final; CLS 0,1749 en carga fría | Medición PerformanceObserver | Salto visual al llegar el carrito | P2 | Skeleton con la misma rejilla y alturas aproximadas | CLS 0,0572 en frío y 0,0068 en caliente en dev |
| Drawer | No bloqueaba el scroll del documento; el foco dependía del navegador | Prueba manual | Fondo desplazable y foco ambiguo | P2 | Bloqueo de `body` mientras está abierto; `aria-labelledby`; Escape nativo | Escape cierra; el foco vuelve a «Abrir carrito: 1 producto» |
| Carrito, drawer y checkout | Tres copias de la lógica de totales y cupón | Código previo | Riesgo de desalineación de importes y copy | P2 | `CartTotals` compartido; `CheckoutSummary` lo reutiliza | Typecheck, build y campaña de cupones |
| Carrito | El contador de productos se repetía en cabecera y resumen | Captura DESPUÉS inicial | Ruido menor | P3 | Eliminar el contador de la cabecera | Captura final |
| Catálogo | Categorías con 0 productos visibles en el filtro | `after/desktop-catalogo.png` | Ruido de navegación | P2 | **No se ocultaron**: los conteos del seed no son fiables; requiere decisión de contenido | Pendiente |
| Catálogo/producto | Imágenes bajo el pliegue no aparecen en capturas `fullPage` sin scroll | Captura intermedia | Solo afecta a la evidencia, no al uso real | P3 | Capturar tras hacer scroll y decodificar imágenes | Evidencia final corregida |

---

## 3. Dirección visual

No se creó un sistema paralelo. Se reutilizaron:

- tokens `jovy-*` de `globals.css`;
- `Button`, `Card`, `Alert`, `EmptyState`, `Skeleton` y `buttonClass`;
- patrón de resumen ya usado en checkout.

Decisiones concretas:

- **Línea de carrito compartida** (`cart-line-item.tsx`): imagen, nombre,
  presentación, precio unitario, cantidad de 44 px, total de línea, descuento y
  eliminación con contexto de producto.
- **Totales compartidos** (`cart-totals.tsx`): cupón, subtotal, descuento,
  envío (`Por calcular` o `Gratis`) y total. Medusa sigue calculando todo.
- **Carrito como pantalla comercial**: cabecera, tarjeta de productos,
  resumen sticky y CTA única.
- **Drawer nativo**: `<dialog>`, foco, Escape, backdrop, bloqueo de scroll y
  dos acciones jerarquizadas.
- **Copy honesto**: se retiró el aviso de laboratorio del carrito global y se
  centralizaron `cartLead`, `shippingPending`, `freeShipping` y
  `secureCheckoutNote` en ES/EN.

---

## 4. Implementación

### Nuevos

- `apps/storefront/src/features/commerce/cart-line-item.tsx`
- `apps/storefront/src/features/commerce/cart-totals.tsx`

### Modificados

- `cart-page.tsx`: rediseño completo, skeleton de carga, estado vacío con `h1`.
- `cart-drawer.tsx`: rediseño, foco/scroll, `CartLineItem`, `CartTotals`.
- `checkout-summary.tsx`: reutiliza `CartTotals`; elimina lógica duplicada.
- `site-header.tsx`: contraste de «Próximos eventos» y nombre accesible del carrito.
- `primitives.tsx`: `EmptyState` con `titleAs`.
- `locales/es.ts`, `locales/en.ts`: claves nuevas de carrito y envío.
- `e2e-campaign/campaign.spec.ts`: nombre accesible actualizado.
- `scripts/ux-lab.mjs`: cierre limpio sin `process.exit` para no matar los
  procesos hijos en Windows.

### Eliminados

- Duplicación de totales/cupón en carrito, drawer y checkout.
- Aviso de laboratorio en carrito/drawer.
- Contador duplicado en la cabecera del carrito.

No se modificaron modelos, migraciones, precios, stock ni contratos de pago.

---

## 5. Antes y después

```text
.test-results/ux-audit/round2/before/
  desktop-carrito.png
  desktop-drawer.png
  desktop-catalogo.png
  desktop-producto.png
  mobile-carrito.png

.test-results/ux-audit/round2/after/
  desktop-carrito.png
  desktop-drawer.png
  desktop-catalogo.png
  desktop-producto.png
  desktop-checkout.png
  tablet-carrito.png
  tablet-drawer.png
  mobile-carrito.png
  mobile-drawer.png
```

Las capturas de checkout, cuenta y acceso del rediseño anterior siguen en
`.test-results/ux-audit/after/`.

---

## 6. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| `pnpm --filter storefront typecheck` | Correcto |
| `pnpm --filter storefront lint` | 0 errores; 35 avisos `no-img-element` |
| `pnpm --filter storefront build` | Correcto |
| `pnpm --filter storefront test:e2e:campaign` | **13/13** |
| axe catálogo 1440 | 0 violaciones |
| axe producto 1440 | 0 violaciones |
| axe carrito con producto 1440/390 | 0 violaciones |
| axe drawer con producto 1440/390 | 0 violaciones |
| axe checkout datos/envío/pago 1440 y datos 390 | 0 violaciones |
| axe cuenta dashboard/pedidos/listas/direcciones/perfil/notificaciones | 0 violaciones |
| axe listas y direcciones con datos | 0 violaciones |
| Drawer: apertura, Escape y retorno de foco | Correcto |
| Drawer: cantidad 1→2 y PATCH 200 | Correcto |
| Carrito: cambio de cantidad y total | Correcto vía campaña |
| Cupones y total exacto | Correcto vía campaña |
| Overflow 390 px | `scrollWidth = 390` |
| `git diff --check` | Limpio |

### Rendimiento indicativo en dev

| Pantalla | LCP | CLS |
|---|---|---|
| Catálogo | ~0,99 s en caliente / ~2,4 s en frío | 0,0038 |
| Producto | ~0,76 s en caliente / ~2,1 s en frío | 0 |
| Carrito | ~0,2–0,3 s | **0,0572 frío → 0,0068 caliente** |

No son métricas de producción: el servidor de desarrollo compila a demanda y la
caché varía. No se aplicaron optimizaciones especulativas.

---

## 7. Pendientes

### Bloqueos externos

- Rotar claves Stripe y repetir Payment Element, 3DS, rechazo, Link y retorno.
- No se usó la base compartida ni se hicieron cobros.

### Producto y UX

- Recuperación de contraseña y verificación de correo.
- Correo transaccional y avisos de pago/fulfillment.
- Mostrar disponibilidad por línea en el carrito: el carrito de Medusa no
  devuelve ese estado por línea; hoy se informa al fallar la actualización.
- Categorías con conteo cero: decisión de contenido, no de código.
- Revisión de ficha de producto en móvil y barra sticky.
- Revisión de zoom al 200 %, lector de pantalla y navegación completa por teclado.
- Unificar el resto de cadenas nuevas en los diccionarios; las de carrito ya
  están centralizadas, quedan textos inline de la pasada anterior.
- Modo oscuro: el sitio no lo implementa; no se añadió.
- Regresión visual automatizada: no se añadió; la evidencia es por capturas.

### Seguridad

- El rate limiter de acceso es en memoria; para varias instancias necesita
  Redis o el proxy.
- El clúster PostgreSQL huérfano del puerto 56943 sigue activo.

### Repositorio

- Cambios nuevos sin commit ni push.
- `.gitignore` y `opencode.json` siguen siendo locales y no se tocaron.
