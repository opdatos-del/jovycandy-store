#!/usr/bin/env node
/**
 * Laboratorio aislado para trabajo UX/UI y pruebas manuales del storefront.
 *
 * Crea un PostgreSQL efímero nuevo con el launcher ya validado
 * (`apps/backend/integration-tests/run-ephemeral-postgres.cjs`), migra una base
 * nueva, siembra el catálogo de campaña, y levanta backend y storefront en
 * puertos fijos y libres.
 *
 * Nunca usa 5432 ni 55432, nunca edita `apps/*\/.env` (las variables se pasan
 * por entorno del proceso) y nunca habilita Stripe contra la base compartida:
 * `JOVY_STRIPE_SANDBOX_ENABLED` queda en `false` salvo que se pida explícito.
 *
 *   node scripts/ux-lab.mjs start       # crea y levanta el laboratorio
 *   node scripts/ux-lab.mjs status      # estado y URLs del laboratorio activo
 *   node scripts/ux-lab.mjs stop        # detiene y elimina el laboratorio
 *
 * El estado vive fuera del repositorio, en
 * `%LOCALAPPDATA%\JovyCandy\ux-lab\state.json` (contiene credenciales locales).
 */
import { spawn, spawnSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const BACKEND_DIRECTORY = path.join(REPOSITORY_ROOT, "apps", "backend")
const STOREFRONT_DIRECTORY = path.join(REPOSITORY_ROOT, "apps", "storefront")
const STATE_DIRECTORY = path.join(
  process.env.LOCALAPPDATA ?? os.tmpdir(),
  "JovyCandy",
  "ux-lab",
)
const STATE_PATH = path.join(STATE_DIRECTORY, "state.json")
const DEMO_HANDLES = ["t-shirt", "sweatshirt", "sweatpants", "shorts"]
const INVALID_PUBLISHABLE_KEY = "pk_ux_lab_invalid_probe"
const STRIPE_WEBHOOK_EVENTS = [
  "payment_intent.created",
  "payment_intent.processing",
  "payment_intent.requires_action",
  "payment_intent.amount_capturable_updated",
  "payment_intent.payment_failed",
  "payment_intent.canceled",
  "payment_intent.partially_funded",
  "payment_intent.succeeded",
].join(",")

const { createRequire } = await import("node:module")
const require = createRequire(import.meta.url)
const launcher = require(path.join(BACKEND_DIRECTORY, "integration-tests", "run-ephemeral-postgres.cjs"))
const ephemeral = require(path.join(BACKEND_DIRECTORY, "integration-tests", "ephemeral-postgres.cjs"))

function log(message) {
  process.stdout.write(`[ux-lab] ${message}\n`)
}

function fail(message) {
  process.stderr.write(`[ux-lab] ${message}\n`)
  process.exit(1)
}

function redact(value) {
  return String(value)
    .replace(/postgres(?:ql)?:\/\/[^@\s"]+@/g, "postgres://<oculto>@")
    .replace(/(password|secret|token|key)=[^\s",;]+/gi, "$1=<oculto>")
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    env: options.env,
    timeout: options.timeout ?? 15 * 60 * 1000,
    windowsHide: true,
    shell: options.shell ?? (process.platform === "win32" && !path.isAbsolute(command)),
    encoding: "utf8",
  })
  if (result.status !== 0) {
    fail(`${command} falló (${result.status}):\n${redact((result.stderr || "") + (result.stdout || "")).slice(-4_000)}`)
  }
  return result
}

function readState() {
  if (!fs.existsSync(STATE_PATH)) return null
  try {
    return JSON.parse(fs.readFileSync(STATE_PATH, "utf8"))
  } catch {
    fail("El estado del laboratorio está corrupto. Ejecuta `stop` y vuelve a empezar.")
  }
}

function readEnvValue(file, key) {
  if (!fs.existsSync(file)) return null
  const pattern = new RegExp(`^\\s*${key}\\s*=`)
  const line = fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((item) => pattern.test(item))
    .pop()
  if (!line) return null
  return line.replace(pattern, "").trim().replace(/^['"]|['"]$/g, "")
}

function writeState(state) {
  fs.mkdirSync(STATE_DIRECTORY, { recursive: true })
  const temporary = `${STATE_PATH}.tmp`
  fs.writeFileSync(temporary, `${JSON.stringify(state, null, 2)}\n`, { encoding: "utf8", mode: 0o600 })
  fs.renameSync(temporary, STATE_PATH)
}

async function waitForUrl(url, timeoutMs, label) {
  const started = Date.now()
  let lastError = ""
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5_000) })
      if (response.status < 500) return
      lastError = `HTTP ${response.status}`
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
    }
    await new Promise((resolve) => setTimeout(resolve, 1_500))
  }
  fail(`${label} no respondió en ${timeoutMs} ms: ${lastError}`)
}

