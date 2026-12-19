# Checkout: laboratorio y Stripe sandbox

**Estado:** checkout nativo; Stripe sandbox validado en local (2026-12-19). No realiza cobros reales.

## Flujo

```text
Carrito
  → invitado o cliente autenticado; contacto y dirección MX
  → selección de envío de Medusa
  → promociones y revisión de totales de Medusa
  → Payment Element (Stripe habilitado) o sin pago si el total es cero
  → completeCartWorkflow
  → orden Medusa
  → confirmación firmada
```

## Región y envío

`seed:commerce` prepara:

- región México con moneda MXN;
- región fiscal `mx`;
- fulfillment set de México;
- envío estándar (99 MXN) y express (149 MXN);
- proveedor de pago `pp_system_default`.

## Dirección

Se validan correo, nombre, apellidos, dirección, ciudad, estado y código postal de 5 dígitos. El país se fija a México (`mx`). Clientes pueden seleccionar sus direcciones MX; la predeterminada se precarga. Si el carrito ya tiene dirección, al recargar se restauran los datos guardados en Medusa.

## Confirmación

Al completar el carrito:

- Medusa crea la orden real;
- el BFF guarda un resumen firmado en cookie HttpOnly `jovy_last_order`;
- la cookie expira en 10 minutos;
- ni la confirmación ni `/checkout/retorno` buscan pedidos por ID de URL;
- el carrito se elimina de la cookie.

## Seguridad

- El precio, envío y total provienen de Medusa.
- No se aceptan IDs de variante, precios o totales confiados del cliente.
- El pago manual se identifica como de prueba y exige `JOVY_MANUAL_CHECKOUT_FOR_E2E=true` en storefront y backend, además de `JOVY_DEMO_MODE=true` y `DEPLOYMENT_ENV=development`. El backend rechaza `pp_system_default` fuera de ese perfil. El runner de campaña configura esos flags; no se usa en el sandbox Stripe.
- La finalización exige envío seleccionado y carrito no vacío.
- El hook de finalización valida la modalidad de todas las líneas.

## Incidente del pago (2026-12-19)

**Síntoma:** en la auditoría E2E, `POST /store/payment-collections/:id/payment-sessions` con
`pp_stripe_stripe` devolvía `unknown_error` y el BFF `/api/checkout/payment` respondía `503`;
el pago manual se rechazaba como método no autorizado.

**Causa raíz:** deriva de entorno del backend en ejecución. La instancia viva no correspondía a
`apps/backend/.env`: ese archivo tenía `JWT_SECRET == COOKIE_SECRET` (el preflight de runtime lo
rechaza) y apuntaba al puerto de PostgreSQL de desarrollo mientras la base real debía arrancarse
con `pnpm dev:db` (`127.0.0.1:5433/jovycandy_demo`). La clave `sk_test` y el webhook `whsec_` del
archivo local eran válidos; el provider Stripe no estaba operando con la configuración completa
del proceso.

**Corrección:**

- `apps/backend/.env` alineado con el entorno local: secretos únicos y distintos, `DATABASE_URL`
al puerto `5433` con `pnpm dev:db` activo, `DEPLOYMENT_ENV=development`, `JOVY_DEMO_MODE=true`
y revalidación CMS configurada. El backend se reinició con logs a archivo (`logs/backend.log`).
- Verificación directa contra la Store API: la creación de la sesión `pp_stripe_stripe` responde
`200` con un PaymentIntent de prueba (`livemode: false`, `currency: mxn`). En la UI de la tienda,
`/es/checkout` alcanza el paso de pago y monta los iframes del Payment Element de Stripe sin
errores de consola ni alertas.
- Modo de pago único: `payment-provider-policy.ts` (backend) y `checkoutPaymentMode` (storefront)
usan la misma precedencia en desarrollo/demo: Stripe sandbox si está habilitado; si no, pago
manual solo con `JOVY_MANUAL_CHECKOUT_FOR_E2E=true`; en otro caso, deshabilitado. En
staging/producción se conserva Stripe como proveedor comercial.
- Error accionable: `/api/checkout/payment` responde `503` con `supportCode` (`PAGO-…`) y
`retryable: true` ante fallos transitorios; el checkout muestra el código de soporte y un botón
**Reintentar** que vuelve a preparar el pago sin quedarse atrapado en el paso de envío. Un modo
deshabilitado devuelve el mensaje específico sin sugerir reintento.
- Regresión E2E: `apps/storefront/e2e-campaign` levanta PostgreSQL, backend, storefront y un
capturador SMTP propios; cubre compra invitada, pedido en Admin, cancelación Admin → estado
visible en el pedido invitado, y fulfillment + envío Admin → estados «Preparado» y «Enviado»
visibles en el pedido invitado (16/16).

## Pendiente productivo

- Validación conectada del [sandbox Stripe y su webhook](96-PAGOS-SANDBOX-REQUISITOS-Y-CONTRATO.md).
- Paqueterías y tarifas reales.
- Impuestos y CFDI.
- Validación de recuperación de checkout interrumpido y conciliación con Stripe.
