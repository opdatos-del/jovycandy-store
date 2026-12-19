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
  ├─ http://localhost:8080       → storefront (Next.js standalone)
  └─ http://localhost:8080/app   → Admin de Medusa

Docker Compose
  ├─ gateway    :8080  ── Caddy: un solo origen para storefront y Admin
  ├─ storefront :3000  ── MEDUSA_BACKEND_URL=http://backend:9000
  ├─ backend    :9000  ── PostgreSQL interno + volumen de medios
  ├─ postgres   :5432  ── volumen postgres-data
  ├─ migrate            ── `medusa db:migrate` + `db:migrate:search`
  ├─ bootstrap-key      ── crea publishable key en demo-data (primer proceso Medusa tras migrate)
  └─ seed-initial + seed ── perfil `seed`: base inicial + comercio de laboratorio + catálogo Jovy
```

El navegador habla con un único origen (`:8080`). Caddy envía `/app`, `/admin`,
`/store`, `/auth`, `/static`, `/health`, `/hooks` y `/cloud` a Medusa; el resto
va al storefront. Los puertos directos `:3000` y `:9000` siguen disponibles
para depuración local en `compose.yaml`, pero la URL compartida es la del
gateway.

Si el stack de desarrollo local ya está usando `3000`, `9000` o `5433`, cambiar
en `.env` `GATEWAY_PORT`, `STOREFRONT_PORT`, `MEDUSA_PORT`, `POSTGRES_PORT` y
`PUBLIC_BASE_URL` antes de levantar la demo.

## Arranque rápido

Requisitos: Docker Engine con Compose v2 y BuildKit (Docker Desktop actual lo
incluye). El repositorio no necesita Node ni PostgreSQL instalados en el host.

```powershell
# Opcional: cambiar puertos o secretos de demostración
Copy-Item .env.demo.example .env

# Base nueva: construir y levantar todo con el perfil seed (la primera vez tarda por el build de Medusa)
docker compose --profile seed up -d --build

# Arranques posteriores de una base ya inicializada (no re-ejecuta seeds de perfil)
docker compose up -d

