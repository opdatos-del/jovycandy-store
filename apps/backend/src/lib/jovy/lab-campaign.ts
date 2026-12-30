import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { Client } from "@medusajs/framework/pg"

/**
 * Guardas y validaciones del seed de campañas de laboratorio.
 *
 * El seed escribe Price Lists y promociones activas. No basta una huella de
 * `DATABASE_URL`: la identidad real se consulta al servidor PostgreSQL antes de
 * cualquier escritura. Solo se aceptan clusters efímeros verificables o una base
 * local declarada en un archivo de autorización fuera del repositorio.
 */

type LabCampaignErrorCode =
  | "forbidden_environment"
  | "missing_database_url"
  | "invalid_database_url"
  | "non_loopback_database"
  | "protected_port"
  | "ephemeral_identity_mismatch"
  | "ephemeral_root_missing"
  | "database_not_authorized"
  | "server_identity_mismatch"
  | "invalid_date"
  | "invalid_range"
  | "invalid_number"
  | "invalid_code"
  | "duplicate_code"
  | "missing_skus"
  | "no_variants"

class LabCampaignError extends Error {
  code: LabCampaignErrorCode

  constructor(code: LabCampaignErrorCode, message: string) {
    super(message)
    this.name = "LabCampaignError"
    this.code = code
  }
}

export type LabDatabaseIdentity = {
  host: string
  port: number
  database: string
  user: string
  password: string
  fingerprint: string
}

export type PostgresServerIdentity = {
  database: string
  user: string
  port: number
  serverAddress: string | null
  dataDirectory: string
  clusterName: string
  listenAddresses: string
  version: string
}

export type PostgresServerQuery = (
  sql: string,
) => Promise<{ rows: Array<Record<string, unknown>> }>

type ManualLabDatabaseEntry = {
  fingerprint: string
  host: string
  port: number
  database: string
  user: string
  data_directory: string
  cluster_name: string
}

export type ManualLabAllowlist = {
  version: 1
  databases: ManualLabDatabaseEntry[]
}

export const POSTGRES_IDENTITY_QUERY = [
  "SELECT",
  "current_database() AS database,",
  "current_user AS username,",
  "inet_server_port() AS server_port,",
  "inet_server_addr()::text AS server_address,",
  "current_setting('data_directory') AS data_directory,",
  "current_setting('cluster_name') AS cluster_name,",
  "current_setting('listen_addresses') AS listen_addresses,",
  "version() AS version",
].join(" ")

export type LabCampaignConfig = {
  campaignIdentifier: string
  campaignName: string
  startsAt: Date
  endsAt: Date
  salePercent: number
  couponPercent: number
  automaticPercent: number
  variantLimit: number
  fixedAmount: number
  requestedSkus: string[]
  codes: {
    percent: string
    fixed: string
    automatic: string
    shipping: string
  }
}

export type CampaignVariant = {
  id: string
  sku?: string | null
  productId: string
  priceSetId: string
  baseAmount: number
}

export type CampaignProductRow = {
  id: string
  variants?: Array<{
    id?: string | null
    sku?: string | null
    price_set?: {
      id?: string | null
      prices?: Array<{
        amount?: number | null
        currency_code?: string | null
      }> | null
    } | null
  }> | null
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1"])
const FORBIDDEN_PORTS = new Set([5432, 55432])
const RUNS_DIRECTORY = path.join("JovyCandy", "integration-runs")
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,63}$/

function fail(code: LabCampaignErrorCode, message: string): never {
  throw new LabCampaignError(code, message)
}

function normalizePath(value: string) {
  return path.resolve(value).replace(/\\/g, "/").toLowerCase()
}

function asInt(value: string | undefined, fallback: number) {
  if (value === undefined || value.trim() === "") return fallback
  if (!/^\d+$/.test(value.trim())) {
    fail("invalid_number", "El valor debe ser un entero positivo.")
  }
  return Number(value)
}

