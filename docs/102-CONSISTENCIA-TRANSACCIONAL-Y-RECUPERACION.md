# Consistencia transaccional y recuperación

**Estado:** investigación y pruebas ejecutadas; mejoras seguras implementadas.
Sin commit ni push. Base publicada: `b0d1439`.
**Complementa:** `docs/101-OPTIMIZACION-CARRITO-Y-DISPONIBILIDAD.md`.
**Cierre de reposición, alternativas y rendimiento:** `docs/103-CIERRE-TRANSACCIONAL-RECUPERACION-Y-REPOSICION.md`.

---

## 1. Ciclo real de inventario y pedido

Evidencia obtenida con PostgreSQL efímero, Store API y workflows nativos de
Medusa 2.22.6:

1. Agregar una variante al carrito **no reserva** stock. Dos carritos pueden
   contener la misma última unidad.
2. La comprobación autoritativa ocurre al **completar el carrito**.
3. Al crear el pedido se crea una reserva nativa y se descuenta la
   disponibilidad.
4. Si no hay stock, Medusa responde `400 not_allowed` con el mensaje de stock
   insuficiente y no crea pedido ni reserva.
5. Cancelar un pedido libera `reserved_quantity`; el nivel vuelve a estar
   disponible para venta.
6. El carrito rechazado conserva sus artículos y queda abierto para corregirlo.

### Secuencia

```mermaid
sequenceDiagram
  participant C as Cliente
  participant S as Storefront/BFF
  participant M as Medusa Cart/Order
  participant I as Inventory
  participant P as Stripe

  C->>S: Agregar al carrito
  S->>M: POST line-item
  M-->>S: carrito (sin reserva)
  C->>S: Iniciar checkout
  S->>M: Crear payment collection/session
  C->>P: Autorizar pago (capture=false)
  P-->>S: Autorización
  C->>S: Confirmar pedido
  S->>M: POST /carts/:id/complete
  M->>I: Validar y reservar stock
  alt stock disponible
    I-->>M: reserva creada
    M-->>S: pedido
    S-->>C: confirmación
    Note over M,P: Captura manual posterior
  else stock agotado o carrera perdida
    I-->>M: not_allowed
    M-->>S: 400/409
    S-->>C: carrito conservado + explicación
    Note over S,P: Autorización Stripe puede quedar pendiente.<br/>No se cancela automáticamente sin política comercial.
  end
```

---

## 2. Pruebas de concurrencia reales

### T01 — última unidad

- Stock: 1.
- Dos carritos independientes con 1 unidad cada uno.
- Ambos completan en paralelo.

Resultado:

| Resultado | Valor |
|---|---|
| Pedido válido | 1 |
| Segundo comprador | `400 not_allowed` |
| Inventario | `stocked=1`, `reserved=1`, disponible 0 |
| Reservas | 1 unidad |
| Inventario negativo | No |
| Carrito rechazado | Conservado, abierto |

### T02 — tres compradores, dos unidades

- Stock: 2.
- Tres carritos con 1 unidad.
- Completados en paralelo.

Resultado:

| Resultado | Valor |
|---|---|
| Pedidos válidos | 2 |
| Rechazado | 1 (`not_allowed`) |
| Inventario | `stocked=2`, `reserved=2`, disponible 0 |
| Sobreventa | No |

### Cancelación

- Se canceló el pedido creado en T01 con `cancelOrderWorkflow`.
- `reserved_quantity` volvió a 0 y la unidad quedó disponible.
- El pedido quedó `canceled`.

### Doble confirmación

- Dos `POST /complete` concurrentes sobre el mismo carrito.
- Resultado: **un pedido** y un `400 invalid_data`
  (`Payment ... already exists`).
- No se creó un segundo pedido ni una segunda captura.

### DELETE nativo

La respuesta real de Medusa 2.22.6 para eliminar una línea incluye:

```json
{
  "id": "cali_...",
  "object": "line-item",
  "deleted": true,
  "parent": { "...": "carrito completo con items y totales" }
}
```

Por tanto, el BFF ahora reutiliza `parent` y **elimina el GET adicional**. Solo
relee el carrito si `parent` no viene o no se puede normalizar.

---

## 3. Stripe y autorizaciones inciertas

### Lo confirmado

- `capture: false` se conserva.
- La orden se crea con la autorización existente.
- La captura es una operación posterior y explícita.
- No hay pruebas conectadas nuevas: las claves anteriores están comprometidas
  y deben rotarse.

### Riesgo abierto

Si Stripe autoriza y Medusa rechaza la creación del pedido por stock:

- no se crea pedido;
- no se reserva stock;
- la autorización puede permanecer en Stripe;
- el BFF devuelve 409 y conserva el carrito;
- **no se cancela automáticamente la autorización** porque no existe una
  política comercial aprobada ni credenciales nuevas para probar la
  compensación.

No se debe reintentar el cobro sin consultar el estado. La UI ya impide el
doble envío y muestra el 409; el webhook y la idempotencia nativos no se
modificaron.