# Ver el estado y los logs
docker compose ps
docker compose logs -f backend storefront
```

Abrir:

- Storefront: <http://localhost:8080>
- Admin Medusa: <http://localhost:8080/app>
- API a través del gateway: <http://localhost:8080/store>
- Health/readiness: <http://localhost:8080/health> y
  <http://localhost:8080/health/ready>
- Acceso directo de depuración: <http://localhost:3000>,
  <http://localhost:9000/app> y PostgreSQL `localhost:5433`.

Crear el usuario administrador de la demo (una sola vez):

```powershell
docker compose --profile admin run --rm --no-deps superadmin
```

Credenciales de la demo: se configuran con `DEMO_ADMIN_EMAIL` y
`DEMO_ADMIN_PASSWORD` en `.env` (ignorado por Git). Define una contraseña única
de al menos 16 caracteres antes de crear el superadmin; no uses valores
públicos ni la escribas en scripts o documentación.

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
| `migrate` | One-shot | Aplica migraciones de Medusa (esquema y search; no ejecuta seeds). |
| `bootstrap-key` | One-shot | Crea/recupera la publishable key del storefront y la deja en `demo-data`. Al cargar la app Medusa en una base vacía crea también los defaults (store/canal/publishable key) en un único proceso. |
| `seed-initial` | Perfil `seed` | Inicialización explícita e idempotente de una base vacía; clasifica el estado base y omite si ya existen defaults/entidades, o aborta si la base está parcial/inconsistente. |
| `seed` | Perfil `seed` | Crea región/tienda MXN, envíos, inventario, catálogo y fichas editoriales (depende de `seed-initial` y `bootstrap-key`). Es idempotente. |
| `superadmin` | Perfil `admin` | Crea el usuario con rol Superadministrador. Solo se ejecuta a mano. |
| `backend` | Largo | Medusa en build de producción, worker `shared`. |
| `storefront` | Largo | Next.js standalone; lee la publishable key del volumen en runtime. |
| `gateway` | Largo | Caddy en `:8080`; unifica storefront y Admin en un solo origen. |

El orden lo garantiza Compose con `service_completed_successfully`: `bootstrap-key` completa antes de `backend`, `seed-initial` y `superadmin`, serializando `createDefaultsWorkflow` de Medusa para evitar duplicados por carrera; `seed` espera `seed-initial` y `bootstrap-key`. En arranques normales sin `--profile seed`, los one-shots de inicialización no se ejecutan; si un one-shot falla, la aplicación no arranca para evitar una demo a medias.

El seed comercial crea el catálogo Jovy; Medusa también crea sus productos de ejemplo al inicializar la tienda; si se quiere un catálogo solo Jovy, archivarlos desde el Admin.

## Variables principales

Todas tienen valores de demostración en `compose.yaml`. Para cambiarlas, copiar
`.env.demo.example` a `.env` (Compose lo carga automáticamente).

| Variable | Default | Uso |
| --- | --- | --- |
| `DEMO_BIND_ADDRESS` | `127.0.0.1` | Interfaz publicada. Usar `0.0.0.0` solo en red de confianza. |
| `GATEWAY_PORT` | `8080` | Puerto único del storefront + Admin. |
| `STOREFRONT_PORT` | `3000` | Puerto directo del storefront (depuración). |
| `MEDUSA_PORT` | `9000` | Puerto directo de Medusa y su Admin (depuración). |
| `POSTGRES_PORT` | `5433` | Puerto de PostgreSQL (evita el PostgreSQL local del repo). |
| `PUBLIC_BASE_URL` | `http://localhost:8080` | URL única usada por Caddy, CORS, metadatos y medios. |
| `PUBLIC_STOREFRONT_URL` | `http://localhost:8080` | URL usada en enlaces de pedidos; puede apuntar al gateway o al puerto directo. |
| `PUBLIC_MEDUSA_URL` | `http://localhost:9000` | URL directa opcional para CORS. |
| `DEMO_DEPLOYMENT_ENV` | `development` | Permite sesión Admin por HTTP; no usar en producción. |
| `POSTGRES_*` | `jovy` / `jovy_demo_local_password` / `jovycandy_demo` | Base de datos. |
| `DATABASE_URL` | Se construye en `compose.yaml` | Incluye `?sslmode=disable` porque el PostgreSQL local no tiene TLS. |
| `JWT_SECRET`, `COOKIE_SECRET` | Valores de demo | Firma de sesiones de Medusa. |
| `JOVY_COMMERCE_SECRET` | Valor de demo | Firma de cookies del storefront. |
| `JOVY_REVALIDATION_SECRET` | Valor de demo | Revalidación CMS entre Medusa y Next. |

## Compartir con el equipo en la red local

La forma recomendada usa el overlay `compose.share.yaml`, que publica **solo**
el gateway y deja PostgreSQL, Medusa y Next en la red interna:

```powershell
# Detecta la IP LAN, levanta el stack y muestra la URL
powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1

# Primera vez o después de cambiar código: reconstruye imágenes
powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1

# Solo reiniciar sin reconstruir
powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1 -NoBuild

# Publicar también el puerto en la LAN (requiere consola elevada)
powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1 -ConfigureLan

# Apagar
powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1 -Down
```

La URL resultante es:

```text
http://<IP-DEL-HOST>:8080        → storefront
http://<IP-DEL-HOST>:8080/app    → Admin
```

Ejemplo: `http://10.110.110.19:8080`.

Si el equipo no alcanza la URL, el puerto vive dentro de WSL y Windows debe
reenviarlo. En una consola elevada:

```powershell
$wslIp = (wsl -d Debian -- hostname -I).Trim().Split(" ")[0]
netsh interface portproxy add v4tov4 listenaddress=<IP-DEL-HOST> listenport=8080 connectaddress=$wslIp connectport=8080
New-NetFirewallRule -DisplayName "JovyCandy Demo 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private,Domain
```

