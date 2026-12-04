# Docker para presentación local

**Estado:** VALIDADO (demo local en Docker).

Esta guía levanta JovyCandy completo en Docker para una demostración en la
misma máquina: PostgreSQL, Medusa (API + Admin), storefront Next.js y los
trabajos de migración, publishable key y seed.

No sustituye a `deploy/staging/`:

| Uso | Archivo | TLS | Redis | Imágenes |
| --- | --- | --- | --- | --- |
| Presentación local | `compose.yaml` | No (loopback HTTP) | No | Se construyen localmente |
| Staging real | `deploy/staging/compose.yaml` | Sí (Caddy) | Sí | GHCR por digest |

## Arquitectura

```text
Navegador
  ├─ http://localhost:3000      → storefront (Next.js standalone)
  └─ http://localhost:9000/app  → Admin de Medusa

Docker Compose
  ├─ storefront :3000  ── MEDUSA_BACKEND_URL=http://backend:9000
  ├─ backend    :9000  ── PostgreSQL interno + volumen de medios
  ├─ postgres   :5432  ── volumen postgres-data
  ├─ migrate            ── `medusa db:migrate` + `db:migrate:search`
  ├─ bootstrap-key      ── crea publishable key en demo-data
  └─ seed               ── comercio de laboratorio + catálogo Jovy
```

El navegador solo habla con el storefront; el storefront habla con Medusa por
la red interna de Compose. El Admin se publica aparte en `:9000/app`.

Si el stack de desarrollo local ya está usando `3000`, `9000` o `5433`, cambiar
en `.env` `STOREFRONT_PORT`, `MEDUSA_PORT`, `POSTGRES_PORT`,
`PUBLIC_STOREFRONT_URL` y `PUBLIC_MEDUSA_URL` antes de levantar la demo.

## Arranque rápido

Requisitos: Docker Engine con Compose v2 y BuildKit (Docker Desktop actual lo
incluye). El repositorio no necesita Node ni PostgreSQL instalados en el host.

```powershell
# Opcional: cambiar puertos o secretos de demostración
Copy-Item .env.demo.example .env

# Construir y levantar todo (la primera vez tarda por el build de Medusa)
docker compose up -d --build

# Ver el estado y los logs
docker compose ps
docker compose logs -f backend storefront
```

Abrir:

- Storefront: <http://localhost:3000>
- Admin Medusa: <http://localhost:9000/app>
- Store API: <http://localhost:9000/store>
- Health/readiness: <http://localhost:9000/health> y
  <http://localhost:9000/health/ready>
- PostgreSQL: `localhost:5433` (credenciales en `.env`)

Crear el usuario administrador de la demo (una sola vez):

```powershell
docker compose --profile admin run --rm --no-deps superadmin
```

Credenciales por defecto de la demo: `admin@jovy.local` /
`jovy-demo-admin-2026`. Cambiarlas con `DEMO_ADMIN_EMAIL` y
`DEMO_ADMIN_PASSWORD` en `.env` antes de compartir la pantalla. La contraseña
debe tener al menos 16 caracteres.

El servicio imprime un aviso de `ts-node` porque la imagen de producción no
incluye devDependencies. Es inocuo: el CLI continúa, ejecuta el script y crea
el usuario.

Apagar:

```powershell
docker compose down          # conserva los volúmenes
docker compose down -v       # borra base de datos, medios y publishable key
```

## Qué hace cada servicio

| Servicio | Tipo | Función |
| --- | --- | --- |
| `postgres` | Largo | PostgreSQL 16 Alpine con volumen y healthcheck. |
| `migrate` | One-shot | Aplica migraciones de Medusa. |
| `bootstrap-key` | One-shot | Crea/recupera la publishable key del storefront y la deja en `demo-data`. |
| `seed` | One-shot | Crea región/tienda MXN, envíos, inventario, catálogo y fichas editoriales. Es idempotente. |
| `superadmin` | Perfil `admin` | Crea el usuario con rol Superadministrador. Solo se ejecuta a mano. |
| `backend` | Largo | Medusa en build de producción, worker `shared`. |
| `storefront` | Largo | Next.js standalone; lee la publishable key del volumen en runtime. |

El orden lo garantiza Compose con `service_completed_successfully`; si `seed`
falla, la aplicación no arranca para evitar una demo a medias.

El seed crea 25 productos Jovy. Medusa también crea sus cuatro productos de
ejemplo (`t-shirt`, `sweatshirt`, `sweatpants`, `shorts`) al inicializar la
tienda; si se quiere un catálogo solo Jovy, archivarlos desde el Admin.

## Variables principales

Todas tienen valores de demostración en `compose.yaml`. Para cambiarlas, copiar
`.env.demo.example` a `.env` (Compose lo carga automáticamente).

