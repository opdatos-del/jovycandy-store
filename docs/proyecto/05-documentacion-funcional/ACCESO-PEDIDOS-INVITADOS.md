# Acceso a pedidos invitados y posventa

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** implementado y validado en demo/laboratorio
**Alcance:** compra B2C como invitado, enlace firmado, recuperación y proyección pública.
**Referencias:** [D34](../13-refinamiento-v3/diagramas/procesos/D34.svg), [remediación Sprint 2](../../seguridad/REMEDIACION-APPSEC-SPRINT-2.md), [checkout](../../68-CHECKOUT-Y-PAGOS-DEMO.md).
**Limitaciones:** el token no es autenticación general del cliente; no se documentan tokens reales ni procedimientos de explotación.

## Modelo de acceso

El enlace de pedido invitado usa un payload base64url `{ o: orderId, e: expiración }` y una firma HMAC-SHA256 con `JOVY_COMMERCE_SECRET`. La vigencia es de **90 días**. El backend compara la firma con `timingSafeEqual`, valida que el `orderId` coincida y que la expiración sea futura. Sin secreto, o con un secreto público conocido, el enlace se desactiva (`fail-closed`).

El token es una **prueba de posesión del enlace**, no una sesión de cliente ni un JWT de identidad. No concede acceso a la cuenta, a otros pedidos ni a operaciones administrativas.

## Flujo de acceso

1. La confirmación del checkout recibe un pedido de Medusa y muestra un enlace a `/{locale}/pedido/{orderId}?token=...`.
2. El proxy de Next valida la forma del ID y llama a `GET /store/orders/:id` con `x-order-access-token` antes de permitir el streaming.
3. Si el token falta, es inválido o el backend responde error, el proxy reescribe a `/{locale}/pedido/no-disponible` con **404 real**.
4. Si el token es válido, la página carga el detalle. La respuesta pasa por `sanitizeGuestOrderResponse`, que reemplaza `res.json` solo para actores sin sesión.
5. El comprador puede volver al catálogo o pedir otro enlace desde `/es/pedido/recuperar`.

## Recuperación

`POST /store/jovy/orders/recover` acepta folio visible (`#40`, `40`), ID opaco (`order_...`) y correo. Siempre responde **202** con `{ accepted: true }` para no revelar si el pedido existe o si el correo coincide. Si coincide, genera un token nuevo y envía el enlace por correo.

Límites actuales, en memoria y por proceso:

- 3 solicitudes por IP cada 15 minutos;
- 1 solicitud por pedido cada 60 segundos;
- `Retry-After` cuando se bloquea.

El `previewUrl` solo se devuelve si `JOVY_ORDER_RECOVERY_PREVIEW=true`, `JOVY_DEMO_MODE=true` y `DEPLOYMENT_ENV=development`. No se activa solo por estar en desarrollo.

El BFF `POST /api/orders/recover` reenvía la solicitud, valida mismo origen y devuelve la respuesta genérica. El formulario muestra “Si el folio y el correo coinciden, enviamos el enlace” y no confirma existencia.

## Proyección pública

`GET /store/orders/:id` para invitado devuelve únicamente:

```text
id, display_id, status, total, currency_code, created_at,
subtotal, shipping_total, discount_total, payment_status,
fulfillment_status, items[]
```

Cada item: `id, title, variant_title, quantity, unit_price, total, thumbnail`.

No incluye correo, teléfono, direcciones, `customer_id`, `payment_collections`, IDs de pago, metadata, `raw_*`, `items[].detail`, `variant_id` ni `product_id`. La página muestra estado, pago, fulfillment, productos, subtotal, descuento, envío y total.

## Diferencias con cliente autenticado

| Aspecto | Invitado | Cliente autenticado |
|---|---|---|
| Autorización | Token firmado en URL | Cookie de sesión `jovy_customer_token` |
| Datos | Proyección pública sanitizada | Contrato de cuenta de Medusa |
| Acceso a otros pedidos | No | Solo los del cliente autenticado |
| Recuperación | Folio/ID + correo, respuesta genérica | Sesión y recuperación de contraseña |
| Vigencia | 90 días o hasta que el enlace se pierda | Sesión de 7 días |

## Idioma y errores

Las rutas existen en `es` y `en`; el detalle usa el diccionario del locale. Un token inválido o un ID mal formado no muestran datos: la respuesta es el estado 404 y la página “No pudimos abrir este pedido”. La confirmación de checkout no confía en query params ni marca un pago como exitoso por regresar a la URL.

## Evidencia

- Contrato HTTP verificado en demo: solo las claves públicas; `email`, dirección, `payment_collections` y metadata ausentes.
- Página `Pedido #40` renderizada sin filtrar datos; token inválido con 404.
- Captura: [pedido invitado](../10-evidencias/actual-2026-12-12/pedido-invitado-1440.png) y [recuperación](../10-evidencias/actual-2026-12-12/pedido-recuperar-1440.png).
- Matriz AppSec: [REMEDIACION-APPSEC-SPRINT-2](../../seguridad/REMEDIACION-APPSEC-SPRINT-2.md).

## Límites

- El token viaja en la URL; se mitiga con `Referrer-Policy: no-referrer`, logs de Next filtrados y `prefetch={false}`, pero no es invisible para el usuario.
- No existe revocación individual antes de 90 días.
- El rate limit no es distribuido.
- No se probó recuperación con correo real en la demo compartida; se usó respuesta HTTP y plantilla renderizada.