export function parseLabDatabaseIdentity(databaseUrl: string | undefined): LabDatabaseIdentity {
  if (!databaseUrl) {
    fail("missing_database_url", "DATABASE_URL es obligatorio para autorizar la campaña.")
  }

  let url: URL
  try {
    url = new URL(databaseUrl)
  } catch {
    fail("invalid_database_url", "DATABASE_URL no es una URL válida.")
  }

  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase()
  const port = Number(url.port || "5432")
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""))
  const user = decodeURIComponent(url.username)
  const password = decodeURIComponent(url.password)

  if (!host || !database || !user || !Number.isInteger(port)) {
    fail("invalid_database_url", "DATABASE_URL no contiene host, base o usuario válidos.")
  }
  if (!LOOPBACK_HOSTS.has(host)) {
    fail(
      "non_loopback_database",
      "La campaña de laboratorio solo se permite contra PostgreSQL local.",
    )
  }

  const fingerprint = createHash("sha256")
    .update(`jovy-lab-campaign:v1|${host}|${port}|${database.toLowerCase()}|${user.toLowerCase()}`)
    .digest("hex")

  return { host, port, database, user, password, fingerprint }
}

function isLoopbackAddress(value: string | null | undefined) {
  if (!value) return false
  const address = value.replace(/^\[|\]$/g, "").toLowerCase()
  return address === "127.0.0.1" || address === "::1" || address.startsWith("127.")
}

function manualLabAllowlistPath(environment: NodeJS.ProcessEnv = process.env) {
  const configured = environment.JOVY_LAB_DATABASE_ALLOWLIST_FILE?.trim()
  if (configured) return path.resolve(configured)
  const localAppData = environment.LOCALAPPDATA?.trim()
  if (!localAppData) {
    fail("database_not_authorized", "LOCALAPPDATA es obligatorio para la allowlist manual.")
  }
  return path.join(localAppData, "JovyCandy", "lab-databases.json")
}

/**
 * La allowlist manual vive fuera del repositorio. Cada entrada describe una
 * base concreta y se contrasta después contra el servidor real.
 */
function loadManualLabAllowlist(
  environment: NodeJS.ProcessEnv = process.env,
): ManualLabAllowlist {
  const file = manualLabAllowlistPath(environment)
  const repository = normalizePath(environment.JOVY_REPOSITORY_ROOT ?? process.cwd())
  if (normalizePath(file).startsWith(`${repository}/`)) {
    fail(
      "database_not_authorized",
      "La allowlist de laboratorio no puede vivir dentro del repositorio.",
    )
  }
  if (!fs.existsSync(file)) {
    fail(
      "database_not_authorized",
      `No existe la allowlist manual de laboratorio: ${file}`,
    )
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"))
  } catch {
    fail("database_not_authorized", "La allowlist manual no es JSON válido.")
  }
  const value = parsed as Partial<ManualLabAllowlist> | null
  if (value?.version !== 1 || !Array.isArray(value.databases)) {
    fail("database_not_authorized", "La allowlist manual no tiene el formato esperado.")
  }
  return {
    version: 1,
    databases: value.databases.map((entry) => {
      if (
        !entry ||
        typeof entry.fingerprint !== "string" ||
        typeof entry.host !== "string" ||
        typeof entry.port !== "number" ||
        typeof entry.database !== "string" ||
        typeof entry.user !== "string" ||
        typeof entry.data_directory !== "string" ||
        typeof entry.cluster_name !== "string"
      ) {
        fail("database_not_authorized", "Una entrada de la allowlist es inválida.")
      }
      return { ...entry }
    }),
  }
}

function createPostgresQuery(identity: LabDatabaseIdentity): PostgresServerQuery {
  return async (sql: string) => {
    const client = new Client({
      host: identity.host,
      port: identity.port,
      user: identity.user,
      password: identity.password,
      database: identity.database,
      connectionTimeoutMillis: 5_000,
    })
    try {
      await client.connect()
      return await client.query(sql)
    } finally {
      await client.end().catch(() => undefined)
    }
  }
}

async function fetchPostgresServerIdentity(
  query: PostgresServerQuery,
): Promise<PostgresServerIdentity> {
  const { rows } = await query(POSTGRES_IDENTITY_QUERY)
  const row = rows[0]
  if (!row) fail("server_identity_mismatch", "PostgreSQL no devolvió su identidad.")
  const server: PostgresServerIdentity = {
    database: String(row.database ?? ""),
    user: String(row.username ?? ""),
    port: Number(row.server_port),
    serverAddress: row.server_address ? String(row.server_address) : null,
    dataDirectory: String(row.data_directory ?? ""),
    clusterName: String(row.cluster_name ?? ""),
    listenAddresses: String(row.listen_addresses ?? ""),
    version: String(row.version ?? ""),
  }
  if (!server.database || !server.user || !Number.isInteger(server.port)) {
    fail("server_identity_mismatch", "PostgreSQL devolvió una identidad incompleta.")
  }
  if (!isLoopbackAddress(server.serverAddress)) {
    fail("server_identity_mismatch", "La conexión PostgreSQL no llegó por loopback.")
  }
  return server
}