async function verify() {
  const state = readState()
  if (!state) fail("No hay laboratorio registrado que verificar.")
  await verifyCatalog(state)
  log("Catálogo comercial verificado; el storefront recibió la clave por entorno.")
}

async function verifyCatalog(state) {
  const handle = state.product?.handle
  if (!state.publishableKey || !handle) {
    fail("El estado del laboratorio no contiene publishable key o producto verificable.")
  }
  const headers = { "x-publishable-api-key": state.publishableKey }
  const request = async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(20_000),
    })
    const text = await response.text()
    let json = null
    try {
      json = JSON.parse(text)
    } catch {
      // Las páginas HTML no son JSON; se conserva el texto.
    }
    return { response, text, json }
  }

  const list = await request(`${state.backendUrl}/store/products?limit=100`, { headers })
  if (list.response.status !== 200) {
    fail(`El catálogo comercial no respondió 200 (HTTP ${list.response.status}).`)
  }
  const products = Array.isArray(list.json?.products) ? list.json.products : []
  const demos = products.filter((product) => DEMO_HANDLES.includes(product.handle))
  if (demos.length) {
    fail(`El catálogo expone demos en DRAFT: ${demos.map((item) => item.handle).join(", ")}`)
  }
  const expected = products.find((product) => product.handle === handle)
  if (!expected) fail(`El producto verificable ${handle} no está en el catálogo comercial.`)
  if (products.length < 20) {
    fail(`El catálogo comercial solo devolvió ${products.length} productos.`)
  }

  const detail = await request(
    `${state.backendUrl}/store/products?handle=${encodeURIComponent(handle)}&limit=1`,
    { headers },
  )
  const detailProduct = detail.json?.products?.[0]
  const variants = Array.isArray(detailProduct?.variants) ? detailProduct.variants : []
  if (!detailProduct || variants.length < 1) {
    fail(`El producto ${handle} no expone variantes en la Store API.`)
  }

  const catalogPage = await request(`${state.storefrontUrl}/es/catalogo`)
  if (catalogPage.response.status >= 400 || !catalogPage.text.includes(handle)) {
    fail(`El storefront no renderizó el catálogo con ${handle}.`)
  }
  const productPage = await request(`${state.storefrontUrl}/es/productos/${handle}`)
  if (productPage.response.status >= 400) {
    fail(`El storefront no renderizó la ficha ${handle} (HTTP ${productPage.response.status}).`)
  }

  const invalid = await request(`${state.backendUrl}/store/products?limit=1`, {
    headers: { "x-publishable-api-key": INVALID_PUBLISHABLE_KEY },
  })
  const invalidProducts = Array.isArray(invalid.json?.products) ? invalid.json.products : []
  if (invalid.response.ok && invalidProducts.length > 0) {
    fail("Una publishable key incorrecta accedió al catálogo comercial.")
  }

  state.catalogVerification = {
    products: products.length,
    variants: variants.length,
    expectedHandle: handle,
    demosHidden: demos.length === 0,
    storefrontRendered: true,
    invalidKeyStatus: invalid.response.status,
    verifiedAt: new Date().toISOString(),
  }
  writeState(state)
  log(
    `Catálogo verificado: ${products.length} productos, ${variants.length} variantes en ${handle}; ` +
      `key inválida HTTP ${invalid.response.status}.`,
  )
}

