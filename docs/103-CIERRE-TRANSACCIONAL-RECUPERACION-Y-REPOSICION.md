# Cierre transaccional: recuperación, reposición y rendimiento

**Estado:** IMPLEMENTADO Y VALIDADO en laboratorio efímero. Sin commit ni push.
**Base publicada:** `b0d1439`.
**Complementa:** `docs/101-OPTIMIZACION-CARRITO-Y-DISPONIBILIDAD.md` y
`docs/102-CONSISTENCIA-TRANSACCIONAL-Y-RECUPERACION.md`.

---

## 1. Alcance

Este incremento cierra tres huecos sin crear fuentes paralelas de verdad:

1. Reposición interna para clientes autenticados.
2. Alternativas reales para una presentación agotada.
3. Aviso de cambios de precio o promoción al recuperar un carrito abandonado.

Medusa sigue siendo la autoridad de catálogo, precios, inventario y pedidos.
Stripe sigue con `capture: false`. No se implementaron cancelaciones,
capturas ni compensaciones automáticas.

---

## 2. Reposición interna

### Modelo

Tabla nueva `jovy_restock_subscription` en el módulo `jovyCustomerSpace`:

| Campo | Tipo | Regla |
|---|---|---|
| `id` | text | Prefijo `jrs_` |
| `customer_id` | text | Cliente autenticado |
| `variant_id` | text | Variante de Medusa |
| `sales_channel_id` | text, nullable | Canal de la suscripción |
| `status` | enum | `pending`, `notified`, `canceled` |
| `notified_at` | timestamptz, nullable | Momento del aviso |
| `episode_key` | text, nullable | Variante/canal notificado |

Índices:

- `(customer_id, created_at)` para el listado de cuenta.
- `(status, variant_id)` para el job.
- Único parcial `(customer_id, variant_id)` donde `status = 'pending'`, para
  evitar duplicados activos.

No representa stock ni una reserva. Es solo una autorización para avisar dentro
de la cuenta.

### API autenticada

`GET /store/jovy/restock-subscriptions`

- Exige token de cliente.
- Devuelve solo suscripciones `pending` del cliente.
- Enriquece la respuesta con título de producto, variante y handle mediante
  Query Graph. No expone datos de otros clientes.

`POST /store/jovy/restock-subscriptions`

```json
{ "action": "subscribe", "variant_id": "variant_..." }
{ "action": "cancel", "id": "jrs_..." }
```

Validaciones:

- La variante debe existir, estar publicada y pertenecer al canal de venta de la
  petición.
- Solo se acepta si `manage_inventory = true` y `allow_backorder = false`.
- La cancelación exige que la suscripción pertenezca al cliente autenticado.
- La creación usa lock por cliente/variante y reutiliza una suscripción
  `pending` existente.

### Detector y aviso

Job `jovy-restock-notifications` cada 5 minutos:

1. Lee suscripciones `pending` (límite 200).
2. Agrupa variantes y canales.
3. Consulta la disponibilidad autoritativa de inventario por ubicación del
   canal.
4. Solo si `available > 0`, crea un aviso `restock_available` y marca la
   suscripción como `notified`.
5. Usa `event_key = restock:<subscription_id>` y un lock por suscripción para
   que el aviso sea idempotente.

El aviso aparece en `Cuenta → Notificaciones` con producto, variante, fecha y
enlace a la ficha. No se envía correo ni push.

### Evidencia de laboratorio

| Prueba | Resultado |
|---|---|
| Alta autenticada | `200`, estado `pending` |
| Listado | `200`, incluye producto, variante y handle |
| Cancelación | `200`, estado `canceled` |
| Tres altas concurrentes | Un solo `jrs_...`; `pending = 1` |
| Job con stock disponible | `checked = 1`, `notified = 1` |
| Segunda ejecución del job | `checked = 0`, `notified = 0` |
| Aviso en cuenta | `restock_available` visible en la UI |

### Límites

- La vinculación variante → inventory item usa el SKU de la variante. Si un
  catálogo futuro usa SKUs distintos, habrá que resolver el link nativo de
  inventario.
- No hay correo, push ni SMS porque no existe proveedor autorizado.
- Una suscripción notificada no se reactiva sola. El comprador debe volver a
  suscribirse si el producto se agota de nuevo.

---

## 3. Alternativas verificadas

### Regla

La ruta `GET /api/catalog/alternatives?handle=...`:

1. Resuelve el producto actual en la región MXN.
2. Lista productos publicados del mismo canal de venta.
3. Puntúa por colección compartida (3) y categorías compartidas (1 por
   categoría).
4. Excluye el producto actual.
5. Exige una variante con precio y disponibilidad verificable.
6. Devuelve como máximo 4 alternativas.

No usa IA, no inventa equivalencias y no modifica el carrito.

### UI