function assertServerMatchesIdentity(
  expected: LabDatabaseIdentity,
  server: PostgresServerIdentity,
) {
  if (
    server.database.toLowerCase() !== expected.database.toLowerCase() ||
    server.user.toLowerCase() !== expected.user.toLowerCase() ||
    server.port !== expected.port
  ) {
    fail(
      "server_identity_mismatch",
      "La identidad del servidor PostgreSQL no coincide con DATABASE_URL.",
    )
  }
}

function assertEphemeralServerMarker(
  environment: NodeJS.ProcessEnv,
  server: PostgresServerIdentity,
): void {
  const runId = String(environment.JOVY_EPHEMERAL_POSTGRES_RUN_ID ?? "").toLowerCase()
  const localAppData = String(environment.LOCALAPPDATA ?? "")
  const marker = readEphemeralMarker(runId, localAppData)
  if (
    !marker ||
    Number(marker.port) !== server.port ||
    String(marker.user ?? "").toLowerCase() !== server.user.toLowerCase() ||
    normalizePath(String(marker.dataDirectory ?? "")) !== normalizePath(server.dataDirectory) ||
    String(marker.cluster ?? "") !== server.clusterName
  ) {
    fail(
      "server_identity_mismatch",
      "El servidor PostgreSQL no corresponde al marcador efímero.",
    )
  }
  const listen = server.listenAddresses
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
  if (!listen.length || listen.some((value) => !isLoopbackAddress(value))) {
    fail(
      "server_identity_mismatch",
      "El cluster efímero no escucha exclusivamente en loopback.",
    )
  }
}

function serverDiffersFromAllowlistEntry(
  entry: ManualLabDatabaseEntry,
  identity: LabDatabaseIdentity,
  server: PostgresServerIdentity,
): boolean {
  return (
    entry.host.toLowerCase() !== identity.host.toLowerCase() ||
    Number(entry.port) !== identity.port ||
    entry.database.toLowerCase() !== identity.database.toLowerCase() ||
    entry.user.toLowerCase() !== identity.user.toLowerCase() ||
    normalizePath(entry.data_directory) !== normalizePath(server.dataDirectory) ||
    entry.cluster_name !== server.clusterName
  )
}

function assertManualServerAuthorization(
  environment: NodeJS.ProcessEnv,
  identity: LabDatabaseIdentity,
  server: PostgresServerIdentity,
  allowlistOption?: ManualLabAllowlist,
): void {
  const confirmation = String(environment.JOVY_LAB_DATABASE_CONFIRM ?? "").toLowerCase()
  if (confirmation !== "authorized") {
    fail(
      "database_not_authorized",
      "La autorización manual requiere JOVY_LAB_DATABASE_CONFIRM=authorized.",
    )
  }
  const allowlist = allowlistOption ?? loadManualLabAllowlist(environment)
  const entry = allowlist.databases.find(
    (candidate) => candidate.fingerprint.toLowerCase() === identity.fingerprint,
  )
  if (!entry) {
    fail(
      "database_not_authorized",
      `La huella ${identity.fingerprint} no está en la allowlist manual.`,
    )
  }
  if (serverDiffersFromAllowlistEntry(entry, identity, server)) {
    fail(
      "server_identity_mismatch",
      "El servidor no coincide con la entrada autorizada de laboratorio.",
    )
  }
}

/**
 * Verifica el servidor real. Es obligatoria antes de escribir y se ejecuta
 * después de las guardas síncronas de entorno y puerto.
 */
export async function assertLabCampaignServerIdentity(
  environment: NodeJS.ProcessEnv = process.env,
  identity: LabDatabaseIdentity = parseLabDatabaseIdentity(environment.DATABASE_URL),
  options: {
    query?: PostgresServerQuery
    allowlist?: ManualLabAllowlist
  } = {},
): Promise<PostgresServerIdentity> {
  const query = options.query ?? createPostgresQuery(identity)
  const server = await fetchPostgresServerIdentity(query)
  assertServerMatchesIdentity(identity, server)

  if (environment.JOVY_EPHEMERAL_POSTGRES === "1") {
    assertEphemeralServerMarker(environment, server)
    return server
  }

  assertManualServerAuthorization(environment, identity, server, options.allowlist)
  return server
}

