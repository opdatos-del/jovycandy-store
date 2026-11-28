# Optimización del carrito, disponibilidad y recuperación

**Estado:** implementado y validado en laboratorio efímero. Sin commit ni push.
**Base publicada:** `4c9adc6`.
**Complementa:** `docs/99`, `docs/100`, `docs/97`.

---

## 1. Diagnóstico

El proveedor anterior del carrito tenía estos comportamientos:

1. Un estado global `mutating` deshabilitaba todos los botones del carrito.
2. Cada clic en cantidad esperaba su propia respuesta HTTP.
3. La respuesta HTTP se usaba directamente como verdad visual.
4. No había agrupación de clics ni intención pendiente por línea.
5. `DELETE` de línea hacía `DELETE` + `GET` porque Medusa devuelve el
   resultado del borrado, no el carrito completo.
6. No existía disponibilidad por línea; el comprador no sabía si quedaban
   unidades o si el producto seguía publicado.
7. Un fallo de red podía dejar la interfaz sin una explicación contextual.

Medido en el árbol actual antes de este incremento: la UI dependía de la
respuesta de Medusa para reflejar la cantidad, y una ráfaga de cinco clics
generaba una petición por clic.

---

## 2. Arquitectura implementada

### Estado confirmado + pendiente + derivado

- **Confirmado:** último carrito devuelto por Medusa (`confirmedCart`).
- **Pendiente:** operación deseada por línea (`quantity` o `remove`).
- **Derivado:** carrito que pinta la UI, aplicando pendientes sobre confirmado.

El carrito derivado ajusta cantidades, `itemCount` y subtotal provisional. El
total definitivo sigue siendo el de Medusa y se marca como «Actualizando
total…» mientras haya cambios sin confirmar.

### Serialización por línea

- Una cola por `line item`, no una cola global.
- `stepItem(id, delta)` parte de la intención pendiente, no de la cantidad
  renderizada; cinco clics en el mismo frame no pierden incrementos.
- Debounce de **180 ms** para cantidades; eliminación inmediata.
- Si llega una operación nueva mientras hay una petición en vuelo, la cola la
  procesa al terminar la anterior; no se envían PATCH en paralelo sobre la
  misma línea.
- Líneas distintas se confirman de forma independiente.

### Protección contra respuestas fuera de orden

- `StoreCart.updatedAt` se compara antes de aplicar una respuesta.
- Una respuesta más vieja no reemplaza una confirmación más nueva.
- Si se descarta, se relee el carrito antes de continuar.

### Reconciliación y errores

- Error de línea: se relee el carrito, se revierte al estado confirmado y se
  muestra el mensaje junto al artículo.
- Error global: solo para operaciones que afectan a todo el carrito (alta o
  cupón).
- No se reintenta a ciegas una mutación incierta.
- `DELETE` conserva el `GET` posterior porque Medusa no devuelve `parent` con
  el carrito actualizado; se documenta como decisión consciente.

### Sincronización

- `BroadcastChannel("jovy-cart")` avisa a otras pestañas tras una mutación.
- `visibilitychange` relee el carrito al volver a la pestaña.
- No hay polling continuo.

### Alta de producto

- El alta mantiene su petición POST y su estado local «Agregando…».
- No se creó una línea temporal con precios inventados.
- La mejora principal de esta fase está en cantidades, eliminación y
  reconciliación.

---

## 3. Disponibilidad por línea

Contrato en `src/lib/commerce/cart-availability.ts`:

| Estado | Significado | ¿Bloquea pago? |
|---|---|---|
| `available` | Hay unidades suficientes | No |
| `limited` | Hay menos que la cantidad pedida | Sí, hasta ajustar |
| `out_of_stock` | Inventario controlado en cero | Sí |
| `unavailable` | Producto/variante/precio no disponible | Sí |
| `not_checked` | No se pudo verificar; no se asume cero | No |
| `backorder_allowed` | Backorder explícito | No |
| `not_managed` | Medusa no controla stock | No |

La consulta es **una por carrito**, agrupando productos con `id[]`, usando
`cart_id`, región y canal de venta. No hay N+1 ni polling.

La UI muestra:

- «Solo queda 1» / «Solo quedan N» + «Ajustar a N».
- «Agotado» + «Ver alternativas» (ficha del producto con relacionados).
- «Disponibilidad no verificada» sin convertirla en agotado.
- «Disponible por pedido» para backorder.
- Checkout deshabilitado mientras haya una línea bloqueante.
- El servidor bloquea la creación del pedido si la disponibilidad cambió.

**Limitación:** la comprobación previa a crear la sesión de pago se retiró para
no penalizar carritos gratuitos; la validación autoritativa se ejecuta al
completar el pedido. El riesgo de una autorización Stripe huérfana queda
documentado como pendiente de una revalidación previa específica.

---

## 4. Políticas comerciales

- Agregar al carrito **no reserva stock**.
- Las reservas y descuentos de inventario son de Medusa.
- No se creó un motor de inventario ni tablas paralelas.
- No se modificaron `manage_inventory`, `allow_backorder` ni existencias de
  productos de desarrollo; las pruebas usaron el laboratorio efímero.
- Carrito invitado: cookie HttpOnly de 30 días.
- Carrito autenticado: se transfiere al cliente al iniciar sesión.
- Carrito completado: deja de ser reutilizable.
- Carrito abandonado: no reserva stock; se recupera al volver y se revalida
  disponibilidad y precios.
