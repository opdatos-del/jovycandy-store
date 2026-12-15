# Inventario de variables de las plantillas

**Versión:** 1.1 · **Fecha:** 2026-12-12 · **Estado:** extraído de las plantillas versionadas en `cf44962`
**Alcance:** nombres de variables declarados en plantillas versionadas.
**Referencias:** [perfiles y preparación](INFRAESTRUCTURA.md), `apps/backend/src/lib/jovy/runtime-preflight.ts`.
**Limitaciones:** una clave en plantilla no demuestra que esté configurada; una clave de código puede no aparecer en plantilla. No incluye valores.
**Historial:** 1.0 — inventario por plantilla. · 1.1 — variables de demo, MFA y correo transaccional (SMTP/Resend). · 1.1 — variables de identidad, demo, MFA y correo transaccional (SMTP/Resend).

## apps/backend/.env.example

| Variable | Entrada en plantilla |
|---|---|
| NODE_ENV | Declarada |
| DEPLOYMENT_ENV | Declarada |
| DATABASE_URL | Declarada |
| STORE_CORS | Declarada |
| ADMIN_CORS | Declarada |
| AUTH_CORS | Declarada |
| JWT_SECRET | Declarada |
| COOKIE_SECRET | Declarada |
| AUTH_MFA_ENCRYPTION_KEY | Declarada |
| JOVY_DEMO_MODE | Declarada |
| JOVY_COMMERCE_SECRET | Declarada |
| JOVY_REVALIDATION_SECRET | Declarada |
| JOVY_MANUAL_CHECKOUT_FOR_E2E | Declarada |
| WORKER_MODE | Declarada |
| FILE_STORAGE_PROVIDER | Declarada |
| FILE_BACKEND_URL | Comentada |
| MEDUSA_FF_CACHING | Comentada |
| MEDUSA_REDIS_ENABLED | Comentada |
| EVENTS_REDIS_URL | Comentada |
| WORKFLOW_REDIS_URL | Comentada |
| CACHE_REDIS_URL | Comentada |
| LOCKING_REDIS_URL | Comentada |
| SESSION_REDIS_URL | Comentada |
| SESSION_REDIS_PREFIX | Comentada |
| S3_FILE_URL | Comentada |
| S3_ACCESS_KEY_ID | Comentada |
| S3_SECRET_ACCESS_KEY | Comentada |
| S3_REGION | Comentada |
| S3_BUCKET | Comentada |
| S3_ENDPOINT | Comentada |
| STAGING_ALLOW_LOCAL_STORAGE | Comentada |
| STOREFRONT_REVALIDATION_URL | Comentada |
| STOREFRONT_REVALIDATION_SECRET | Comentada |
| STOREFRONT_REVALIDATION_TIMEOUT_MS | Comentada |
| OTEL_ENABLED | Comentada |
| OTEL_TRACES_EXPORTER | Comentada |
| OTEL_SERVICE_NAME | Comentada |
| JOVY_STRIPE_SANDBOX_ENABLED | Declarada |
| STRIPE_API_KEY | Comentada |
| STRIPE_WEBHOOK_SECRET | Comentada |
| STRIPE_PAYMENT_METHOD_CONFIGURATION | Comentada |
| JOVY_ORDER_RECOVERY_PREVIEW | Comentada |
| JOVY_MAIL_FROM | Comentada |
| RESEND_API_KEY | Comentada |
| SMTP_HOST | Comentada |
| SMTP_PORT | Comentada |
| SMTP_SECURE | Comentada |
| SMTP_USER | Comentada |
| SMTP_PASS | Comentada |

Bloque de correo y recuperación de pedidos invitados: sin `RESEND_API_KEY` o `SMTP_HOST` configurados no se envía correo; para desarrollo local `pnpm dev:mail` levanta SMTP en `127.0.0.1:1025` con bandeja Mailpit en `http://localhost:8025`. Esto es coherente con el inventario de evidencias: se acreditan plantillas renderizadas y capturas de laboratorio, no entrega real mediante proveedor externo.

## apps/backend/.env.template

| Variable | Entrada en plantilla |
|---|---|
| NODE_ENV | Declarada |
| DEPLOYMENT_ENV | Declarada |
| DATABASE_URL | Declarada |
| STORE_CORS | Declarada |
| ADMIN_CORS | Declarada |
| AUTH_CORS | Declarada |
| JWT_SECRET | Declarada |
| COOKIE_SECRET | Declarada |
| WORKER_MODE | Declarada |
| FILE_STORAGE_PROVIDER | Declarada |
| FILE_BACKEND_URL | Comentada |

## apps/storefront/.env.example

| Variable | Entrada en plantilla |
|---|---|
| NEXT_PUBLIC_SITE_URL | Declarada |
| NEXT_PUBLIC_MEDUSA_BACKEND_URL | Declarada |
| NEXT_PUBLIC_MEDUSA_PUBLISHABLE_API_KEY | Declarada |
| SITE_URL | Declarada |
| MEDUSA_BACKEND_URL | Declarada |
| MEDUSA_PUBLISHABLE_API_KEY | Declarada |
| JOVY_COMMERCE_SECRET | Declarada |
| JOVY_REVALIDATION_SECRET | Declarada |
| JOVY_STRIPE_SANDBOX_ENABLED | Declarada |
| STRIPE_PUBLISHABLE_KEY | Comentada |

## deploy/staging/.env.staging.example

| Variable | Entrada en plantilla |
|---|---|
| STAGING_HOST | Declarada |
| GHCR_NAMESPACE | Declarada |
| IMAGE_TAG | Declarada |
| BACKEND_IMAGE | Declarada |
| STOREFRONT_IMAGE | Declarada |
| IMAGE_PULL_POLICY | Declarada |
| POSTGRES_USER | Declarada |
| POSTGRES_PASSWORD | Declarada |
| POSTGRES_DB | Declarada |
| REDIS_PASSWORD | Declarada |
| JWT_SECRET | Declarada |
| COOKIE_SECRET | Declarada |
| AUTH_MFA_ENCRYPTION_KEY | Declarada |
| JOVY_COMMERCE_SECRET | Declarada |
| JOVY_REVALIDATION_SECRET | Declarada |
| MEDUSA_PUBLISHABLE_API_KEY | Declarada |