function readEphemeralMarker(runId: string, localAppData: string) {
  const root = path.join(localAppData, RUNS_DIRECTORY, runId.toLowerCase())
  const markerPath = path.join(root, "run.json")
  if (!fs.existsSync(markerPath)) return null
  try {
    return JSON.parse(fs.readFileSync(markerPath, "utf8")) as Record<string, unknown>
  } catch {
    return null
  }
}

/**
 * Acepta únicamente un cluster efímero verificable o una base local autorizada
 * por huella. Producción y staging se rechazan antes de mirar cualquier otra
 * variable.
 */
function assertAllowedLabEnvironment(environment: NodeJS.ProcessEnv): void {
  const deployment = String(environment.DEPLOYMENT_ENV ?? "").toLowerCase()
  if (
    String(environment.NODE_ENV ?? "").toLowerCase() === "production" ||
    deployment === "production" ||
    deployment === "staging"
  ) {
    fail(
      "forbidden_environment",
      "seed:campaign no puede ejecutarse en producción ni staging.",
    )
  }
}

function assertEphemeralMarkerMatches(
  runId: string,
  identity: LabDatabaseIdentity,
  localAppData: string,
): void {
  const marker = readEphemeralMarker(runId, localAppData)
  if (
    !marker ||
    String(marker.runId ?? "").toLowerCase() !== runId ||
    Number(marker.port) !== identity.port ||
    !marker.postgresPid
  ) {
    fail(
      "ephemeral_identity_mismatch",
      "El marcador del cluster efímero no corresponde a la ejecución actual.",
    )
  }
}

function assertEphemeralDatabaseEnvironment(
  environment: NodeJS.ProcessEnv,
  identity: LabDatabaseIdentity,
): void {
  const runId = String(environment.JOVY_EPHEMERAL_POSTGRES_RUN_ID ?? "").toLowerCase()
  const root = String(environment.JOVY_EPHEMERAL_POSTGRES_ROOT ?? "")
  const dataDirectory = String(environment.JOVY_EPHEMERAL_POSTGRES_DATA_DIRECTORY ?? "")
  const localAppData = String(environment.LOCALAPPDATA ?? "")
  const ephemeralPort = Number(environment.JOVY_EPHEMERAL_POSTGRES_PORT)

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(runId) ||
    !root ||
    !dataDirectory ||
    !localAppData ||
    ephemeralPort !== identity.port
  ) {
    fail(
      "ephemeral_identity_mismatch",
      "La identidad del PostgreSQL efímero no corresponde a DATABASE_URL.",
    )
  }

  const expectedRoot = path.join(localAppData, RUNS_DIRECTORY, runId)
  if (normalizePath(root) !== normalizePath(expectedRoot)) {
    fail("ephemeral_identity_mismatch", "El directorio del cluster efímero no es el esperado.")
  }
  if (normalizePath(dataDirectory) !== normalizePath(path.join(root, "data"))) {
    fail("ephemeral_identity_mismatch", "El directorio de datos efímero no es el esperado.")
  }
  if (!fs.existsSync(root)) {
    fail("ephemeral_root_missing", "El directorio del cluster efímero no existe.")
  }
  assertEphemeralMarkerMatches(runId, identity, localAppData)
}

function assertManualDatabaseAuthorization(
  environment: NodeJS.ProcessEnv,
  identity: LabDatabaseIdentity,
): void {
  const confirmation = String(environment.JOVY_LAB_DATABASE_CONFIRM ?? "").toLowerCase()
  if (confirmation !== "authorized") {
    fail(
      "database_not_authorized",
      `Base no autorizada. Huella actual: ${identity.fingerprint}. La autorización manual requiere JOVY_LAB_DATABASE_CONFIRM=authorized y una entrada en la allowlist local fuera del repositorio.`,
    )
  }
  const allowlist = loadManualLabAllowlist(environment)
  if (
    !allowlist.databases.some(
      (entry) => entry.fingerprint.toLowerCase() === identity.fingerprint,
    )
  ) {
    fail(
      "database_not_authorized",
      `La huella ${identity.fingerprint} no está en la allowlist manual.`,
    )
  }
}