- No se implementó un servicio de recuperación por correo.

---

## 5. Resultados medidos

| Escenario | Resultado |
|---|---|
| Cinco clics rápidos en cantidad | **1 PATCH** con cantidad final 6 |
| Feedback visual de cinco clics | **24 ms** hasta el siguiente frame |
| Cantidad final en Medusa | 6 |
| Dos líneas, una con PATCH retrasado 1.5 s | La segunda se confirma sin esperar a la primera |
| Fallo PATCH simulado | Revierte a 1 y muestra error junto a la línea; servidor sigue en 1 |
| Eliminación con DELETE fallido | La línea reaparece y muestra el error; no se pierde |
| Dos pestañas | La segunda se sincroniza por BroadcastChannel |
| `limited` con stock 1 y cantidad 2 | «Solo queda 1», «Ajustar a 1», checkout bloqueado |
| Ajuste a 1 | Cantidad 1, estado `available`, checkout habilitado |
| `out_of_stock` | «Agotado», checkout bloqueado |
| Backorder explícito | «Disponible por pedido», checkout habilitado |
| Stock cambia tras iniciar pago | `/api/checkout/complete` responde **409** y no crea pedido |
| axe en carrito limitado/agotado 1440 y 390 | **0 violaciones** |

No se conservó una línea base formal del proveedor anterior. La comparación es
estructural (N peticiones por ráfaga → 1) y con las mediciones actuales. No se
presentan como métricas de producción.

---

## 6. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| `pnpm --filter storefront typecheck` | Correcto |
| `pnpm --filter storefront lint` | 0 errores; 35 avisos `no-img-element` |
| `pnpm --filter storefront build` | Correcto |
| `pnpm --filter storefront test:scripts` | 9/9 |
| `test:e2e:campaign` | **14/14**, incluida la ráfaga de cinco clics |
| axe carrito/limitado/agotado | 0 violaciones |
| Prueba de dos líneas concurrentes | Correcta |
| Prueba de dos pestañas | Correcta |
| Prueba de fallo de red y rollback | Correcta |
| Prueba de checkout con stock agotado | 409, sin pedido |
| `git diff --check` | Limpio |

No se ejecutaron pruebas de dos clientes comprando la última unidad. Es un
escenario de integración de inventario que requiere escribir stock y completar
dos carritos; queda pendiente.

---

## 7. Pendientes y bloqueos

### Reposición

- No se implementó «Avísame cuando vuelva» porque no existe proveedor de correo
  real. Crear persistencia sin canal operativo produciría una promesa falsa.
- Diseño propuesto:
  - tabla limitada `restock_subscription` en `jovyCustomerSpace` con
    `customer_id`, `variant_id`, estado y `notified_at`;
  - unicidad por cliente/variante/episodio;
  - API autenticada y cancelación;
  - detección por evento de inventario + consulta autoritativa;
  - aviso interno con la infraestructura existente;
  - correo solo con proveedor autorizado y consentimiento.
- Invitados: no se habilitó suscripción sin validación de correo.

### Alternativas

- Se ofrece ficha del producto con relacionados y ajuste de cantidad.
- No se construyó un recomendador por familia/categoría; requiere consultas
  agrupadas y reglas de equivalencia de presentación.

### Precios y abandono

- Los precios y promociones siguen viniendo de Medusa; el carrito no inventa
  descuentos.
- No se muestra un resumen de diferencias de precio entre visitas.
- La cookie de 30 días se conserva; no se añadió recuperación por correo.

### Pedidos y Stripe

- `capture: false` se mantiene.
- No se implementaron cancelaciones automáticas ni jobs de expiración de
  autorizaciones.
- La política operativa de captura manual sigue pendiente de definición
  comercial.
- Las pruebas Stripe conectadas siguen bloqueadas hasta rotar claves.

### Rendimiento

- Las consultas de disponibilidad añaden una petición agrupada por lectura de
  carrito/mutación. En laboratorio rondó 35–70 ms.
- Falta medir con 20 líneas y con latencia simulada de red.
- No se añadió Redis ni caché distribuida.

---

## 8. Archivos principales

**Nuevos**

- `apps/storefront/src/lib/commerce/cart-availability.ts`
- `docs/101-OPTIMIZACION-CARRITO-Y-DISPONIBILIDAD.md`

**Modificados**

- `apps/storefront/src/features/commerce/cart-provider.tsx`
- `apps/storefront/src/features/commerce/cart-line-item.tsx`
- `apps/storefront/src/features/commerce/cart-page.tsx`
- `apps/storefront/src/features/commerce/cart-drawer.tsx`
- `apps/storefront/src/features/commerce/cart-totals.tsx`
- `apps/storefront/src/features/commerce/checkout-summary.tsx`
- `apps/storefront/src/features/commerce/checkout-page.tsx`
- `apps/storefront/src/features/commerce/product-purchase.tsx`
- `apps/storefront/src/lib/medusa/store.ts`
- `apps/storefront/src/app/api/cart/route.ts`
- `apps/storefront/src/app/api/cart/items/route.ts`
- `apps/storefront/src/app/api/cart/items/[id]/route.ts`
- `apps/storefront/src/lib/i18n/locales/es.ts`
- `apps/storefront/src/lib/i18n/locales/en.ts`
- `apps/storefront/e2e-campaign/campaign.spec.ts`

No se modificaron modelos, migraciones, precios, stock de desarrollo ni
contratos de Medusa/Stripe.
