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
3. `bootstrap-key` asegura la publishable key en `demo-data`. Es el primer proceso que carga la app Medusa tras `migrate`; en una base vacía `createDefaultsWorkflow` crea el store, sales channel y publishable key por defecto, y ese orden serializa la inicialización.
4. `backend` depende de `postgres` healthy + `migrate` y `bootstrap-key` completados. `seed-initial` (perfil `seed`) depende de `migrate` + `bootstrap-key`; `seed` depende de `seed-initial` + `bootstrap-key`; `superadmin` (perfil `admin`) depende de `migrate` + `bootstrap-key`.
5. `storefront` depende de `backend` healthy + `bootstrap-key`; `gateway` de `backend` y `storefront` healthy.

> **Serialización del primer arranque (2026-12-16):** hacer que `backend`/`seed-initial`/`superadmin` dependan de `bootstrap-key` evita que dos procesos Medusa ejecuten `createDefaultsWorkflow` a la vez sobre una base vacía y creen store/canal duplicados (carrera reproducida al construir desde cero).

**Base vacía (inicialización explícita, perfil `seed`):** `docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml --profile seed up -d --build` ejecuta `migrate` (solo esquema/search), `bootstrap-key`, `seed-initial`, `seed` (comercio de laboratorio y catálogo Jovy) y luego la aplicación. Medusa 2.22.6 ejecuta `createDefaultsWorkflow` al cargar la app y crea store/canal/publishable key si faltan; `seed-initial` clasifica el estado (`empty`/`defaults`/`initialized`/`partial`/`inconsistent`), omite sin escribir en `defaults`/`initialized` y aborta con error en `partial`/`inconsistent`. El catálogo comercial lo crean los seeds explícitos del perfil `seed`. No depender de `docker start` como sustituto del arranque normal.

Healthchecks: `pg_isready`, `/health/ready` del backend, `/` del storefront y `/health` del gateway. `restart: unless-stopped` en servicios de aplicación; one-shots `restart: "no"`.

## Reconstrucción desde Git (demo aislada)

1. `git checkout` de la rama/commit a reconstruir en `prototipo/` (no requiere Node ni PostgreSQL en el host; solo Docker Engine con Compose v2 en WSL Debian).
2. Crear `.env` ignorado en la raíz de `prototipo/` con los secretos y configuración de demo (`scripts/demo/generate-demo-env.ps1` genera valores locales; variables obligatorias: `JOVY_DEMO_MODE`, `POSTGRES_*`, `JWT_SECRET`, `COOKIE_SECRET`, `AUTH_MFA_ENCRYPTION_KEY`, `JOVY_COMMERCE_SECRET`, `JOVY_REVALIDATION_SECRET`, `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`, `PUBLIC_BASE_URL`, `PUBLIC_MEDUSA_URL`, `PUBLIC_STOREFRONT_URL`, puertos/bind). No versionar `.env` ni respaldos.
3. **Base nueva:** `docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml --profile seed up -d --build`. Genera defaults de Medusa, publishable key, región, envíos, inventario, catálogo y fichas editoriales; deja `store=1`, `sales_channel=1`, `api_key=2`, `region=1`, `product=25` y 59 variantes (Medusa de laboratorio).
4. **Usuario Admin inicial (una sola vez):** `docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml --profile admin run --rm --no-deps superadmin` (requiere `DEMO_ADMIN_EMAIL`/`DEMO_ADMIN_PASSWORD` en `.env`).
5. **Arranques posteriores:** `docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml up -d`. No ejecuta seeds de perfil; `migrate`/`bootstrap-key` son idempotentes.
6. **Restaurar datos existentes:** conservar el volumen PostgreSQL y recrear solo apps (`up -d --no-deps --force-recreate backend storefront`) o restaurar el dump verificado (`~/jovy-backups/jovycandy_demo_2026-12-16.sql`, SHA-256 `66040535…40f3d97`) en un PostgreSQL aislado antes de cualquier reemplazo.
7. **Publicación:** solo gateway en `8080` con `compose.share.yaml`; para LAN usar `scripts/share-demo.ps1` (portproxy requiere elevación y sigue pendiente AUD-01). No usar `down -v` sin autorización.