| Variable | Default | Uso |
| --- | --- | --- |
| `DEMO_BIND_ADDRESS` | `127.0.0.1` | Interfaz publicada. Usar `0.0.0.0` solo en red de confianza. |
| `STOREFRONT_PORT` | `3000` | Puerto del storefront. |
| `MEDUSA_PORT` | `9000` | Puerto de Medusa y su Admin. |
| `POSTGRES_PORT` | `5433` | Puerto de PostgreSQL (evita el PostgreSQL local del repo). |
| `PUBLIC_STOREFRONT_URL` | `http://localhost:3000` | CORS y metadatos del storefront. |
| `PUBLIC_MEDUSA_URL` | `http://localhost:9000` | CORS, Admin y URL de medios locales. |
| `POSTGRES_*` | `jovy` / `jovy_demo_local_password` / `jovycandy_demo` | Base de datos. |
| `DATABASE_URL` | Se construye en `compose.yaml` | Incluye `?sslmode=disable` porque el PostgreSQL local no tiene TLS. |
| `JWT_SECRET`, `COOKIE_SECRET` | Valores de demo | Firma de sesiones de Medusa. |
| `JOVY_COMMERCE_SECRET` | Valor de demo | Firma de cookies del storefront. |
| `JOVY_REVALIDATION_SECRET` | Valor de demo | Revalidación CMS entre Medusa y Next. |

## Abrir la demo a la red local

1. Copiar `.env.demo.example` a `.env`.
2. Cambiar `DEMO_BIND_ADDRESS=0.0.0.0` y todos los secretos por valores únicos.
3. Ajustar `PUBLIC_STOREFRONT_URL` y `PUBLIC_MEDUSA_URL` a
   `http://<IP-del-host>:<puerto>`.
4. `docker compose up -d --build`.

Con `DEMO_BIND_ADDRESS=0.0.0.0`, el Admin de Medusa sigue usando cookies de
sesión `Secure` porque el runtime es producción. Para una presentación en otra
máquina conviene usar HTTPS o presentar solo el storefront y abrir el Admin en
`localhost`.

## Por qué la configuración es distinta de staging

`compose.yaml` ejecuta el build de producción (`NODE_ENV=production`) para
servir el Admin compilado y no cargar Vite en runtime. El preflight de
staging/producción exige HTTPS, CORS no loopback y almacenamiento S3; ninguna
de esas condiciones aplica a una demo local por HTTP. Por eso el compose fija
`MEDUSA_BUILD=true`, que es la vía explícita que ya usa el build para omitir el
preflight. **No usar `MEDUSA_BUILD=true` fuera de una demo local.**

Para un entorno real, usar `deploy/staging/compose.yaml`, que sí mantiene
TLS, secretos, Redis y el preflight completo.

## Buenas prácticas aplicadas

- Multi-stage: las herramientas de build no llegan a la imagen final.
- `pnpm install --filter` por workspace para la instalación inicial y
  `pnpm deploy --prod` para dejar solo dependencias de producción en la imagen.
- Cache mounts de BuildKit para la tienda de pnpm (`/pnpm/store`): reconstruir
  no vuelve a descargar los paquetes ya cacheados.
- `pnpm deploy --prod` + eliminación de fuentes TypeScript en la imagen de
  Medusa.
- Next.js `output: "standalone"`: el runtime solo lleva el servidor trazado,
  estáticos y `public`.
- Usuario `node` sin privilegios en todas las imágenes de aplicación.
- `.dockerignore` excluye `node_modules`, artefactos, tests, documentación y
  **todos** los `.env` locales, incluidos los anidados.
- PostgreSQL en Alpine y Redis fuera de la demo local: menos superficie y menos
  memoria.
- Healthchecks reales: `/health/ready` valida la base de datos; el storefront
  se comprueba por HTTP.
- Volúmenes nombrados para base de datos, medios y publishable key.
- Puertos publicados en `127.0.0.1` por defecto.

## Comandos útiles

```powershell
# Reconstruir solo una imagen
docker compose build backend
docker compose build storefront

# Aplicar migraciones o seeds de nuevo
docker compose run --rm migrate
docker compose run --rm seed

# Entrar al contenedor de Medusa
docker compose exec backend sh

# Ver la publishable key generada
docker compose run --rm --entrypoint cat backend /app/data/publishable-key.txt

# Tamaño de las imágenes
docker image ls --filter reference=jovycandy-demo-*
```

## Verificación realizada

La topología se validó con puertos alternos (`3100`, `9100`, `5433`) para no
chocar con el stack local del repositorio:

1. `docker compose ... up -d --no-build --wait`: `postgres`, `backend` y
   `storefront` healthy; `migrate`, `bootstrap-key` y `seed` con exit 0.
2. `GET /health/ready`: `{"status":"ready","checks":{"database":"ok"}}`.
3. Store API con la publishable key del volumen: 29 productos (25 Jovy).
4. `GET /es/catalogo` y `/es/productos/jovy-gusanos-gomita`: HTTP 200.
5. `GET /app`: HTML del Admin; login `admin@jovy.local` y
   `GET /admin/users/me` con token: HTTP 200.
6. Tamaños: backend `1.28 GB`, storefront `519 MB`.

Para la verificación manual con los puertos por defecto:

1. `docker compose ps` muestra `postgres`, `backend` y `storefront` healthy.
2. `http://localhost:9000/health/ready` responde OK.
3. `http://localhost:3000` muestra el catálogo sembrado.
4. `http://localhost:9000/app` permite iniciar sesión con el superadmin.
5. Un `docker compose down` seguido de `up -d` conserva catálogo y usuarios.
