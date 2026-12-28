# syntax=docker/dockerfile:1.7

# Imagen de ejecución de Medusa. Multi-stage + filtro de workspace para no
# instalar las dependencias del storefront ni duplicar la tienda de pnpm.
FROM node:22.23.4-bookworm-slim AS base

ENV PNPM_HOME="/pnpm" \
    PATH="$PNPM_HOME:$PATH" \
    NEXT_TELEMETRY_DISABLED=1

RUN corepack enable && corepack prepare pnpm@12.31.0 --activate
WORKDIR /app

FROM base AS deps

# `pnpm-workspace.yaml` es obligatorio: Medusa necesita los public-hoist-pattern del
# monorepo. También se copian los manifests de ambos workspaces porque el
# lockfile es único para todo el repositorio.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/storefront/package.json apps/storefront/package.json

RUN --mount=type=cache,id=pnpm-store-backend,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter @dtc/backend...

FROM deps AS builder

COPY apps/backend apps/backend
WORKDIR /app/apps/backend

# Valores exclusivos de compilación. DEPLOYMENT_ENV no se define para no exigir
# infraestructura desplegada durante `medusa build`.
RUN NODE_ENV=production \
    DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/medusa_build \
    JWT_SECRET=ci-build-only-jwt-secret \
    COOKIE_SECRET=ci-build-only-cookie-secret \
    STORE_CORS=http://localhost:3000 \
    ADMIN_CORS=http://localhost:9000 \
    AUTH_CORS=http://localhost:3000,http://localhost:9000 \
    pnpm build

WORKDIR /app

# `pnpm deploy` produce un árbol con solo dependencias de producción. El
# servidor compilado de Medusa se superpone y se eliminan fuentes TypeScript
# para reducir el tamaño final.
RUN pnpm --filter @dtc/backend deploy --prod --legacy /deploy
RUN cp -a apps/backend/.medusa/server/. /deploy/ \
    && find /deploy -type f \( -name '*.ts' -o -name '*.tsx' \) -not -path '/deploy/node_modules/*' -delete \
    && rm -rf /deploy/.medusa /deploy/node_modules/@jovy \
    && ln -s ../src /deploy/node_modules/@jovy \
    && mkdir -p /deploy/static /deploy/data

FROM node:22.23.4-bookworm-slim AS runner

ENV NODE_ENV=production \
    PORT=9000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1 \
    COREPACK_HOME=/opt/corepack

# pnpm se conserva para los comandos de staging que ejecutan `pnpm exec`.
# El arranque normal usa el CLI con Node directamente.
RUN corepack enable \
    && corepack prepare pnpm@12.31.0 --activate \
    && chown -R node:node /opt/corepack

WORKDIR /app

COPY --from=builder /deploy ./

# Solo se cambia el dueño de las rutas que el proceso escribe. El resto de
# `node_modules` queda en solo lectura, suficiente para el runtime y mucho más
# rápido que un `chown -R` sobre miles de archivos.
RUN chown node:node /app /app/static /app/data

USER node
EXPOSE 9000

# El arranque normal invoca el CLI con Node directamente. Corepack queda
# disponible para los comandos de staging que usan `pnpm exec`.
CMD ["node", "node_modules/@medusajs/cli/cli.js", "start"]
