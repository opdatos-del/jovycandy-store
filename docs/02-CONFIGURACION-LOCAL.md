# Configuración local

## Requisitos comprobados

| Herramienta | Versión observada | Requisito del proyecto |
| --- | --- | --- |
| Node.js | `24.16.0` | `>=22.23.4 <25` |
| pnpm | `12.31.0` | `>=12.31.0 <13` |
| Git | `2.53.0.windows.1` | Repositorio local |
| PostgreSQL | servidor 18 en `127.0.0.1:5432` | PostgreSQL local |

El binario `psql` está instalado en `C:\Program Files\PostgreSQL\18\bin\psql.exe`, pero no está en `PATH`. El puerto `5555` pertenece a otro proceso; no debe usarse para esta plataforma.

## Variables de entorno

- `apps/backend/.env.example`: plantilla Medusa. Copiar a `.env` y reemplazar todos los marcadores con secretos locales únicos.
- `apps/storefront/.env.example`: URL pública local del storefront, URL de Medusa y credencial publicable de la Store API.
- Los archivos `.env` están excluidos por `.gitignore`. No use ni copie archivos de entorno de los proyectos originales.

`apps/backend/.env` admite además variables opcionales del entorno local:

| Variable | Uso | Valor por defecto |
| --- | --- | --- |
| `PORT` | Puerto HTTP de Medusa. Las pruebas E2E lo fijan en `9001`. | `9000` |
| `FILE_BACKEND_URL` | URL pública con la que el File Module sirve los archivos subidos. | `http://localhost:${PORT}/static` |

No son secretos: solo describen el entorno local. Si el servidor escucha en otro puerto, defina
`FILE_BACKEND_URL` para que las URLs de imágenes y videos coincidan con el puerto real.

El Admin local se sirve por HTTP. `medusa-config.ts` calcula la cookie por entorno: en
producción es `Secure` salvo que `ADMIN_ALLOW_HTTP=true` se declare de forma explícita. Ese flag
existe solo para el build local servido por HTTP en `localhost:9000`; con `medusa start`
(`NODE_ENV=production`) y sin el flag, Medusa marca la cookie como `Secure` y
`express-session` no la envía fuera de HTTPS, lo que deja `/admin/*` en `401` después del login.
Detrás de HTTPS, elimina `ADMIN_ALLOW_HTTP` o ponlo en `false`.

Stripe está desactivado por defecto. Usa la configuración independiente de
[sandbox local](96-PAGOS-SANDBOX-REQUISITOS-Y-CONTRATO.md), no el PostgreSQL
habitual de desarrollo descrito abajo. La matriz de pruebas separa las
comprobaciones offline de las que requieren una cuenta Stripe.

El sandbox rechaza siempre las bases en `5432` y `55432`. La antigua variable
`JOVY_STRIPE_SANDBOX_ALLOW_SHARED_DATABASE` ya no existe como permiso: si
aparece con valor `true`, el arranque falla en lugar de aceptar la base
compartida. Para probar pagos se usa un PostgreSQL de laboratorio aislado con
puerto explícito (ver `91-POSTGRES-INTEGRACION-AISLADO.md` y
`93-CAMPANA-COMERCIAL-LABORATORIO.md`).

Si el build se arranca desde `apps/backend/.medusa/server`, el provider `file-local` busca
`static/` relativo a ese directorio. Enlaza el directorio real para que imágenes y vídeos sigan
sirviéndose:

```powershell
New-Item -ItemType Junction -Path apps/backend/.medusa/server/static -Target apps/backend/static
```

En PowerShell, para crear una plantilla nueva sin sobrescribir un `.env` existente:

```powershell
Copy-Item apps/backend/.env.example apps/backend/.env
Copy-Item apps/storefront/.env.example apps/storefront/.env.local
```

## PostgreSQL aislado

La base requerida es `jovycandy_prototipo_medusa`. Antes de crearla, confirme su ausencia mediante una sesión autorizada con privilegios locales:

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -h 127.0.0.1 -p 5432 -U postgres -d postgres -tAc "SELECT datname FROM pg_database WHERE datname = 'jovycandy_prototipo_medusa';"
```

Solo si no devuelve una fila, créela:

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "CREATE DATABASE jovycandy_prototipo_medusa;"
```

Después, configure `DATABASE_URL` con una contraseña local autorizada en `apps/backend/.env` y ejecute:

```powershell
pnpm --dir apps/backend exec medusa db:migrate
pnpm --dir apps/backend exec medusa user --email admin@local.test --password REPLACE_WITH_A_LOCAL_PASSWORD
```

No use nombres históricos (`jovycandy_medusa_proto`, `jovycandy_ecommerce_proto`), bases remotas, credenciales productivas ni una contraseña documentada en este repositorio.

