# Operación Docker, WSL y demo LAN

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** demo LAN operativa; staging/producción no desplegados
**Alcance:** perfiles Docker del monorepo y migración a Docker Engine en WSL Debian.
**Referencias:** [D39](../13-refinamiento-v3/diagramas/infraestructura/D39.svg), [D32](../13-refinamiento-v3/diagramas/infraestructura/D32.svg), [D33](../13-refinamiento-v3/diagramas/infraestructura/D33.svg), [D10](../13-refinamiento-v3/diagramas/infraestructura/D10.svg).
**Limitaciones:** la demo no es staging ni producción; el smoke desde un dispositivo físico adicional sigue pendiente.

## Perfiles

| Perfil | Archivos | Publica | Uso |
|---|---|---|---|
| Desarrollo nativo | `scripts/dev-db.ps1` + `pnpm dev` | PostgreSQL 5433; Next 3000; Medusa 9000 | Hot reload; no reconstruye imágenes. |
| Laboratorio efímero | `test:integration:*:ephemeral`, campaña E2E | Puertos aleatorios; PostgreSQL efímero | Pruebas aisladas y limpieza. |
| Docker local completo | `compose.yaml` + `compose.local.yaml` | 3000, 9000, 5433; gateway deshabilitado | Stripe sandbox/local, base y medios. |
| Docker compartido | `compose.yaml` + `compose.share.yaml` | **solo gateway 8080** | Demo LAN por una URL. |
| Contención | `compose.share.yaml` + `compose.containment.yaml` | gateway solo `127.0.0.1:8080` | Reducir exposición temporal. |
| CI | `.github/workflows/ci.yml` | GitHub Actions | Build, tests, seguridad. |
| Staging objetivo | `deploy/staging/compose.yaml` | Caddy 80/443; servicios internos | No desplegado. |
| Producción objetivo | fuera de este repo | — | No definido. |

## Demo LAN

El stack compartido usa `-p jovycandy-share -f compose.yaml -f compose.share.yaml`. Caddy es la única entrada publicada; PostgreSQL, Medusa y storefront no publican puertos al host. El gateway sobrescribe `X-Real-IP` y `X-Forwarded-For` con la conexión real.

Servicios observados:

- `jovycandy-share-gateway-1` healthy, `0.0.0.0:8080`.
- `jovycandy-share-storefront-1` healthy, sin puerto host.
- `jovycandy-share-backend-1` healthy, sin puerto host.
- `jovycandy-share-postgres-1` healthy, sin puerto host.

Volúmenes: `postgres-data`, `media-data`, `demo-data`. El backend monta `media-data` en `/app/static`; el storefront lee `demo-data` para la publishable key. No se eliminaron volúmenes.

## Migración a WSL Debian

Los scripts invocan `wsl -d Debian -- env DOCKER_HOST=unix:///var/run/docker.sock /usr/bin/docker`. La base de desarrollo usa el volumen migrado `jovycandy-local_postgres-data`, publicando solo `127.0.0.1:5433`. Los puertos 3000/9000 quedan para procesos nativos.

`share-demo.ps1` calcula la IP LAN, arranca el stack, espera `/health` y opcionalmente configura `netsh portproxy` y firewall. `docker-local.ps1` lee claves Stripe de archivos ignorados, las pasa solo al entorno del proceso y no las imprime.

## Arranque y healthchecks

La demo usa one-shots ordenados en el arranque normal:

1. `postgres` healthy.
2. `migrate` aplica migraciones de esquema y search (no ejecuta seeds).
3. `bootstrap-key` asegura la publishable key (requiere base ya inicializada).
4. `backend` y `storefront` healthy.
5. `gateway` healthy.

**Base vacía (inicialización explícita, perfil `seed`):** `docker compose ... --profile seed up -d` ejecuta `seed-initial` (store/canal/región base), `bootstrap-key`, `seed` (comercio de laboratorio y catálogo Jovy) y luego la aplicación. El seed inicial es idempotente y se omite si ya existen entidades comerciales base. En arranques normales posteriores el perfil `seed` no se ejecuta. No depender de `docker start` como sustituto del arranque normal.

Healthchecks: `pg_isready`, `/health/ready` del backend, `/` del storefront y `/health` del gateway. `restart: unless-stopped` en servicios de aplicación; one-shots `restart: "no"`.

## Cierre y contingencias

- `share-demo.ps1 -Down` detiene el stack sin borrar volúmenes.
- `compose.containment.yaml` vuelve a loopback sin cambiar firewall del host.
- Un fallo de gateway no debe interpretarse como fallo de Medusa; revisar `docker compose logs`.
- No ejecutar `down -v` sin autorización: elimina datos.
- La demo usa HTTP y cookies no `Secure`; no exponer a Internet.

## Datos y compatibilidad

- PostgreSQL 16.10-alpine en demo.
- Migraciones append-only; no se reescriben las aplicadas. Los seeds (`seed-initial-data`, comercio de laboratorio, catálogo Jovy) no forman parte de `db:migrate`; se ejecutan solo por el perfil `seed` o scripts explícitos y son idempotentes.
- Medios locales en `media-data`; el storefront no accede directo al volumen.
- La publishable key se guarda en `demo-data`; no se versiona.
- La base de demo contiene pedidos #39/#40 y datos sintéticos; no se modificó en esta campaña.

## Evidencia

- Topología: [D39](../13-refinamiento-v3/diagramas/infraestructura/D39.svg).
- Estado de contenedores y health: `docker ps` + `GET /health/ready` = 200.
- Captura de tienda: [home](../10-evidencias/actual-2026-12-12/home-1440.png).
- No se repitió el recorrido E2E completo ni el smoke desde dispositivo físico.

## Límites

- La demo LAN no es staging ni producción.
- El smoke desde un dispositivo físico adicional quedó bloqueado en el documento 116; no se acredita con un navegador del mismo host.
- No hay TLS, HSTS ni cookies `Secure` en la demo HTTP.
- Staging no está desplegado; el perfil `deploy/staging` es configuración preparada.
- No se midieron RTO/RPO ni recuperación remota.
