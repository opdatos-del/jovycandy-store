# Validación Stripe Sandbox

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** histórico 7–8 dic; no revalidado en la línea base actual
**Alcance:** sandbox local, sin cobros reales.
**Referencias:** [matriz Stripe](../../97-MATRIZ-STRIPE-CHECKOUT-CUENTA.md), [contrato sandbox](../../96-PAGOS-SANDBOX-REQUISITOS-Y-CONTRATO.md), [D22](../13-refinamiento-v3/diagramas/procesos/D22.svg), [política de pagos](../../seguridad/REMEDIACION-APPSEC-SPRINT-2.md).
**Limitaciones:** no se activó Stripe ni se ejecutó una campaña conectada en esta campaña.

## Resultado histórico

| Comprobación | Resultado |
|---|---|
| Intent MXN 100.00 con tarjeta/Link | Correcto |
| Repetición con misma idempotency key | Misma sesión |
| Autorización | Correcta |
| Captura | Correcta |
| Reembolso total | Correcto y conciliado |
| Rechazo de tarjeta | Correcto |
| Cancelación | Correcta |
| Checkout BFF con un solo pedido Medusa | Correcto |
| Webhook firmado entregado | Correcto |
| Reenvío de eventos sin duplicar pedido/captura | Correcto |
| 3DS visual en navegador | **Pendiente** |

La prueba conectada del proveedor fue **7/7** con métodos de prueba; no pasó por PostgreSQL, navegador, Admin ni receptor HTTP. El checkout conectado fue parcial: sesión Stripe, autorización, pedido único, webhook, captura, reenvío y reembolso, pero falta observar un desafío 3DS real.

## Contrato vigente

- Provider oficial `@medusajs/medusa/payment-stripe`, id `pp_stripe_stripe`.
- `capture: false`: autorización y captura separadas.
- Solo `sk_test_`/`rk_test_`, `whsec_`, `pmc_` opcional y PostgreSQL local aislado en puerto no protegido.
- `DATABASE_URL` sin query params; `JOVY_STRIPE_SANDBOX_ALLOW_SHARED_DATABASE` retirado.
- `JOVY_STRIPE_SANDBOX_ALLOW_DEV_DATABASE=true` solo para DEV local expresamente autorizado.
- Storefront exige `pk_test_`, `MEDUSA_BACKEND_URL` loopback y secreto de comercio.
- No hay fallback manual por defecto; `pp_system_default` es una excepción de demo.

La política AppSec Sprint 2 cambió el backend: solo Stripe es comercial; `pp_system_default` exige `JOVY_DEMO_MODE=true`, `DEPLOYMENT_ENV=development` y `JOVY_MANUAL_CHECKOUT_FOR_E2E=true`. Fuera de demo se rechaza al crear sesión y al completar.

## Flujo

1. Carrito con email, dirección, envío y total MXN.
2. `POST /store/payment-collections` y sesión `pp_stripe_stripe`.
3. Payment Element monta Stripe.js; el BFF no crea PaymentIntents ni envía importes.
4. Autorización; el pedido puede quedar autorizado sin capturar.
5. Webhook `/hooks/payment/stripe_stripe` con cuerpo original y firma.
6. Captura desde Admin/workflow; reembolso total/parcial después.
7. Conciliación de pedido, payment collection, intent y evento.

Un HTTP 200 del webhook no prueba firma válida, captura ni pedido completado. La firma y la antigüedad se validan en el consumidor; el `session_id` del intent vincula el evento.

## Separación de estados

- **Autorización:** fondos reservados, sin captura.
- **Captura:** cobro efectivo; puede ser posterior.
- **Reembolso:** devolución total/parcial después de captura.
- **Incierto:** no repetir cobro; consultar pedido y comparar Stripe/Medusa.
- **Duplicado:** reenviar el mismo evento no debe crear otro pedido ni otra captura.
- **Reembolso repetido:** conciliar antes de reintentar.

La evidencia histórica no demuestra idempotencia cacheada; demuestra que una segunda solicitud no duplicó efectos en los casos probados.

## Estado de la demo

La demo LAN mantiene **pago manual** de laboratorio y Stripe deshabilitado (`JOVY_STRIPE_SANDBOX_ENABLED=false`). No se activó Stripe, no se usaron tarjetas reales y no se enviaron eventos a un endpoint remoto.

## Casos no ejecutados en la línea base

- 3DS visual y retorno real.
- Webhook remoto con TLS.
- Eventos retrasados/fuera de orden.
- Reembolso parcial y repetido en esta versión.
- Recuperación de una finalización incierta.
- Conciliación antes de reintentos.
- Stripe sobre `cf44962`.

## Límites

- No se declara Stripe listo para producción.
- No se usaron números de tarjeta, claves ni identificadores financieros reales.
- No se promete entrega exactly-once ni reconciliación automática de reembolsos externos.
- La validación conectada sobre la línea base actual requiere autorización.