### Política operativa propuesta

1. Revisar a diario pedidos con `payment_status=authorized` y autorizaciones
   sin pedido en Stripe.
2. Cancelar la autorización en Stripe y liberar la sesión de pago cuando no
   exista pedido, usando una operación administrativa auditada.
3. No capturar pedidos cancelados.
4. Definir un límite de tiempo para autorizaciones pendientes.
5. Implementar la compensación automática solo después de probarla con claves
   nuevas y un entorno aislado.

**No se implementó cancelación automática.**

---

## 4. Alta al carrito

- El botón cambia a «Agregando…» de inmediato.
- La primera alta no puede mostrar una línea antes de que exista un carrito;
  se confirma con Medusa.
- Si el carrito ya existe y se agrega una variante nueva, el proveedor puede
  mostrar una línea provisional marcada «Actualizando…», sin habilitar
  checkout.
- Cualquier error retira la línea provisional y relee el carrito.
- No se inventan precios ni disponibilidad.
- Medición de la prueba de alta con 1.5 s de latencia simulada: el contador no
  cambió antes de la respuesta en el primer alta; la confirmación llegó a los
  ~2.3 s. No se presenta como mejora de latencia del POST.

La optimización fuerte sigue siendo cantidades y eliminación. El alta no se
declara optimista en todos los casos.

---

## 5. Disponibilidad y recuperación

Se conserva el contrato de `docs/101`:

- `available`, `limited`, `out_of_stock`, `unavailable`, `not_checked`,
  `backorder_allowed`, `not_managed`.
- Ajuste explícito de cantidad.
- Checkout bloqueado para líneas bloqueantes.
- Finalización rechazada si el stock cambia después de iniciar el pago.
- Alternativas: enlace a la ficha del producto con relacionados; no se creó un
  recomendador por familia/categoría.
- No se eliminan ni sustituyen productos automáticamente.

---

## 6. Reposición, alternativas y carritos abandonados

- Reposición implementada como aviso **interno** en `docs/103`: suscripción
  autenticada por variante, cancelación, job cada 5 minutos y aviso en la
  cuenta. No hay correo ni reserva de stock.
- Alternativas: la ficha mantiene relacionados por familia/categoría y el
  carrito consulta bajo demanda productos publicados del mismo canal, colección
  o categoría. No se elimina ni sustituye ninguna línea automáticamente.
- Carrito abandonado: snapshot local mínimo (precio unitario, descuento y
  promociones) con comparación tras 30 minutos. El aviso explica el cambio; el
  precio vigente sigue siendo el de Medusa.
- Se mantiene la cookie de carrito de 30 días y la revalidación al volver a la
  pestaña.
- No se reserva stock por abandono ni se recupera por correo.

---

## 7. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| `test:e2e:campaign` | 14/14 |
| Typecheck / lint / build | Correctos; 0 errores lint |
| Concurrencia T01 | 1 pedido, 1 rechazo, sin sobreventa |
| Concurrencia T02 | 2 pedidos, 1 rechazo, sin sobreventa |
| Cancelación | Reserva liberada |
| Doble complete | 1 pedido, sin duplicado |
| DELETE `parent` | Verificado en Store API |
| axe carrito limitado/agotado | 0 violaciones |
| Reposición interna | Suscripción, cancelación, job y aviso en cuenta |
| Alternativas de carrito | Colección compartida; sin coincidencias devuelve vacío |
| Snapshot de precio | Aviso tras cambiar snapshot y superar 30 min |
| 20 líneas | 20 líneas renderizadas; mediana de recarga 1.199 ms en dev |
| `git diff --check` | Limpio |

### No ejecutadas

- Stripe conectado, 3DS, autorización/captura/cancelación real.
- Dos clientes con Stripe simultáneo.
- Cambios de precio en dos pestañas después del último cambio.
- Correo o push de reposición (sin proveedor autorizado).

---

## 8. Decisiones pendientes

1. Rotar claves Stripe y autorizar pruebas conectadas.
2. Definir política de captura y cancelación de autorizaciones.
3. Decidir si se implementa compensación automática de autorizaciones.
4. Aprobar proveedor y consentimiento para correo/push de reposición.
5. Definir reglas comerciales de equivalencia entre presentaciones.
6. Definir retención y limpieza de snapshots locales de carrito.
7. Medir latencia real de red en un entorno desplegado.

---

## 9. Archivos modificados

- `apps/storefront/src/lib/medusa/store.ts` — `parent` en DELETE.
- `apps/storefront/src/features/commerce/cart-provider.tsx` — alta provisional
  acotada.
- `apps/storefront/src/features/commerce/cart-line-item.tsx` — estado
  provisional.
- `apps/storefront/src/lib/medusa/store.ts` — contrato de disponibilidad ya
  existente.
- `docs/102-CONSISTENCIA-TRANSACCIONAL-Y-RECUPERACION.md`.

No se modificaron workflows nativos, modelos de inventario, pedidos históricos
ni datos de desarrollo.
