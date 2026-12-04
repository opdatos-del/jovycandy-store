# syntax=docker/dockerfile:1.7

# Imagen standalone de Next.js. El runtime solo contiene el servidor trazado
# por `output: "standalone"`, los estáticos y las dependencias necesarias.
FROM node:22.23.4-bookworm-slim AS base

ENV PNPM_HOME="/pnpm" \
    PATH="$PNPM_HOME:$PATH" \
    NEXT_TELEMETRY_DISABLED=1

RUN corepack enable && corepack prepare pnpm@11.17.0 --activate
WORKDIR /app

FROM base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/storefront/package.json apps/storefront/package.json

RUN --mount=type=cache,id=pnpm-store-storefront,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter storefront...

FROM deps AS builder

# Variables públicas: Next las inserta en el bundle en tiempo de build.
# `MEDUSA_BACKEND_URL` y la publishable key real se inyectan en runtime.
ARG SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_MEDUSA_BACKEND_URL=http://localhost:9000

COPY apps/storefront apps/storefront
WORKDIR /app/apps/storefront

RUN SITE_URL="$SITE_URL" \
    NEXT_PUBLIC_SITE_URL="$SITE_URL" \
    NEXT_PUBLIC_MEDUSA_BACKEND_URL="$NEXT_PUBLIC_MEDUSA_BACKEND_URL" \
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_API_KEY=pk_build_placeholder \
    NEXT_TELEMETRY_DISABLED=1 \
    pnpm build

FROM node:22.23.4-bookworm-slim AS runner

ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1

WORKDIR /app

COPY --from=builder --chown=node:node /app/apps/storefront/.next/standalone ./
COPY --from=builder --chown=node:node /app/apps/storefront/.next/static ./apps/storefront/.next/static
COPY --from=builder --chown=node:node /app/apps/storefront/public ./apps/storefront/public
COPY --chmod=755 apps/storefront/docker-entrypoint.sh /app/docker-entrypoint.sh

# El caché de ISR/revalidación debe ser escribible por el usuario sin privilegios.
RUN mkdir -p /app/apps/storefront/.next/cache \
    && chown -R node:node /app/apps/storefront/.next

WORKDIR /app/apps/storefront
USER node
EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["node", "server.js"]