## Comandos del workspace

```powershell
pnpm install
pnpm dev:storefront
pnpm dev:backend
pnpm dev
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

Para validaciones puntuales:

```powershell
pnpm --filter storefront lint
pnpm --filter storefront typecheck
pnpm --filter storefront build
pnpm --filter @dtc/backend typecheck
pnpm --filter @dtc/backend build
```

Los puertos esperados son `http://localhost:3000` para el storefront y, después de migrar la base, `http://localhost:9000/health` y `http://localhost:9000/app` para Medusa/Admin.

## Bootstrap DEV reproducible

Con `.env` locales completos y PostgreSQL loopback en `DEPLOYMENT_ENV=development`:

```powershell
# Solo verificación, sin escribir
powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1 -CheckOnly

# Migraciones, infraestructura comercial, preview histórico, Rings y chequeo
powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1

# Catálogo Jovy de laboratorio + identidad comercial (base aislada/autorizada)
powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1 -SeedCatalog

# Crear el catálogo histórico ausente, solo si se necesita
powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1 -ApplyLegacy

# Laboratorio vendible completo: catálogo Jovy + histórico
powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1 -SeedCatalog -ApplyLegacy
```

El wrapper reutiliza `db:migrate`, `seed:commerce`, `seed:catalog` (con `-SeedCatalog`), `import:legacy:preview` y `seed:card-hover`; no crea un inicializador paralelo ni repone stock. `-SeedCatalog` habilita `JOVY_IDENTITY_INIT_AUTHORIZED=1` **solo durante `seed:commerce`** para una base development aislada o efímera ya verificada; no usar ese flag para escribir en una base compartida sin autorización. `scripts/bootstrap-lab.mjs` ejecuta esa variante sobre PostgreSQL efímero y compara dos pasadas. `pnpm --dir apps/backend bootstrap:check` ejecuta la verificación read-only por separado. Revisar `docs/104-ESTADO-INTEGRAL-Y-ROADMAP-DEV.md` para guardas, evidencia y pendientes.

## Laboratorio comercial reproducible

`scripts/ux-lab.mjs` levanta PostgreSQL efímero, migra, siembra Store/región/canal/catálogo, inicia backend y storefront, y **verifica el catálogo automáticamente**:

```powershell
node scripts/ux-lab.mjs start    # crea, siembra, inicia y verifica
node scripts/ux-lab.mjs verify   # vuelve a comprobar catálogo y key inválida
node scripts/ux-lab.mjs resume   # reanuda y recupera la publishable key del canal Jovy
node scripts/ux-lab.mjs status
node scripts/ux-lab.mjs stop     # detiene y elimina el laboratorio
```

La URL, la publishable key y el secreto de firma se entregan al proceso del storefront por variables de entorno; `.env.local` no se modifica. El servidor usa `MEDUSA_BACKEND_URL` y `MEDUSA_PUBLISHABLE_API_KEY` (runtime) antes que los `NEXT_PUBLIC_*` de compatibilidad. La verificación exige 25 productos, ausencia de demos, producto vendible con variantes, render del catálogo/ficha y rechazo de una publishable key incorrecta. Estado y logs viven fuera del repositorio en `%LOCALAPPDATA%\JovyCandy\ux-lab`.

E2E focalizado contra ese laboratorio, sin `webServer`:

```powershell
pnpm --filter storefront test:e2e:lab -- --grep "compra invitado|el detalle conserva|catálogo, búsqueda"
```

El laboratorio mantiene Stripe desactivado salvo `UX_LAB_STRIPE=true`; aun así no sustituye una validación financiera conectada.

Para conectar webhooks de Stripe sandbox en el laboratorio, activa también el listener opcional:

```powershell
$env:UX_LAB_STRIPE="true"
$env:UX_LAB_STRIPE_LISTENER="true"
node scripts/ux-lab.mjs start
```

El listener reenvía únicamente eventos `payment_intent.*` a `/hooks/payment/stripe_stripe`. El `whsec` se obtiene con `stripe listen --print-secret` y se inyecta solo en el entorno del backend; no se escribe en `.env.local`, estado ni logs. `stop` termina el listener. La publishable de Stripe se toma de `STRIPE_PUBLISHABLE_KEY` del entorno o de `apps/storefront/.env.local` (solo lectura; nunca se sobrescribe). Sin listener, la compra manual sigue funcionando pero los flujos que dependen de webhooks no se consideran validados.

## Docker local completo

La plataforma corre con Docker Engine dentro de WSL2 Debian (sin Docker Desktop) reutilizando `compose.yaml` más el override `compose.local.yaml`. El helper lee las credenciales de prueba de los archivos locales ignorados y del listener, sin imprimirlas:

```powershell
# Arranque (backend, storefront, PostgreSQL, seeds y Admin opcional)
powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 up -d --build
powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 --profile admin up -d superadmin

# Estado, logs y parada
powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 ps
powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 logs backend
powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 down
```

El helper usa el Docker Engine de la distro WSL2 `Debian`, no un motor Windows. Mantén la distro activa: el servicio systemd `jovy-keepalive.service` lo hace. Puertos publicados desde el contenedor `postgres`: `5433` PostgreSQL, `9000` Medusa/Admin y `3000` storefront. El helper publica en `DEMO_BIND_ADDRESS` (`0.0.0.0` por defecto) para que respondan también la IP de WSL y la LAN; las guardas de Stripe y del checkout siguen validando las URLs internas `127.0.0.1`, no la interfaz de publicación. Los servicios de aplicación comparten el espacio de red de `postgres` para que esas guardas sigan viendo loopback. Los volúmenes reales son `jovycandy-local_postgres-data`, `jovycandy-local_media-data` y `jovycandy-local_demo-data`.

La URL canónica es `http://localhost:3000` y `http://localhost:9000/app`. La IP de WSL (`wsl -d Debian -- hostname -I`) cambia cuando la distro se reinicia, así que no la uses en marcadores. Si hace falta restringir el laboratorio a loopback, define `DEMO_BIND_ADDRESS=127.0.0.1` antes de invocar el helper.

Respaldo y restauración verificable en recursos aislados:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/docker-local-backup.ps1 -Action backup
powershell -ExecutionPolicy Bypass -File scripts/docker-local-backup.ps1 -Action restore -BackupDirectory <ruta>
```

## Desarrollo nativo (recomendado para iterar)

Reconstruir imágenes en cada cambio es lento. Para desarrollo diario deja solo
PostgreSQL en Docker y corre backend y storefront con hot reload:

```powershell
# 1. Detén backend y storefront del stack (los volúmenes se conservan)
powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 down

# 2. Solo PostgreSQL, en el puerto 5433
pnpm dev:db

# 3. Backend (9000) y storefront (3000) nativos
pnpm dev

# 4. Al terminar
pnpm dev:db:stop
```

Requisitos locales (archivos ignorados por Git):

- `apps/backend/.env`: `DATABASE_URL=postgres://jovy:<password>@127.0.0.1:5433/jovycandy_demo`.
- `apps/storefront/.env.local`: la publishable key activa del backend. Se lee de
  `docker exec jovycandy-local-backend-1 cat /app/data/publishable-key.txt`
  antes de apagar el stack.
- `JOVY_COMMERCE_SECRET` idéntico en backend y storefront; si no, los enlaces
  invitados fallan la firma.
- `localhost:3000` y `127.0.0.1:3000` comparten HMR gracias a
  `allowedDevOrigins` en `next.config.ts`.

Correo local sin enviar nada real:

```powershell
pnpm dev:mail       # Mailpit: SMTP 127.0.0.1:1025 y bandeja http://localhost:8025
pnpm dev:mail:stop
```

`apps/backend/.env` necesita `SMTP_HOST=127.0.0.1`, `SMTP_PORT=1025` y
`JOVY_MAIL_FROM`. Para Mailtrap o un proveedor real, usa el host, puerto y
credenciales del sandbox en `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` y `SMTP_PASS`.
Sin SMTP ni `RESEND_API_KEY` no se envía correo.

En modo nativo los medios se sirven desde `apps/backend/static`; si faltan
imágenes subidas, usa el stack Docker para validaciones visuales completas.

### Pedido invitado

Tras el checkout, la confirmación muestra «Ver estado actualizado» con un enlace
`/[locale]/pedido/[id]?token=...`. El token es opaco, firmado con
`JOVY_COMMERCE_SECRET` y caduca a los 90 días; no contiene correo, importes ni
dirección. La ruta muestra productos, totales, pago y fulfillment, sin PII. Un
token ausente, vencido, manipulado o de otro pedido responde el mismo 404. El
backend acepta el encabezado `x-order-access-token` solo para esa lectura y
limita los campos a un allowlist; las cuentas autenticadas siguen usando su
sesión y comprobación de titularidad.

## Nota sobre pnpm

pnpm 12 bloquea scripts de instalación no aprobados. El workspace usa el campo actual `allowBuilds`, no la opción retirada `onlyBuiltDependencies`. No cambie esta política a una aprobación global ni use `--force` para ocultar incompatibilidades.

La configuración `publicHoistPattern` que requiere Medusa vive en `pnpm-workspace.yaml`, porque pnpm 12 ya no lee esas opciones desde `.npmrc`.
