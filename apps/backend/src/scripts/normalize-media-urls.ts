import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  createMediaUrlPolicy,
  resolvePublicMediaUrl,
  type MediaUrlPolicy,
} from "../lib/jovy/media-url"

/**
 * Normalización opcional y explícita de URLs de medios persistidas (AUD-10-R).
 *
 * Por defecto es un dry-run de solo lectura: inventaría las filas cuya URL
 * apunta al gateway interno/antiguo y muestra cuántas cambiarían. La API ya
 * normaliza estas URLs al serializar respuestas; este script existe para una
 * limpieza definitiva de la base cuando se autorice.
 *
 * Uso:
 *   pnpm --dir apps/backend exec medusa exec ./src/scripts/normalize-media-urls.ts
 *   CONFIRM_NORMALIZE_MEDIA_URLS=normalize-media-urls \
 *     pnpm --dir apps/backend exec medusa exec ./src/scripts/normalize-media-urls.ts
 *
 * Las tablas de snapshot (`order_line_item`, `cart_line_item`) solo se
 * modifican si además se define `NORMALIZE_MEDIA_SNAPSHOTS=1`. Requiere respaldo
 * verificado previo (`/tmp/jovy-backups` o la copia persistente).
 */
const CONFIRMATION = "normalize-media-urls"

type Row = Record<string, unknown>

type SelectBuilder = PromiseLike<Row[]> & {
  whereNotNull: (column: string) => SelectBuilder
}

type UpdateBuilder = {
  where: (filters: Record<string, unknown>) => UpdateBuilder
  andWhere: (column: string, value: unknown) => UpdateBuilder
  update: (values: Record<string, unknown>) => Promise<number>
}

type TableBuilder = {
  select: (...columns: string[]) => SelectBuilder
  where: (filters: Record<string, unknown>) => UpdateBuilder
}

type KnexConnection = {
  (table: string): TableBuilder
}

type Target = {
  table: string
  column: string
  key: string
  snapshot: boolean
}

const TARGETS: Target[] = [
  { table: "product", column: "thumbnail", key: "id", snapshot: false },
  { table: "image", column: "url", key: "id", snapshot: false },
  { table: "order_line_item", column: "thumbnail", key: "id", snapshot: true },
  { table: "cart_line_item", column: "thumbnail", key: "id", snapshot: true },
]

function hostOf(value: string): string {
  try {
    return new URL(value).host
  } catch {
    return "(relativa)"
  }
}

type MediaChange = { id: string; from: string; to: string }

function collectRowChanges(
  rows: Row[],
  target: Target,
  policy: MediaUrlPolicy,
): { changes: MediaChange[]; hosts: Map<string, number> } {
  const changes: MediaChange[] = []
  const hosts = new Map<string, number>()

  for (const row of rows) {
    const raw = row[target.column]
    if (typeof raw !== "string" || !raw) continue
    if (!raw.includes("/static/") && !raw.includes("/uploads/")) continue
    const next = resolvePublicMediaUrl(raw, policy)
    if (!next || next === raw.trim()) continue
    const id = String(row[target.key] ?? "")
    changes.push({ id, from: raw, to: next })
    const host = hostOf(raw)
    hosts.set(host, (hosts.get(host) ?? 0) + 1)
  }
  return { changes, hosts }
}

async function applyMediaChanges(
  db: KnexConnection,
  target: Target,
  changes: MediaChange[],
  logger: { info: (message: string) => void },
): Promise<void> {
  let updated = 0
  for (const change of changes) {
    const affected = await db(target.table)
      .where({ [target.key]: change.id })
      .andWhere(target.column, change.from)
      .update({ [target.column]: change.to })
    updated += Number(affected ?? 0)
  }
  logger.info(
    `[media-normalize] ${target.table}.${target.column}: filas actualizadas=${updated}/${changes.length}`,
  )
}

export default async function normalizeMediaUrls({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const db = container.resolve(ContainerRegistrationKeys.PG_CONNECTION) as KnexConnection
  const policy = createMediaUrlPolicy(process.env)
  const apply = process.env.CONFIRM_NORMALIZE_MEDIA_URLS === CONFIRMATION
  const includeSnapshots = process.env.NORMALIZE_MEDIA_SNAPSHOTS === "1"

  logger.info(
    `[media-normalize] modo=${apply ? "apply" : "dry-run"} basePath="${policy.basePath}" snapshots=${includeSnapshots ? "sí" : "no"}`,
  )

  let totalChanged = 0
  for (const target of TARGETS) {
    if (target.snapshot && !includeSnapshots && apply) {
      logger.info(`[media-normalize] ${target.table}.${target.column}: omitido (snapshots no autorizados)`)
      continue
    }

    const rows = (await db(target.table)
      .select(target.key, target.column)
      .whereNotNull(target.column)) as Row[]

    const { changes, hosts } = collectRowChanges(rows, target, policy)
    totalChanged += changes.length
    const hostSummary = [...hosts.entries()]
      .map(([host, count]) => `${host}=${count}`)
      .join(", ")
    logger.info(
      `[media-normalize] ${target.table}.${target.column}: revisadas=${rows.length} cambios=${changes.length}${hostSummary ? ` hosts={${hostSummary}}` : ""}`,
    )

    if (!changes.length) continue

    const samples = changes.slice(0, 5).map((change) => change.id).join(", ")
    logger.info(
      `[media-normalize] ${target.table}.${target.column}: ids de ejemplo (${Math.min(5, changes.length)}/${changes.length}): ${samples}`,
    )

    if (!apply) continue
    await applyMediaChanges(db, target, changes, logger)
  }

  logger.info(
    `[media-normalize] total: cambios=${totalChanged} aplicado=${apply ? "sí" : "no"}`,
  )
  if (!apply) {
    logger.info(
      `[media-normalize] dry-run sin cambios en base. Para aplicar: CONFIRM_NORMALIZE_MEDIA_URLS=${CONFIRMATION} (añadir NORMALIZE_MEDIA_SNAPSHOTS=1 solo si se autoriza tocar instantáneas históricas).`,
    )
  }
}
