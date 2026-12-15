# Ciclo de identidad del cliente

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** implementado; flujo verificado por código y evidencias previas
**Alcance:** cliente B2C (`actor_type=customer`), no usuario administrativo (`actor_type=user`).
**Referencias:** [D36](../13-refinamiento-v3/diagramas/seguridad/D36.svg), [cuenta](../../69-CUENTAS-CLIENTE-B2C.md), [Sprint 2](../../seguridad/REMEDIACION-APPSEC-SPRINT-2.md).
**Limitaciones:** no se creó una cuenta nueva en la demo compartida; no se declara OTP de seis dígitos.

## Registro

`POST /api/account/register` valida correo, contraseña de al menos 8 caracteres, nombre y apellidos; aplica rate limit por cuenta/IP y mismo origen. Llama a `/auth/customer/emailpass/register`, crea el customer y, si Medusa exige verificación, devuelve `verificationRequired: true` con un token **sin actor**.

Ese token no es una sesión. Solo sirve para `requestCustomerVerification` y `confirmCustomerVerification`.

## Verificación pendiente

Mientras no se confirma, el BFF guarda en la cookie HttpOnly `jovy_verification`:

- token sin actor;
- correo;
- nombre y apellidos opcionales.

La cookie dura **15 minutos**, es `SameSite=Lax` y usa `Secure` solo cuando el entorno lo permite. No sustituye a `jovy_customer_token`.

La solicitud `POST /api/account/verification/request` reenvía el código; permite 5 intentos por IP/correo cada 10 minutos. La confirmación `POST /api/account/verification/confirm` acepta un código de 20 a 200 caracteres y permite 10 intentos por IP/correo cada 10 minutos. Si no hay contraseña (por ejemplo, tras recargar), el correo queda verificado y se pide iniciar sesión; si hay contraseña, intenta abrir sesión.

## Enlace de confirmación

`/es/verificar?token=...` no confirma en el `GET`. Muestra un botón y `VerificationLink` hace un `POST /api/account/verification/confirm-link` con el token. Así un escáner de correo no consume el enlace de un solo uso.

El token de verificación es un valor aleatorio largo, no un OTP numérico de seis dígitos. La plantilla indica que caduca en 15 minutos y que solo se usa una vez.

## Sesión

Al confirmar o iniciar sesión, el BFF guarda `jovy_customer_token`:

- HttpOnly;
- `SameSite=Lax`;
- `Secure` según el entorno;
- `Path=/`;
- **7 días**.

La caché de cliente dura 30 segundos. Un `401` de Medusa limpia la cookie; un timeout transitorio conserva al último cliente verificado para no expulsar por un fallo de red.

## Recuperación de contraseña

`POST /api/account/password/request` responde siempre `{ ok: true }` para no enumerar cuentas. Medusa emite `auth.password_reset`; el subscriber de cliente envía un enlace a `/es/restablecer?token=...` con vigencia de 15 minutos.

`POST /api/account/password/reset` valida el token con patrón de tres segmentos, actualiza la contraseña y, si puede, inicia sesión y llama a `/store/jovy/security/password-changed` para enviar el aviso de cambio. Si el login automático falla, el cambio ya quedó aplicado.

## Backfill de identidades históricas

`backfill-customer-email-verification.ts` marca como verificadas las identidades con `app_metadata.customer_id` y proveedor `emailpass`. No toca identidades de Admin ni invitados. Sin este relleno, un cliente histórico quedaría detenido esperando un código después de activar `authVerificationsPerActor`.

## Actor customer frente a actor user

| Aspecto | Customer | User Admin |
|---|---|---|
| Ruta | `/auth/customer/emailpass` | `/auth/user/emailpass` |
| Cookie | `jovy_customer_token` | Sesión de Medusa Admin |
| Verificación | Email obligatorio para nuevas identidades | Flujo de Admin; MFA no activa |
| Autorización | Propiedad de pedidos/cuenta | `jovy-authz` por rol/permiso |
| Recuperación | Storefront `/es/restablecer` | Admin `/app/reset-password` |

## Evidencia y límites

- Código: `customer-session.ts`, `customer.ts`, rutas `api/account/verification/*`, `password/*`, `verification-link.tsx`, `password-reset.tsx`.
- Evidencia previa de campaña: cuenta, direcciones, pedidos y denegaciones entre clientes en `docs/105-MATRIZ-E2E-Y-ACEPTACION-DEV.md`.
- No se creó una cuenta nueva ni se envió correo real en la demo compartida.
- No se capturó un desafío de verificación nuevo; la captura de correo es una plantilla renderizada, no una entrega.
- La cookie de verificación contiene un token sin actor; no se debe presentar como autenticación.
- MFA de administradores sigue pendiente; no se representa como habilitada.
