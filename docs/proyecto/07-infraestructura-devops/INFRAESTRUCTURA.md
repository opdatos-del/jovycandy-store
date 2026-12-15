# Infraestructura, ambientes y preparación de staging

> **Actualización 2026-12-12:** perfiles y demo LAN en [OPERACION-DOCKER-WSL-LAN.md](OPERACION-DOCKER-WSL-LAN.md); backup en [VALIDACION-BACKUP-RESTORE.md](VALIDACION-BACKUP-RESTORE.md); Stripe en [VALIDACION-STRIPE-SANDBOX.md](VALIDACION-STRIPE-SANDBOX.md).

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** propuesta de habilitación; sin ejecución de staging
**Alcance:** preflight, CI, ambientes y recuperación.
**Referencias:** [runbook staging](../../89-DESPLIEGUE-STAGING-GHCR.md), [Redis](../../81-REDIS-SERVER-WORKER.md), [archivos](../../82-FILE-MODULE-STORAGE.md), [observabilidad](../../83-OBSERVABILIDAD-MEDUSA.md).
**Limitaciones:** sin infraestructura remota auditada, TLS observado ni restauración medida. La demo Docker se validó localmente; staging sigue pendiente.
**Historial:** 1.0 — distinción entre perfiles y entornos demostrados.

| Ambiente | Evidencia | Topología |
|---|---|---|
| Desarrollo / laboratorio | Configuración y runners aislados; CI reproduce suites | Next + Medusa compartido + PostgreSQL; proveedores de laboratorio. |
| GitHub CI | `ci.yml`, run de este SHA | Cinco jobs; PostgreSQL 16 de servicio para integración. |
| Docker de presentación | `compose.yaml` raíz, Dockerfiles, `docs/110` | Doble stack local en loopback HTTP: Next :3000, Medusa/Admin :9000, PostgreSQL :5433; worker shared, file-local y volúmenes. **No es staging.** |
| Staging | `deploy/staging/`, Dockerfiles, workflow manual en `dev` con condición `main` | Caddy TLS interno, Next, Medusa server+worker, PostgreSQL, Redis y medios locales; GHCR por digest, SSH. Preparado, no desplegado. |
| Producción | Sin ejecución acreditada | Pendiente de decisión, diseño operativo y aceptación. |

El [inventario de variables](VARIABLES.md) lista las claves extraídas de plantillas, sin valores. Consultar `runtime-preflight.ts` para obligatoriedad por perfil. Usar credenciales separadas y gestor aprobado; registrar únicamente nombres al documentar.

### Artefactos de operación existentes

| Artefacto | Qué acredita el código | Qué falta comprobar |
|---|---|---|
| `compose.yaml` raíz | Demo de presentación local: PostgreSQL, migrate, bootstrap-key, seed, backend/Admin y storefront; superadmin opt-in. | No acredita staging, TLS, Redis ni producción. |
| `deploy/staging/compose.yaml` | Servicios de PostgreSQL, Redis, backend, worker, storefront y Caddy; tareas de bootstrap/seed con perfiles. Redis tiene bases lógicas separadas para eventos, workflows, caché, locking y sesión. | Capacidad, segmentación, autenticación, separación efectiva y duración de recuperación; bases lógicas no son separación física. |
| `.github/workflows/staging.yml` | Disparo manual y CI del mismo SHA; environments `staging-images` y `staging`; referencia de imágenes por digest en deploy. | Reglas efectivas de aprobación, registro de imágenes, ejecución y autorización vigentes. |
| `backup.sh` | Export lógico PostgreSQL comprimido y revisión gzip; empaquetado de volúmenes de medios y Redis. | Copia fuera del host, cifrado/retención, restauración real y verificación específica de datos/URLs. |
| `rollback.sh` y `smoke.sh` | Comandos de reversión y smoke. | Compatibilidad con migraciones, tiempos, autoridad para revertir y conciliación de pedidos. |

### Preparación segura, pendiente de autorización

1. Confirmar propietario, topología, DNS, segmentación y permisos GitHub/GHCR. Fijar SHA verde, imagen y digest; verificar protecciones y aprobaciones de environments.
2. Aprovisionar base aislada, aplicación, TLS y almacenamiento persistente con datos sintéticos. Configurar secretos fuera de Git, permisos mínimos y CORS exactos. Definir aislamiento de staging frente a buscadores y visitantes: `robots.ts` permite el rastreo público en el código auditado y no es control de acceso.
3. Ensayar migraciones append-only en laboratorio; verificar esquema y Search. Probar salud, Admin, Store, CMS, compra sintética, latencia y alertas antes de habilitar acceso.
4. Medir rollback a una imagen anterior compatible con esquema. Hacer backup separado de PostgreSQL y medios, restaurar en destino descartable y conciliar pedidos, integridad y URLs. Acordar RPO/RTO a partir del ensayo.
5. Validar logs, métricas, trazas y protección de PII. Si se aprueba Redis/worker/S3, demostrar reintentos, fallos de dependencia y recuperación. Preparar guardia, alarmas y escalado.