- En una línea `out_of_stock`, “Ver alternativas” consulta la ruta bajo demanda.
- El panel muestra producto, presentación y precio; cada resultado enlaza a su
  ficha.
- Si no hay coincidencias, explica que no hay alternativas publicadas de la
  misma familia o categoría.
- La ficha del producto conserva sus relacionados por familia/categoría.

### Evidencia

| Prueba | Resultado |
|---|---|
| Producto con colección compartida | Devuelve el otro producto de la colección |
| Producto sin coincidencias | `alternatives: []` |
| Variante sin disponibilidad | No se ofrece como alternativa |
| Carrito | No se sustituye ninguna línea automáticamente |

---

## 4. Carrito abandonado y cambios comerciales

### Snapshot

`localStorage` guarda un snapshot mínimo por carrito:

```json
{
  "cartId": "cart_...",
  "items": { "cali_...": { "unitPrice": 120, "discountTotal": 0 } },
  "promotions": ["CODE"],
  "discountTotal": 0,
  "savedAt": 1795880000000
}
```

No guarda datos personales ni se usa para calcular precios. El precio vigente
siempre es el que devuelve Medusa.

### Comparación

- En la primera hidratación de la visita se compara el snapshot anterior.
- En la misma sesión también se compara si el snapshot tiene 30 minutos o más.
- Un cupón aplicado por el propio comprador no se presenta como cambio
  inesperado.
- Se detectan cambios de precio unitario, descuento por línea, descuento total
  y códigos de promoción.
- El aviso aparece en carrito y drawer, se puede descartar y no bloquea el
  checkout.

### Evidencia

| Prueba | Resultado |
|---|---|
| Snapshot manipulado a 31 minutos | Aviso “Actualizamos tu carrito” |
| Cambio de precio unitario | “1 producto cambió de precio o descuento” |
| Snapshot reciente | No se compara |
| Medusa cambia el precio | La UI muestra el precio actual de Medusa |

### Límites

- No hay recuperación por correo.
- No se guarda historial de precios ni se promete el precio anterior.
- La retención del snapshot no tiene limpieza automática; queda pendiente una
  política de retención.

---

## 5. Rendimiento con 20 líneas

### Método

- PostgreSQL efímero y catálogo de laboratorio.
- Carrito con 20 variantes distintas.
- Tres recargas completas de `/es/carrito` en desarrollo.
- Medición desde el inicio de la recarga hasta la primera línea visible.
- Simulación de 1.2 s de latencia en `PATCH /api/cart/items/:id`.

### Resultado

| Métrica | Valor |
|---|---|
| Líneas renderizadas en el carrito | 20 |
| Recargas | 1.460 ms / 1.199 ms / 1.198 ms |
| Mediana | **1.199 ms** |
| Duplicado en drawer | 20 artículos adicionales en el DOM |
| Consulta de disponibilidad | 1 petición agrupada para ≤ 40 productos |
| PATCH lento en línea 1 | Línea 2 actualizada de forma optimista |
| Estado de línea 1 durante el PATCH | `aria-busy="true"` |
| Bloqueo global | No |

La cifra incluye compilación en caliente e hidratación del storefront de
desarrollo; no es una métrica de producción. No se añadió Redis ni caché
distribuida.

### Matriz R01–R24

Definida para este cierre. “Cubierto” significa evidencia en este documento o
en `docs/101`/`docs/102`; “No ejecutado” no se presenta como validado.

| ID | Escenario | Resultado |
|---|---|---|
| R01 | Alta de una línea | Cubierto |
| R02 | Carrito con 20 líneas | Cubierto: 20 líneas |
| R03 | Ajuste de cantidad | Cubierto |
| R04 | Cinco clics rápidos | Cubierto en `docs/101`: 1 PATCH |
| R05 | Eliminar línea | Cubierto en `docs/101` |
| R06 | Eliminar la última línea | Cubierto en `docs/101` |
| R07 | Disponibilidad `available` | Cubierto en `docs/101` |
| R08 | Disponibilidad `limited` | Cubierto en `docs/101` |
| R09 | Disponibilidad `out_of_stock` + alternativas | Cubierto: panel y API |
| R10 | Disponibilidad `not_checked` | Cubierto en `docs/101` |
| R11 | Backorder explícito | Cubierto en `docs/101` |
| R12 | Inventario no gestionado | Cubierto por catálogo de laboratorio |
| R13 | Cambio de precio al recuperar carrito | Cubierto: aviso visible |
| R14 | Cambio de promociones | Lógica cubierta; no se re-ejecutó en navegador |
| R15 | Snapshot de más de 30 minutos | Cubierto |
| R16 | Snapshot reciente sin aviso | Lógica cubierta; no se re-ejecutó |
| R17 | Dos pestañas | Cubierto en `docs/101` |
| R18 | Revalidación al volver a la pestaña | Cubierto en `docs/101` |
| R19 | Reposición sin sesión | Rechazada; la API exige token de cliente |
| R20 | Altas concurrentes de reposición | Cubierto: un solo `pending` |
| R21 | Job de reposición con stock | Cubierto: aviso idempotente |
| R22 | Cancelar reposición | Cubierto |
| R23 | Alternativas con colección compartida | Cubierto |
| R24 | Alternativas sin coincidencias | Cubierto: lista vacía |