function startProcess(command, args, { cwd, env, logFile }) {
  fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} ${command} ${args.join(" ")} ===\n`)
  const descriptor = fs.openSync(logFile, "a")
  const child = spawn(command, args, {
    cwd,
    env,
    windowsHide: true,
    detached: true,
    shell: process.platform === "win32",
    stdio: ["ignore", descriptor, descriptor],
  })
  // El descriptor queda duplicado en el hijo: el launcher puede terminar sin
  // romper los logs ni la salida de los servicios.
  fs.closeSync(descriptor)
  child.unref()
  return child
}

function killTree(pid) {
  if (!pid) return
  spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" })
}

function isAlive(pid) {
  if (!pid) return false
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function readStripeListenerSecret() {
  const result = spawnSync("stripe", ["listen", "--print-secret"], {
    encoding: "utf8",
    windowsHide: true,
    shell: process.platform === "win32",
    timeout: 30_000,
  })
  const secret = (result.stdout ?? "").trim()
  if (result.status !== 0 || !/^whsec_[A-Za-z0-9]+$/.test(secret)) {
    fail(
      `No se pudo obtener el secreto de firma del listener Stripe: ${redact(
        result.stderr ?? "salida inválida",
      )}`,
    )
  }
  return secret
}

async function startStripeListener(state) {
  const endpoint = `http://127.0.0.1:${state.backendPort}/hooks/payment/stripe_stripe`
  fs.appendFileSync(
    path.join(state.root, "stripe-listener.log"),
    `\n=== ${new Date().toISOString()} stripe listen --events ${STRIPE_WEBHOOK_EVENTS} --forward-to ${endpoint} ===\n`,
  )
  // Sin stdout/stderr: el CLI imprime el whsec en el arranque y no debe quedar
  // en logs. El secreto se obtiene aparte con `--print-secret` y solo vive en
  // el entorno del backend.
  const child = spawn(
    "stripe",
    ["listen", "--events", STRIPE_WEBHOOK_EVENTS, "--forward-to", endpoint],
    {
      cwd: REPOSITORY_ROOT,
      env: process.env,
      windowsHide: true,
      detached: true,
      shell: process.platform === "win32",
      stdio: ["ignore", "ignore", "ignore"],
    },
  )
  child.unref()
  await new Promise((resolve) => setTimeout(resolve, 2_000))
  if (!isAlive(child.pid)) {
    fail("El listener Stripe terminó durante el arranque; revisa autenticación y eventos.")
  }
  state.stripeListenerPid = child.pid
  writeState(state)
  log(`Listener Stripe activo (pid ${child.pid}) → ${endpoint}`)
}

function stopStripeListener(state) {
  if (!state?.stripeListenerPid) return
  if (isAlive(state.stripeListenerPid)) {
    log(`Deteniendo listener Stripe (${state.stripeListenerPid})…`)
    killTree(state.stripeListenerPid)
  }
  state.stripeListenerPid = null
}

function createDatabase(launchEnvironment, database) {
  const script = [
    "const { Client } = require('@medusajs/framework/pg');",
    "const client = new Client({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT),",
    "  user: process.env.DB_USERNAME, password: process.env.DB_PASSWORD, database: 'postgres' });",
    "(async () => { await client.connect();",
    `  await client.query('CREATE DATABASE "${database}"');`,
    "  await client.end();",
    "})().catch(async (error) => { await client.end().catch(() => undefined); console.error(error.message); process.exit(1); });",
  ].join("\n")
  run(process.execPath, ["-e", script], {
    cwd: BACKEND_DIRECTORY,
    env: launchEnvironment,
    timeout: 60_000,
    shell: false,
  })
}