Alternativa manual con `.env`:

```dotenv
DEMO_BIND_ADDRESS=0.0.0.0
GATEWAY_PORT=8080
PUBLIC_BASE_URL=http://<IP-DEL-HOST>:8080
PUBLIC_STOREFRONT_URL=http://<IP-DEL-HOST>:8080
PUBLIC_MEDUSA_URL=http://<IP-DEL-HOST>:8080
DEMO_DEPLOYMENT_ENV=development
```

```powershell
# Base existente
docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml up -d --build
# Volumen nuevo: añadir --profile seed al primer arranque
docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml --profile seed up -d --build
```

`DEMO_DEPLOYMENT_ENV=development` desactiva la cookie `Secure` del Admin para
que el login funcione sobre HTTP. Es exclusivo para una red de confianza.

El stack no tiene TLS y usa secretos de demostración. **No exponerlo a
Internet.** Para una demo fuera de la LAN usar `deploy/staging/` con HTTPS.

El checkout con Stripe permanece desactivado en esta topología
(`JOVY_STRIPE_SANDBOX_ENABLED=false`): se puede navegar, filtrar, armar carrito
y usar el Admin, pero no cobrar. Para pagos de prueba usar `compose.local.yaml`
con las claves de Stripe test y un túnel HTTPS.

## Contenido de la demo compartida

El volumen `jovycandy-share_postgres-data` se restauró desde la base local
`jovycandy_demo` para conservar catálogo, contenido CMS, usuarios y pedidos.
Los medios se copiaron a `jovycandy-share_media-data`.

- `docker compose down` conserva el contenido.
- `docker compose down -v` **borra** base de datos, medios y publishable key.
- Tras un `down -v`, el seed del perfil `seed` vuelve a crear catálogo y comercio, pero el
  contenido editorial debe restaurarse desde un respaldo:

```powershell
# Respaldo del volumen actual (ejecutar desde WSL)
docker exec jovycandy-share-postgres-1 pg_dump -U jovy -d jovycandy_demo -Fc -f /tmp/demo.dump
docker cp jovycandy-share-postgres-1:/tmp/demo.dump ./demo.dump
```

Para una demo nueva, aplicar migraciones, `bootstrap-key`, `seed-initial` y `seed`
(perfil `seed`) y luego cargar el respaldo antes de arrancar backend y storefront.

## Por qué la configuración es distinta de staging

`compose.yaml` ejecuta el build de producción (`NODE_ENV=production`) para
servir el Admin compilado y no cargar Vite en runtime. El preflight de
staging/producción exige HTTPS, CORS no loopback y almacenamiento S3; ninguna
de esas condiciones aplica a una demo local por HTTP. Por eso el compose exige
`JOVY_DEMO_MODE=true`, que solo se acepta con `DEPLOYMENT_ENV=development`, y
ejecuta el preflight también en runtime. `MEDUSA_BUILD=true` ya no omite el
preflight: solo el comando de build (`pnpm build`) está exento.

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
docker compose --profile seed run --rm seed-initial
docker compose --profile seed run --rm seed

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

1. `docker compose --profile seed up -d --no-build --wait`: `postgres`, `backend` y
   `storefront` healthy; `migrate`, `bootstrap-key`, `seed-initial` y `seed` con exit 0.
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

### URL única (gateway)

Validado con `compose.yaml + compose.share.yaml`:

1. `gateway`, `backend`, `storefront` y `postgres`: healthy.
2. `GET /` en `:8080`: storefront 200 con imágenes y catálogo.
3. `GET /app/login` y `GET /health` en `:8080`: 200.
4. Login de Admin a través del gateway: 200; cookie `connect.sid` sin
   `Secure`, necesaria para HTTP en LAN.
5. `/es/catalogo` a través del gateway: 25 productos.
6. URL de host `http://<IP-LAN>:8080` validada con `netsh portproxy` y regla de
   firewall para el puerto 8080.
