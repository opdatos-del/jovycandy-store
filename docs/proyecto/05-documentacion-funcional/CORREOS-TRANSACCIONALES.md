# Correos transaccionales

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** implementado; transporte y plantillas inspeccionados
**Alcance:** correos de tienda y Admin de JovyCandy 3.0.
**Referencias:** [D35](../13-refinamiento-v3/diagramas/procesos/D35.svg), [mailer](../../../apps/backend/src/lib/jovy/mailer.ts), [subscribers](../../../apps/backend/src/subscribers), [Mailpit](../../../scripts/dev-mail.ps1).
**Limitaciones:** no se enviaron correos reales; las capturas usan plantillas renderizadas con datos sintéticos y enlaces saneados.

## Transporte

`sendMail` resuelve un solo transporte:

1. Si `SMTP_HOST` existe, usa SMTP con `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER` y `SMTP_PASS`.
2. Si SMTP no está configurado, intenta Resend con `RESEND_API_KEY`.
3. Si no hay ninguno, devuelve `{ delivered: false, transport: "none" }`.

**No hay fallback automático de SMTP a Resend.** Si SMTP está configurado y falla, el resultado es `delivered: false, transport: "smtp"` y el llamador solo registra una advertencia. Lo mismo aplica a Resend: un fallo no se reintenta y el correo no se reenvía por otro canal.

El remitente sale de `JOVY_MAIL_FROM` o del fallback `JovyCandy <pedidos@jovycandy.mx>`. El transporte se cachea por host, puerto y usuario. No se registran destinatarios, tokens ni cuerpos completos.

## Configuración local

| Variable | Uso |
|---|---|
| `SMTP_HOST=127.0.0.1` | Mailpit local. |
| `SMTP_PORT=1025` | Puerto SMTP de Mailpit. |
| `SMTP_SECURE=false` | Mailpit no usa TLS local. |
| `RESEND_API_KEY` | Alternativa cuando no hay SMTP. |
| `JOVY_MAIL_FROM` | Remitente visible. |
| `PUBLIC_STOREFRONT_URL` | Base de enlaces de tienda. |
| `PUBLIC_MEDUSA_URL` | Base de enlaces Admin. |

`scripts/dev-mail.ps1` levanta `axllent/mailpit` con SMTP en `127.0.0.1:1025` y bandeja en `http://localhost:8025`. No envía correo a Internet.

## Plantillas y disparadores

| Correo | Disparador / archivo | Plantilla | Notas |
|---|---|---|---|
| Confirmación de pedido | `order.placed` → `jovy-guest-order-confirmation.ts` | `sendOrderConfirmationEmail` | Enlace firmado de 90 días; se envía a cualquier pedido con email. |
| Recuperación de pedido | `POST /store/jovy/orders/recover` | `sendOrderRecoveryEmail` | Solo si folio/ID y correo coinciden; respuesta genérica. |
| Verificación de correo | `auth.verification_requested` → `jovy-customer-verification.ts` | `renderCustomerVerificationEmail` | Token largo de un solo uso; no es OTP de 6 dígitos. |
| Reset de contraseña cliente | `auth.password_reset` (`customer`) → `jovy-password-reset.ts` | `renderCustomerPasswordResetEmail` | Enlace de 15 minutos. |
| Contraseña cambiada | `POST /store/jovy/security/password-changed` | `renderCustomerPasswordChangedEmail` | Requiere cliente autenticado. |
| Reset Admin | `auth.password_reset` (`user`) | `renderAdminEmail` | Enlace `/app/reset-password`; 15 minutos. |
| Invitación Admin | `invite.created` / `invite.resent` | `renderAdminEmail` | Enlace `/app/invite`; una sola vez. |
| Pago fallido | webhook de pago → `jovy-payment-failed.ts` | `renderPaymentFailedEmail` | Solo acción `FAILED`; enlace al carrito. |

Las plantillas de cliente y Admin usan tablas e inline styles,logo de marca y versión texto. La verificación incluye enlace y texto alternativo; el correo de pedido incluye enlace y total.

## Deduplicación y fallos

- Confirmación de pedido: escribe `metadata.jovy_confirmation_email_at` **antes** de enviar. Un fallo de entrega no se reintenta automáticamente.
- Pago fallido: escribe `metadata.jovy_failure_email_at` en la sesión **antes** de enviar. Mismo límite.
- Verificación, reset e invitación dependen del evento de Medusa; no tienen una cola de reintentos propia.
- `sendMail` devuelve el resultado y los subscribers solo registran advertencia si no se entregó.

Por tanto, no se promete entrega garantizada, exactamente una vez ni reintentos durables. La marca previa evita duplicados en reentregas del mismo evento, pero puede dejar un correo sin enviar si el transporte falla después de marcarlo.

## Evidencia visual

Capturas de plantillas renderizadas desde el código real, con datos sintéticos y enlaces saneados:

- [Verificación](../10-evidencias/actual-2026-12-12/correo-verificacion.png)
- [Reset cliente](../10-evidencias/actual-2026-12-12/correo-reset-cliente.png)
- [Invitación Admin](../10-evidencias/actual-2026-12-12/correo-invitacion-admin.png)
- [Confirmación de pedido](../10-evidencias/actual-2026-12-12/correo-confirmacion-pedido.png)
- [Pago fallido](../10-evidencias/actual-2026-12-12/correo-pago-fallido.png)

Los HTML saneados están en `docs/proyecto/10-evidencias/actual-2026-12-12/correos/`. No incluyen tokens válidos.

Clasificación de la evidencia de correo en este corte:

| Clase | Estado |
|---|---|
| Plantilla renderizada | **Acreditada**: 5 PNG y 8 HTML renderizados del código real, datos sintéticos y enlaces saneados. |
| Correo recibido | **No ejecutado**: no hubo envío a Mailpit ni a ninguna bandeja en esta campaña. |
| Enlace utilizado | **Parcial**: el enlace firmado de pedido invitado se usó en navegador para abrir el pedido #40 (captura de [EV-019](../10-evidencias/actual-2026-12-12/pedido-invitado-1440.png)); los enlaces de los correos aparecen saneados y no se usaron. |
| Flujo completo con correo | **No ejecutado**: no se acredita un recorrido end-to-end que incluya envío, recepción y uso del enlace. |
| Entrega mediante proveedor externo | **No ejecutado**: sin `SMTP_HOST` ni `RESEND_API_KEY` reales; no hay pruebas de entrega, rebote ni SPF/DKIM/DMARC. |

## Límites

- No se ejecutó un envío real a Mailpit en esta campaña; se verificó la selección de transporte por código y las plantillas por renderizado.
- No hay pruebas de entrega, rebote, queja, SPF/DKIM/DMARC ni reputación.
- No hay reintentos durables ni outbox.
- El enlace de verificación se muestra en el correo; el flujo exige un POST explícito para que un escáner no lo consuma.
- El correo de pago fallido solo puede acreditarse funcionalmente si se reproduce el evento de pago correspondiente.