## Inicialización, seed y recuperación (2026-12-16)

Procedimiento oficial validado en proyecto aislado (`auditoria-lab/validate-compose-flow.sh` y `validate-baseline.sh`):

| Escenario | Comando | Resultado esperado |
|---|---|---|
| Primer arranque de base vacía | `docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml --profile seed up -d --build` | One-shots `migrate`, `bootstrap-key`, `seed-initial`, `seed` exit 0; backend/storefront/gateway healthy; 1 store, 1 canal, 2 keys, 1 región, 25 productos. |
| Arranque normal posterior | `docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml up -d` | Re-ejecuta `migrate`/`bootstrap-key` de forma idempotente (sin cambios de datos); `seed-initial`/`seed` del perfil no se re-ejecutan. |
| Migraciones posteriores | `docker compose ... up -d` o `run --rm migrate` | Solo esquema y search; `db:migrate` ×2 con snapshot idéntico; nunca ejecuta seeds. |
| Seed inicial explícito | `docker compose ... --profile seed run --rm seed-initial` | `empty` siembra; `defaults`/`initialized` omite con log `Initial seed omitted`; `partial`/`inconsistent` sale con error sin escribir. |
| Seed comercial de demo | `docker compose ... --profile seed run --rm seed` | `seed-commerce-lab` + `seed-jovy-catalog` (depende de `seed-initial` y `bootstrap-key`); re-ejecutable sin cambios lógicos. |
| Recreación de aplicación | `docker compose ... up -d --no-deps --force-recreate backend storefront` | Healthy, datos y seeds intactos. |
| Recuperación tras one-shot fallido | Revisar `docker compose ps -a`; re-ejecutar `docker compose ... up -d migrate` (o el servicio fallido) hasta `exited 0` y luego `up -d` | El one-shot se reinicia y completa; backend arranca; datos intactos. Si el contenedor quedó `Created`/inconsistente con la config, inspeccionar antes de recrearlo; no usar `docker start` como procedimiento. |

- **Estado actual de la demo compartida:** los one-shots inertes del incidente del 2026-12-15 (`migrate` Exited 1, `seed`/`bootstrap-key` Created) siguen presentes y no se tocaron; el backend se actualizó con `up -d --no-deps --no-build backend`. Evaluar su limpieza/recreación antes de un `up -d` completo sobre ese proyecto.
- **Salvaguarda:** sobre una base ya inicializada no ejecutar `--profile seed` sin revisar antes el log de `seed-initial`; ante `partial`/`inconsistent`, detenerse y revisar entidades base.

## Respaldo persistente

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
- **Respaldo persistente:** `/home/opdatos/jovy-backups/jovycandy_demo_2026-12-17.sql` (posterior al funcionamiento normal, previo a normalizar catálogo; 5,417,789 B, SHA-256 `2a2d8561a5b77a7f6af4d813eebe34bb2c8678d6191ced83112f333ec31ac1e5`) y `jovycandy_demo_2026-12-16.sql` (5,416,638 B, SHA-256 `66040535c6eb49e0f75adcd2e587523c3f71830da9752342e43bf142140f3d97`) en WSL home con directorio `700` y archivos `600`. La copia temporal `/tmp/jovy-backups/` no sobrevive a un reinicio de WSL; la ruta persistente es `~/jovy-backups`. Restauración probada en PostgreSQL aislado con snapshot idéntico a la demo (`verify-backup-restore.sh`). Si el respaldo contuviera datos reales de clientes: cifrar en reposo, acceso restringido y política de retención; no subir a servicios externos.
- **Medios persistidos (AUD-10-R):** la API Admin normaliza URLs internas a root-relative en la salida (`media-url.ts` + middleware). La limpieza definitiva de las 190 filas con host LAN antiguo (37 `product.thumbnail`, 92 `image.url`, 16 `order_line_item.thumbnail`, 45 `cart_line_item.thumbnail`) tiene script idempotente con dry-run (`pnpm --dir apps/backend media:normalize`); requiere autorización para aplicar (`CONFIRM_NORMALIZE_MEDIA_URLS=normalize-media-urls`; snapshots con `NORMALIZE_MEDIA_SNAPSHOTS=1`) y respaldo verificado previo.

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