async function start() {
  const existing = readState()
  if (existing) {
    fail(`Ya hay un laboratorio registrado (${existing.runId}). Ejecuta \`stop\` antes de crear otro.`)
  }

  const identity = ephemeral.createRunIdentity()
  const root = ephemeral.createRunDirectory(process.env.LOCALAPPDATA, identity.runId)
  const metadata = {
    ...identity,
    root,
    dataDirectory: path.join(root, "data"),
    postgresLog: path.join(root, "postgres.log"),
    port: await launcher.findAvailablePort(),
    postgresPid: null,
  }
  const password = launcher.createPassword()
  const database = `jovy_ux_${identity.runId.replace(/-/g, "").slice(0, 20)}`
  const backendPort = Number(process.env.UX_LAB_BACKEND_PORT ?? 9100)
  const storefrontPort = Number(process.env.UX_LAB_STOREFRONT_PORT ?? 3100)
  const nextDistDir = `.next/ux-lab-${identity.runId.slice(0, 8)}`
  const tsconfigPath = path.join(STOREFRONT_DIRECTORY, "tsconfig.json")
  const manualCheckout = process.env.UX_LAB_MANUAL_CHECKOUT !== "false"
  const stripeSandbox = process.env.UX_LAB_STRIPE === "true"
  const stripeListener = process.env.UX_LAB_STRIPE_LISTENER === "true"
  if (stripeListener && !stripeSandbox) {
    fail("UX_LAB_STRIPE_LISTENER=true exige UX_LAB_STRIPE=true.")
  }
  // Preflight del CLI antes de crear el clúster; no imprime el secreto.
  if (stripeListener) readStripeListenerSecret()

  const state = {
    version: 1,
    runId: metadata.runId,
    root,
    metadata,
    password,
    database,
    backendPort,
    storefrontPort,
    nextDistDir,
    backendPid: null,
    storefrontPid: null,
    stripeListenerPid: null,
    backendUrl: `http://127.0.0.1:${backendPort}`,
    storefrontUrl: `http://localhost:${storefrontPort}`,
    createdAt: new Date().toISOString(),
    tsconfigBackup: path.join(root, "tsconfig.before.json"),
    manualCheckout: manualCheckout ? "enabled" : "disabled",
    stripeSandbox: stripeSandbox ? "enabled" : "disabled",
    stripeListener: stripeListener ? "enabled" : "disabled",
  }
  fs.copyFileSync(tsconfigPath, state.tsconfigBackup)
  writeState(state)

  log(`PostgreSQL efímero ${metadata.runId} en 127.0.0.1:${metadata.port} (base ${database})`)
  ephemeral.writeRunMarker(root, metadata)
  launcher.initializeCluster(metadata, password)
  const launchEnvironment = await launcher.startCluster(metadata, password)
  ephemeral.validateEnvironment(launchEnvironment, metadata)
  state.metadata = { ...metadata }
  writeState(state)
  createDatabase(launchEnvironment, database)

  const databaseEnvironment = {
    ...launchEnvironment,
    DATABASE_URL: (() => {
      const url = new URL(launchEnvironment.DATABASE_URL)
      url.pathname = `/${database}`
      return url.toString()
    })(),
    DATABASE_NAME: database,
    NODE_ENV: "development",
    DEPLOYMENT_ENV: "development",
    JOVY_STRIPE_SANDBOX_ENABLED: state.stripeSandbox === "enabled" ? "true" : "false",
    JOVY_REVALIDATION_ENABLED: "false",
  }
  writeState(state)

  log("Aplicando migraciones de Medusa…")
  run("pnpm", ["exec", "medusa", "db:migrate"], { cwd: BACKEND_DIRECTORY, env: databaseEnvironment })

  log("Sembrando catálogo de laboratorio…")
  const seed = run("pnpm", ["exec", "medusa", "exec", "./src/scripts/seed-campaign-e2e.ts"], {
    cwd: BACKEND_DIRECTORY,
    // Únicamente este seed, sobre el clúster efímero verificado, puede
    // persistir la identidad comercial. Nunca se hereda al servidor.
    env: { ...databaseEnvironment, JOVY_IDENTITY_INIT_AUTHORIZED: "1" },
  })
  const clean = `${seed.stdout ?? ""}${seed.stderr ?? ""}`.replace(/\u001b\[[0-9;]*m/g, "")
  const markerMatch = clean.match(/JOVY_E2E_SEED (\{.*\})/)
  if (!markerMatch) fail(`El seed no devolvió marcador. Salida: ${redact(clean).slice(-2_000)}`)
  const marker = JSON.parse(markerMatch[1])

  const corsUrls = [
    `http://127.0.0.1:${storefrontPort}`,
    `http://localhost:${storefrontPort}`,
  ].join(",")

  await launchServices(state, databaseEnvironment, corsUrls, marker.publishableKey)

  state.ready = true
  state.customer = { email: marker.email, password: marker.password }
  state.product = marker.product
  state.salesChannelId = marker.salesChannelId
  state.publishableKey = marker.publishableKey
  writeState(state)

  await verifyCatalog(state)

  log(`Listo. Storefront ${state.storefrontUrl} · Backend ${state.backendUrl}`)
  log(`Cliente de prueba: ${marker.email} (contraseña en ${STATE_PATH})`)
  log(`Producto: ${marker.product.handle}`)
  log(`Stripe sandbox: ${state.stripeSandbox} · listener: ${state.stripeListener} · checkout manual de laboratorio: ${state.manualCheckout}`)
  log(`Logs: ${root}`)
  process.exitCode = 0
}

async function launchServices(state, databaseEnvironment, corsUrls, publishableKey) {
  const { backendPort, storefrontPort, root, nextDistDir, manualCheckout } = state
  const stripeWebhookSecret =
    state.stripeListener === "enabled" ? readStripeListenerSecret() : undefined
  const stripePublishableKey =
    state.stripeSandbox === "enabled"
      ? process.env.STRIPE_PUBLISHABLE_KEY ??
        readEnvValue(path.join(STOREFRONT_DIRECTORY, ".env.local"), "STRIPE_PUBLISHABLE_KEY")
      : undefined
  if (state.stripeSandbox === "enabled" && !/^pk_test_[A-Za-z0-9]+$/.test(stripePublishableKey ?? "")) {
    fail("Stripe sandbox requiere STRIPE_PUBLISHABLE_KEY pk_test en el entorno o .env.local.")
  }

  if (state.stripeListener === "enabled") {
    if (state.stripeListenerPid && isAlive(state.stripeListenerPid)) {
      log(`Listener Stripe anterior liberado (${state.stripeListenerPid})…`)
      killTree(state.stripeListenerPid)
    }
    state.stripeListenerPid = null
  }

  state.backendJwtSecret ??= randomBytes(48).toString("base64url")
  state.backendCookieSecret ??= randomBytes(48).toString("base64url")
  state.commerceSecret ??= randomBytes(32).toString("base64url")
  writeState(state)

  log("Iniciando backend…")
  const backend = startProcess("pnpm", ["exec", "medusa", "develop"], {
    cwd: BACKEND_DIRECTORY,
    logFile: path.join(root, "backend.log"),
    env: {
      ...databaseEnvironment,
      PORT: String(backendPort),
      FILE_BACKEND_URL: `http://127.0.0.1:${backendPort}/static`,
      STORE_CORS: corsUrls,
      ADMIN_CORS: corsUrls,
      AUTH_CORS: corsUrls,
      JWT_SECRET: state.backendJwtSecret ?? randomBytes(48).toString("base64url"),
      COOKIE_SECRET: state.backendCookieSecret ?? randomBytes(48).toString("base64url"),
      ...(stripeWebhookSecret ? { STRIPE_WEBHOOK_SECRET: stripeWebhookSecret } : {}),
    },
  })
  state.backendPid = backend.pid
  writeState(state)
  await waitForUrl(`http://127.0.0.1:${backendPort}/health`, 240_000, "backend")
  if (state.stripeListener === "enabled") await startStripeListener(state)

  log("Iniciando storefront…")
  const storefront = startProcess("pnpm", ["exec", "next", "dev", "-p", String(storefrontPort)], {
    cwd: STOREFRONT_DIRECTORY,
    logFile: path.join(root, "storefront.log"),
    env: {
      ...process.env,
      NODE_ENV: "development",
      DEPLOYMENT_ENV: "development",
      NEXT_TELEMETRY_DISABLED: "1",
      JOVY_NEXT_DIST_DIR: nextDistDir,
      JOVY_REVALIDATION_ENABLED: "false",
      JOVY_STRIPE_SANDBOX_ENABLED: state.stripeSandbox === "enabled" ? "true" : "false",
      ...(stripePublishableKey ? { STRIPE_PUBLISHABLE_KEY: stripePublishableKey } : {}),
      ...(manualCheckout === "enabled" ? { JOVY_MANUAL_CHECKOUT_FOR_E2E: "true" } : {}),
      JOVY_COMMERCE_SECRET: state.commerceSecret ?? randomBytes(32).toString("base64url"),
      MEDUSA_BACKEND_URL: `http://127.0.0.1:${backendPort}`,
      MEDUSA_PUBLISHABLE_API_KEY: publishableKey,
      NEXT_PUBLIC_MEDUSA_BACKEND_URL: `http://127.0.0.1:${backendPort}`,
      NEXT_PUBLIC_MEDUSA_PUBLISHABLE_API_KEY: publishableKey,
      NEXT_PUBLIC_SITE_URL: `http://localhost:${storefrontPort}`,
    },
  })
  state.storefrontPid = storefront.pid
  writeState(state)
  await waitForUrl(`http://localhost:${storefrontPort}/es/catalogo`, 300_000, "storefront")
}

function recoverPublishableKey(databaseEnvironment, database) {
  // Determinista: clave activa enlazada al canal Jovy del Store (metadata),
  // con prioridad al título del E2E y sin depender del orden de la lista.
  const sql = [
    "select k.token",
    "from api_key k",
    "join publishable_api_key_sales_channel l on l.publishable_key_id = k.id and l.deleted_at is null",
    "join sales_channel sc on sc.id = l.sales_channel_id and sc.is_disabled = false",
    "join store s on (s.metadata->>'jovy_sales_channel_id') = sc.id",
    "where k.type = 'publishable' and k.revoked_at is null",
    "  and k.title in ('Jovy E2E campaign', 'JovyCandy DEV storefront')",
    "order by (k.title = 'Jovy E2E campaign') desc, k.created_at asc",
    "limit 1",
  ].join(" ")
  const script = [
    "const { Client } = require('@medusajs/framework/pg');",
    "const client = new Client({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT),",
    "  user: process.env.DB_USERNAME, password: process.env.DB_PASSWORD, database: process.env.LAB_DATABASE });",
    "(async () => { await client.connect();",
    `  const { rows } = await client.query(${JSON.stringify(sql)});`,
    "  await client.end();",
    "  if (!rows.length) { console.error('sin clave publicable'); process.exit(1); }",
    "  process.stdout.write(rows[0].token);",
    "})().catch(async (error) => { await client.end().catch(() => undefined); console.error(error.message); process.exit(1); });",
  ].join("\n")
  const result = spawnSync(process.execPath, ["-e", script], {
    cwd: BACKEND_DIRECTORY,
    env: { ...databaseEnvironment, LAB_DATABASE: database },
    encoding: "utf8",
    timeout: 60_000,
    windowsHide: true,
    shell: false,
  })
  const token = (result.stdout ?? "").trim()
  if (result.status !== 0 || !token) {
    fail(`No se pudo recuperar la clave publicable del laboratorio: ${redact(result.stderr ?? "")}`)
  }
  return token
}

async function resume() {
  const state = readState()
  if (!state) fail("No hay laboratorio registrado que reanudar.")
  const cluster = ownedClusterMetadata(state)
  if (!cluster?.running) fail("El PostgreSQL del laboratorio no está activo; crea uno nuevo con `start`.")

  for (const [label, port] of [["storefront", state.storefrontPort], ["backend", state.backendPort]]) {
    const freed = killByPort(port)
    if (freed.length) log(`${label}: procesos anteriores liberados (${freed.join(", ")})`)
  }

  const databaseEnvironment = {
    ...ephemeral.buildLaunchEnvironment(process.env, { ...cluster, dataDirectory: cluster.dataDirectory, postgresLog: path.join(state.root, "postgres.log") }, state.password),
    DATABASE_URL: (() => {
      const base = ephemeral.buildLaunchEnvironment(process.env, { ...cluster, postgresLog: path.join(state.root, "postgres.log") }, state.password).DATABASE_URL
      const url = new URL(base)
      url.pathname = `/${state.database}`
      return url.toString()
    })(),
    DATABASE_NAME: state.database,
    NODE_ENV: "development",
    DEPLOYMENT_ENV: "development",
    JOVY_STRIPE_SANDBOX_ENABLED: state.stripeSandbox === "enabled" ? "true" : "false",
    JOVY_REVALIDATION_ENABLED: "false",
  }

  const publishableKey = state.publishableKey ?? recoverPublishableKey(databaseEnvironment, state.database)
  const corsUrls = [
    `http://127.0.0.1:${state.storefrontPort}`,
    `http://localhost:${state.storefrontPort}`,
  ].join(",")

  await launchServices(state, databaseEnvironment, corsUrls, publishableKey)
  state.ready = true
  state.publishableKey = publishableKey
  writeState(state)
  await verifyCatalog(state)
  log(`Reanudado. Storefront ${state.storefrontUrl} · Backend ${state.backendUrl}`)
}

function ownedClusterMetadata(state) {
  const root = state?.root
  if (!root || !fs.existsSync(root)) return null
  let marker
  try {
    marker = ephemeral.readOwnedRunMarker(root, process.env.LOCALAPPDATA, state.runId)
  } catch (error) {
    fail(`Marcador de ejecución inválido: ${redact(error?.message ?? error)}`)
  }
  if (!marker.postgresPid || !isAlive(marker.postgresPid)) return { ...marker, running: false }
  return { ...marker, running: true }
}

function killByPort(port) {
  if (!port) return []
  const output = spawnSync("netstat", ["-ano"], { encoding: "utf8", windowsHide: true }).stdout ?? ""
  const pids = new Set()
  for (const line of output.split(/\r?\n/)) {
    if (!line.includes("LISTENING")) continue
    const columns = line.trim().split(/\s+/)
    if (!columns[1]?.endsWith(`:${port}`)) continue
    const pid = Number(columns[columns.length - 1])
    if (Number.isInteger(pid) && pid > 0) pids.add(pid)
  }
  for (const pid of pids) killTree(pid)
  return [...pids]
}

function restoreTsconfig(state) {
  if (!state?.tsconfigBackup || !fs.existsSync(state.tsconfigBackup)) return false
  fs.copyFileSync(state.tsconfigBackup, path.join(STOREFRONT_DIRECTORY, "tsconfig.json"))
  return true
}

async function stop() {
  const state = readState()
  if (!state) {
    log("No hay laboratorio registrado.")
    return
  }

  stopStripeListener(state)

  for (const [label, pid, port] of [
    ["storefront", state.storefrontPid, state.storefrontPort],
    ["backend", state.backendPid, state.backendPort],
  ]) {
    if (isAlive(pid)) {
      log(`Deteniendo ${label} (${pid})…`)
      killTree(pid)
    }
    const extra = killByPort(port)
    if (extra.length) log(`${label}: procesos liberados en el puerto ${port} (${extra.join(", ")})`)
  }

  if (restoreTsconfig(state)) log("tsconfig.json del storefront restaurado.")

  const cluster = ownedClusterMetadata(state)
  if (cluster?.running) {
    log(`Deteniendo PostgreSQL ${state.runId} (${cluster.postgresPid})…`)
    try {
      launcher.stopCluster(cluster)
    } catch (error) {
      fail(`No se pudo detener el PostgreSQL del laboratorio: ${redact(error?.message ?? error)}`)
    }
  }

  if (state.root && fs.existsSync(state.root)) {
    try {
      fs.rmSync(state.root, { recursive: true, force: false })
    } catch (error) {
      fail(`No se pudo eliminar ${state.root}: ${redact(error?.message ?? error)}`)
    }
  }
  fs.rmSync(STATE_PATH, { force: true })
  log("Laboratorio detenido y directorio efímero eliminado.")
}

function status() {
  const state = readState()
  if (!state) {
    log("No hay laboratorio registrado.")
    return
  }
  log(`runId: ${state.runId}`)
  log(`storefront: ${state.storefrontUrl} (pid ${state.storefrontPid}, activo: ${isAlive(state.storefrontPid)})`)
  log(`backend: ${state.backendUrl} (pid ${state.backendPid}, activo: ${isAlive(state.backendPid)})`)
  log(`postgres: 127.0.0.1:${state.metadata?.port} (pid ${state.metadata?.postgresPid}, activo: ${isAlive(state.metadata?.postgresPid)})`)
  log(`stripe sandbox: ${state.stripeSandbox} · listener: ${state.stripeListener} · checkout manual: ${state.manualCheckout}`)
  log(`listener stripe pid: ${state.stripeListenerPid ?? "—"} (activo: ${isAlive(state.stripeListenerPid)})`)
  log(`catálogo verificado: ${state.catalogVerification ? `${state.catalogVerification.products} productos` : "pendiente"}`)
  log(`logs: ${state.root}`)
  log(`listo: ${state.ready === true}`)
}

const command = process.argv[2] ?? "status"
if (command === "start") await start()
else if (command === "resume") await resume()
else if (command === "verify") await verify()
else if (command === "stop") await stop()
else if (command === "status") status()
else fail(`Comando desconocido: ${command}. Usa start, resume, verify, status o stop.`)
