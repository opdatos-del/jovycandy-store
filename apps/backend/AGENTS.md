# Backend (Medusa v2) — guía de agentes

Complementa el `AGENTS.md` de la raíz; no lo repite.

- Medusa v2 `2.22.6`. El Admin vive en `src/admin`; respeta tokens y componentes de `@medusajs/ui`.
- Módulos propios en `src/modules/jovy-*` (`jovy-authz`, `jovy-brand`, `jovy-catalogue`,
  `jovy-contacts`, `jovy-content`, `jovy-customer-space`, `jovy-events`, `jovy-launches`,
  `jovy-marketing`, `jovy-product-editorial`): modelos, servicio, API y migraciones en
  `src/modules/<modulo>/migrations/`.
- Typecheck depende de tipos generados: sin `pnpm --filter @dtc/backend build` (o `medusa build`)
  que cree `.medusa/types`, `pnpm --filter @dtc/backend typecheck` falla (TS18046).
- Migraciones: append-only; nunca reescribir una migración aplicada
  (`pnpm --dir apps/backend exec medusa db:migrate`).
- Scripts de datos/arranque: `bootstrap:check`, `bootstrap:identity:check`,
  `seed:initial`, `seed:catalog`, `seed:commerce`, `seed:campaign`, `seed:card-hover`.
  Solo en entorno local y con aprobación.
- Pruebas: `pnpm --dir apps/backend test:unit`, `test:integration:modules`,
  `test:integration:http`; las variantes `:ephemeral` levantan Postgres efímero aislado
  (`integration-tests/run-ephemeral-postgres.cjs`).
- Secretos solo en `apps/backend/.env` (nunca versionado). No usar Docker.