---

## 6. Stripe y bloqueos

No se modificó el flujo de pago ni se activaron operaciones conectadas.

Siguen bloqueados:

- Pruebas 3DS, autorización, captura, cancelación y reembolso con Stripe real.
- Compensación automática de una autorización sin pedido.
- Política de captura manual y expiración de autorizaciones.
- Correo o push de reposición.
- Reglas comerciales de equivalencia entre presentaciones.
- Validación de latencia real en un entorno desplegado.

No se declara Stripe conectado como validado.

### Reconciliación de solo lectura (diseño, no implementado)

Para una fase posterior, sin tocar autorizaciones:

1. Consultar pedidos con `payment_status = authorized`.
2. Consultar en Stripe las autorizaciones del mismo período.
3. Cruzar por `payment_intent`/sesión y mostrar diferencias en una pantalla
   administrativa de solo lectura.
4. Exportar la lista para revisión humana; no cancelar, capturar ni reintentar
   desde ese listado.
5. Auditar cada acción manual en una fase separada, con credenciales rotadas.

No se implementó la pantalla ni se agregó una tarea automática.

---

## 7. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| `pnpm --filter @dtc/backend typecheck` | Correcto |
| `pnpm --filter storefront typecheck` | Correcto |
| `pnpm --filter storefront lint` | 0 errores; 35 avisos `no-img-element` y hooks |
| `pnpm --filter storefront build` | Correcto con `JOVY_NEXT_DIST_DIR` aislado |
| `pnpm --dir apps/backend test:unit` | 54 suites, 498 pruebas |
| `pnpm --filter storefront test:e2e:campaign` | 14/14 |
| Migración de reposición | Aplicada en PostgreSQL efímero |
| API de reposición | Alta, listado, cancelación e idempotencia |
| Job de reposición | `checked=1/notified=1`, segunda ejecución `0/0` |
| Aviso en cuenta | Visible en UI |
| Alternativas | Coincidencia y vacío |
| Snapshot de carrito | Aviso visible a los 31 minutos simulados |
| 20 líneas | 20 renderizadas; mediana 1.199 ms |
| Latencia simulada | Línea independiente sin bloqueo global |
| `git diff --check` | Limpio |

### No ejecutadas

- Stripe conectado, 3DS y operaciones reales de captura/cancelación.
- Dos clientes con Stripe simultáneo.
- Correo o push.
- Latencia de red real en producción.

---

## 8. Archivos principales

**Nuevos**

- `apps/backend/src/modules/jovy-customer-space/models/restock-subscription.ts`
- `apps/backend/src/modules/jovy-customer-space/migrations/Migration20261128120000.ts`
- `apps/backend/src/api/store/jovy/restock-subscriptions/{route.ts,middlewares.ts}`
- `apps/backend/src/lib/jovy/restock-notifications.ts`
- `apps/backend/src/jobs/jovy-restock-notifications.ts`
- `apps/storefront/src/app/api/account/restock-subscriptions/route.ts`
- `apps/storefront/src/app/api/catalog/alternatives/route.ts`
- `apps/storefront/src/features/commerce/restock-button.tsx`
- `apps/storefront/src/features/commerce/cart-alternatives.tsx`
- `apps/storefront/src/features/commerce/cart-changes-notice.tsx`
- `apps/storefront/src/lib/commerce/cart-snapshot.ts`

**Modificados**

- `apps/backend/src/modules/jovy-customer-space/models/customer-notice.ts`
- `apps/backend/src/modules/jovy-customer-space/service.ts`
- `apps/backend/src/api/middlewares.ts`
- `apps/backend/src/api/store/jovy/customer-notices/route.ts`
- `apps/storefront/src/features/account/notices-view.tsx`
- `apps/storefront/src/features/commerce/cart-provider.tsx`
- `apps/storefront/src/features/commerce/cart-line-item.tsx`
- `apps/storefront/src/features/commerce/cart-page.tsx`
- `apps/storefront/src/features/commerce/cart-drawer.tsx`
- `apps/storefront/src/features/commerce/product-purchase.tsx`
- `apps/storefront/src/lib/medusa/customer.ts`
- `docs/101`, `docs/102`

---

## 9. Decisiones pendientes

1. Rotar claves Stripe y autorizar pruebas conectadas.
2. Definir captura y compensación de autorizaciones.
3. Aprobar proveedor y consentimiento para correo/push.
4. Definir equivalencia comercial entre presentaciones.
5. Definir retención y limpieza de snapshots locales.
6. Medir latencia real en un entorno desplegado.