export function assertLabCampaignDatabase(
  environment: NodeJS.ProcessEnv = process.env,
  identity: LabDatabaseIdentity = parseLabDatabaseIdentity(environment.DATABASE_URL),
): void {
  assertAllowedLabEnvironment(environment)

  if (FORBIDDEN_PORTS.has(identity.port)) {
    fail(
      "protected_port",
      `seed:campaign prohíbe los puertos PostgreSQL ${[...FORBIDDEN_PORTS].join(" y ")}. Use un cluster efímero o un laboratorio aislado en otro puerto.`,
    )
  }

  if (environment.JOVY_EPHEMERAL_POSTGRES === "1") {
    assertEphemeralDatabaseEnvironment(environment, identity)
    return
  }

  assertManualDatabaseAuthorization(environment, identity)
}

function parseDate(value: string | undefined, name: string, fallback?: Date): Date {
  if (!value) {
    if (!fallback) fail("invalid_date", `${name} es obligatorio.`)
    return fallback
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    fail("invalid_date", `${name} no es una fecha válida.`)
  }
  return date
}

function readCode(value: string | undefined, fallback: string, name: string): string {
  const code = (value ?? fallback).trim().toUpperCase()
  if (!CODE_PATTERN.test(code)) {
    fail(
      "invalid_code",
      `${name} debe usar mayúsculas, números, guiones o guiones bajos (3-64 caracteres).`,
    )
  }
  return code
}

function resolveRangeValue(
  environment: NodeJS.ProcessEnv,
  variable: string,
  fallback: number,
  min: number,
  max: number,
  message: string,
): number {
  const value = asInt(environment[variable], fallback)
  if (value < min || value > max) {
    fail("invalid_range", message)
  }
  return value
}

function resolveCampaignDates(
  environment: NodeJS.ProcessEnv,
  now: Date,
): { startsAt: Date; endsAt: Date } {
  const startsAt = parseDate(
    environment.JOVY_CAMPAIGN_START,
    "JOVY_CAMPAIGN_START",
    now,
  )
  const endsAt = parseDate(
    environment.JOVY_CAMPAIGN_END,
    "JOVY_CAMPAIGN_END",
    new Date(startsAt.getTime() + 14 * 24 * 60 * 60 * 1_000),
  )

  if (endsAt.getTime() <= startsAt.getTime()) {
    fail("invalid_date", "JOVY_CAMPAIGN_END debe ser posterior a JOVY_CAMPAIGN_START.")
  }
  if (endsAt.getTime() <= now.getTime()) {
    fail("invalid_date", "La campaña de laboratorio debe terminar en el futuro.")
  }
  if (endsAt.getTime() - startsAt.getTime() > 366 * 24 * 60 * 60 * 1_000) {
    fail("invalid_range", "La vigencia no puede superar 366 días.")
  }
  return { startsAt, endsAt }
}

function resolveRequestedSkus(environment: NodeJS.ProcessEnv): string[] {
  const raw = String(environment.JOVY_CAMPAIGN_SKUS ?? "")
  const requestedSkus = [...new Set(
    raw
      .split(",")
      .map((sku) => sku.trim().toUpperCase())
      .filter(Boolean),
  )]
  if (raw.trim() && !requestedSkus.length) {
    fail("missing_skus", "JOVY_CAMPAIGN_SKUS no contiene SKU válidos.")
  }
  return requestedSkus
}

function resolveCampaignCodes(environment: NodeJS.ProcessEnv) {
  const codes = {
    percent: readCode(environment.JOVY_CAMPAIGN_CODE_PERCENT, "BUENFIN10", "Código porcentual"),
    fixed: readCode(environment.JOVY_CAMPAIGN_CODE_FIXED, "BUENFIN50", "Código fijo"),
    automatic: readCode(environment.JOVY_CAMPAIGN_CODE_AUTO, "AUTO15", "Código automático"),
    shipping: readCode(environment.JOVY_CAMPAIGN_CODE_SHIPPING, "ENVIOGRATIS", "Código de envío"),
  }
  if (new Set(Object.values(codes)).size !== Object.values(codes).length) {
    fail("duplicate_code", "Los códigos de promoción deben ser distintos.")
  }
  return codes
}

