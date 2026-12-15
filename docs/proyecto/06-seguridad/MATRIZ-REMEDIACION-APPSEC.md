# Matriz de remediación AppSec

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** Sprint 1 y 2 cerrados según evidencia; producción NO-GO
**Alcance:** auditoría del 12 de diciembre y remediaciones P0/P1/P2/P3.
**Referencias:** [auditoría](../../seguridad/AUDITORIA-APPSEC-JOVYCANDY-3.0.md), [Sprint 1](../../seguridad/REMEDIACION-CRITICA-2026-12-12.md), [Sprint 2](../../seguridad/REMEDIACION-APPSEC-SPRINT-2.md).
**Limitaciones:** el CI verde del último commit no acredita ausencia de secretos en todo el historial.

## Matriz

| ID | Severidad | Riesgo | Estado anterior | Corrección | Commit | Prueba / resultado | Estado vigente | Riesgo residual |
|---|---|---|---|---|---|---|---|---|
| P0-01 | Crítica | JWT forjable | Secretos públicos | Rotación y preflight | `3ddd9ad` | Token viejo 401; login nuevo 200 | **CERRADO** | Secretos locales fuera de Git. |
| P0-02 | Crítica | Admin público / MFA off | Credenciales demo | Contraseña rotada; TOTP disabled eliminado | `3ddd9ad` | Password viejo 401; nuevo 200; logout | **CERRADO** | MFA no activa; reenrolamiento pendiente. |
| P1-03 | Alta | Pago manual fuera de demo | `pp_system_default` disponible | Allowlist Stripe; manual solo demo+development+flag | `b411e20` | Comercial: sesión/complete 400; demo 200 | **CERRADO** | Flags de demo mal configurados. |
| P1-04 | Alta | Enlaces de pedido forjables | Secreto comercial público | Rotación; sin fallback; token viejo inválido | `3ddd9ad` | Token viejo 404; nuevo 200 | **CERRADO** | Token en URL durante 90 días. |
| P2-05 | Alta | Pedido invitado expone pagos/PII | `payment_collections`/email | Proyección pública + middleware | `b411e20` | Claves públicas; sin PII; página #40 | **CERRADO** | Token de enlace sigue siendo posesión. |
| P2-06 | Alta | `previewUrl` en desarrollo | Preview automático | Flag demo+development | `3ddd9ad` | Sin `previewUrl` fuera de demo | **CERRADO** | — |
| P2-07 | Alta | Rate limit/Proxy spoof | Sin límite; XFF confiado | Caddy overwrite + límite backend | `b411e20` | 10×401, 11.º 429; login 200 | **CERRADO** | Límite en proceso. |
| P2-08 | Media | Dependencias vulnerables | `unzipper` vulnerable | Override 0.12.5; audit high | `b411e20` | Audit exit 0; 5 moderadas | **MITIGADO** | Moderadas pendientes. |
| P2-10 | Alta | Preflight evadible con build | `MEDUSA_BUILD` bypass | Preflight runtime | `3ddd9ad` | Runtime defaults exit 1 | **CERRADO** | — |
| P3-13 | Baja | Token en URL/prefetch | Prefetch y logs | `no-referrer`, sin prefetch, logs filtrados | `b411e20` | Headers y enlace | **CERRADO** | URL aún visible para el usuario. |
| P3-14 | Baja | BFF sin no-store | Cache compartida | `privateJson` | `b411e20` | `/api/account` private/no-store | **CERRADO** | — |
| P3-15 | Baja | CTA `//host`/esquemas | Ruta interna débil | Política URL | `b411e20` | 16/16 pruebas | **CERRADO** | HTTPS externo sin allowlist de hosts. |
| P3-16 | Baja | Secreto de revalidación demo | Secreto público | Rotación | `3ddd9ad` | Firma vieja 401; actual 202 | **CERRADO** | — |
| P3-17 | Baja | POST cart sin origen | CSRF | `assertSameOrigin` | `b411e20` | Origen externo 400; mismo 200 | **CERRADO** | — |
| P2-09 | Media | Repo público sin protecciones | Sin reglas | No modificado | — | Sin cambios remotos | **ABIERTO** | Propietario. |
| P2-11 | Media | Backups en repo | Dumps locales | Fuera de repo | `3ddd9ad` | `git check-ignore` | **PARCIAL** | Cifrado/off-site. |
| P3-12 | Baja | TLS/CSP/HSTS demo | HTTP local | No desplegado | — | Demo HTTP | **ABIERTO** | Producción. |

## Modelo de amenazas actualizado

- **Fronteras:** navegador → Caddy → Next/Medusa; Admin → sesión Medusa → `jovy-authz`; Store API → proyección pública; File Module → medios.
- **Cookies:** cliente `HttpOnly`, `SameSite=Lax`, `Secure` según entorno; verificación 15 min; sesión 7 días.
- **Caché:** BFF autenticado `private, no-store`; páginas públicas con revalidación.
- **Rate limiting:** auth admin/customer y recuperación de pedidos; en proceso, no distribuido.
- **Origen:** mutaciones BFF con `assertSameOrigin`; Caddy sobrescribe headers de proxy.
- **URLs CTA:** rutas internas o HTTPS; sin `javascript:`, `data:`, `//host`.
- **Pedidos invitados:** token HMAC de 90 días; sin PII; 404 real.
- **Pagos:** Stripe único comercial; manual solo demo explícita; integridad de monto/moneda.
- **Secretos:** preflight rechaza defaults; CI usa efímeros; Gitleaks por commit.
- **Gateway:** solo gateway publicado en demo; headers de proxy confiables.
- **Dependencias:** audit high en CI; 5 moderadas.
- **GitHub Actions:** `contents: read`; sin secretos de demo.

## Evidencia y límites

- CI final: `49007711632`, commit `cf44962`, 5/5 jobs.
- HTTP: 15 suites, 125 aprobadas, 3 omitidas; módulos 50; unitarias 596; scripts 18.
- Gitleaks escanea el último commit; el historial completo tiene 11 hallazgos históricos de fixtures/ejemplos, no credenciales productivas. La ampliación a historial requiere allowlist estrecha y autorización.
- No se reproduce explotación ni se publican tokens, dumps ni trazas.
- El CI verde no acredita ausencia de secretos en todo el historial.
- Producción sigue **NO-GO** por P2-09, P2-11, P3-12, MFA, Stripe actual, staging y aceptación.