export function resolveLabCampaignConfig(
  environment: NodeJS.ProcessEnv = process.env,
  now = new Date(),
): LabCampaignConfig {
  const { startsAt, endsAt } = resolveCampaignDates(environment, now)

  return {
    campaignIdentifier: (environment.JOVY_CAMPAIGN_IDENTIFIER ?? "buen-fin-laboratorio").trim(),
    campaignName: (environment.JOVY_CAMPAIGN_NAME ?? "Buen Fin Laboratorio").trim(),
    startsAt,
    endsAt,
    salePercent: resolveRangeValue(
      environment,
      "JOVY_CAMPAIGN_SALE_PERCENT",
      20,
      1,
      90,
      "JOVY_CAMPAIGN_SALE_PERCENT debe estar entre 1 y 90.",
    ),
    couponPercent: resolveRangeValue(
      environment,
      "JOVY_CAMPAIGN_COUPON_PERCENT",
      10,
      1,
      90,
      "JOVY_CAMPAIGN_COUPON_PERCENT debe estar entre 1 y 90.",
    ),
    automaticPercent: resolveRangeValue(
      environment,
      "JOVY_CAMPAIGN_AUTOMATIC_PERCENT",
      15,
      1,
      90,
      "JOVY_CAMPAIGN_AUTOMATIC_PERCENT debe estar entre 1 y 90.",
    ),
    variantLimit: resolveRangeValue(
      environment,
      "JOVY_CAMPAIGN_VARIANT_LIMIT",
      5,
      1,
      50,
      "JOVY_CAMPAIGN_VARIANT_LIMIT debe estar entre 1 y 50.",
    ),
    fixedAmount: resolveRangeValue(
      environment,
      "JOVY_CAMPAIGN_FIXED_AMOUNT",
      50,
      1,
      1_000_000,
      "JOVY_CAMPAIGN_FIXED_AMOUNT debe estar entre 1 y 1,000,000.",
    ),
    requestedSkus: resolveRequestedSkus(environment),
    codes: resolveCampaignCodes(environment),
  }
}

/**
 * Selección determinista: SKU ascendente y, como desempate, id de variante.
 * Si se piden SKU concretos, todos deben existir.
 */
type CampaignVariantRow = NonNullable<CampaignProductRow["variants"]>[number]

function buildCampaignVariant(
  productId: string,
  variant: CampaignVariantRow,
  currencyCode: string,
): CampaignVariant | null {
  if (!variant.id || !variant.price_set?.id) return null
  const price = (variant.price_set.prices ?? []).find(
    (item) => String(item.currency_code).toLowerCase() === currencyCode,
  )
  if (typeof price?.amount !== "number" || price.amount <= 0) return null
  return {
    id: variant.id,
    sku: variant.sku ?? null,
    productId,
    priceSetId: variant.price_set.id,
    baseAmount: price.amount,
  }
}

export function selectCampaignVariants(
  products: CampaignProductRow[],
  requestedSkus: string[],
  limit: number,
  currencyCode = "mxn",
): CampaignVariant[] {
  const candidates: CampaignVariant[] = []

  for (const product of products) {
    for (const variant of product.variants ?? []) {
      const candidate = buildCampaignVariant(product.id, variant, currencyCode)
      if (candidate) candidates.push(candidate)
    }
  }

  candidates.sort((left, right) => {
    const bySku = String(left.sku ?? "").localeCompare(String(right.sku ?? ""))
    return bySku !== 0 ? bySku : left.id.localeCompare(right.id)
  })

  if (requestedSkus.length) {
    const bySku = new Map(
      candidates
        .filter((variant) => variant.sku)
        .map((variant) => [String(variant.sku).toUpperCase(), variant]),
    )
    const missing = requestedSkus.filter((sku) => !bySku.has(sku))
    if (missing.length) {
      fail(
        "missing_skus",
        `No existen variantes publicadas con precio para los SKU: ${missing.join(", ")}.`,
      )
    }
    const selected = requestedSkus.map((sku) => bySku.get(sku) as CampaignVariant)
    if (selected.length > limit) {
      fail(
        "invalid_range",
        `Se solicitaron ${selected.length} SKU y el límite es ${limit}.`,
      )
    }
    return selected
  }

  if (!candidates.length) {
    fail(
      "no_variants",
      "No hay variantes publicadas con precio MXN para preparar la campaña.",
    )
  }

  return candidates.slice(0, limit)
}

export function campaignTargetRules(variantProductIds: string[]) {
  const values = [...new Set(variantProductIds)].sort()
  return [
    {
      attribute: "items.product.id",
      operator: "in",
      values,
    },
  ]
}
