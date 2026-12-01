#!/usr/bin/env node
/**
 * Ejecuta `scripts/bootstrap-dev.ps1` sobre un PostgreSQL efÃ­mero vacÃ­o,
 * dos veces, y registra idempotencia y conteos comerciales.
 *
 * No usa 5432 ni 55432. No edita apps/*\/.env. El estado vive fuera del repo.
 */
import { spawnSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"

const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const BACKEND_DIRECTORY = path.join(REPOSITORY_ROOT, "apps", "backend")
const require = createRequire(import.meta.url)
const launcher = require(path.join(BACKEND_DIRECTORY, "integration-tests", "run-ephemeral-postgres.cjs"))
const ephemeral = require(path.join(BACKEND_DIRECTORY, "integration-tests", "ephemeral-postgres.cjs"))

function redact(value) {
  return String(value)
    .replace(/postgres(?:ql)?:\/\/[^@\s"]+@/g, "postgres://<oculto>@")
    .replace(/(password|secret|token|key)=[^\s",;]+/gi, "$1=<oculto>")
}

function run(command, args, options = {}) {
  const started = Date.now()
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? REPOSITORY_ROOT,
    env: options.env ?? process.env,
    encoding: "utf8",
    timeout: options.timeout ?? 20 * 60 * 1000,
    windowsHide: true,
    maxBuffer: 20 * 1024 * 1024,
  })
  return { ...result, durationMs: Date.now() - started }
}

function assertRun(label, result) {
  if (result.status !== 0) {
    throw new Error(`${label} fallÃ³ (${result.status}):\n${redact((result.stderr ?? "") + (result.stdout ?? "")).slice(-6_000)}`)
  }
}

async function main() {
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
  const database = `jovy_bootstrap_${identity.runId.replace(/-/g, "").slice(0, 20)}`
  const reportDirectory = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), "JovyCandy", "bootstrap-runs")
  fs.mkdirSync(reportDirectory, { recursive: true })
  const report = { runId: identity.runId, root, database, startedAt: new Date().toISOString(), runs: [] }
  let started = false

  try {
    ephemeral.writeRunMarker(root, metadata)
    launcher.initializeCluster(metadata, password)
    const launchEnvironment = await launcher.startCluster(metadata, password)
    report.port = metadata.port
    report.postgresPid = metadata.postgresPid
    started = true

    const create = run(process.execPath, ["-e", [
      "const { Client } = require('@medusajs/framework/pg');",
      "const client = new Client({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USERNAME, password: process.env.DB_PASSWORD, database: 'postgres' });",
      `(async () => { await client.connect(); await client.query('CREATE DATABASE "${database}"'); await client.end(); })().catch(async (error) => { await client.end().catch(() => undefined); console.error(error.message); process.exit(1); });`,
    ].join("\n")], { cwd: BACKEND_DIRECTORY, env: launchEnvironment })
    assertRun("create database", create)

    const databaseUrl = new URL(launchEnvironment.DATABASE_URL)
    databaseUrl.pathname = `/${database}`
    const env = {
      ...process.env,
      ...launchEnvironment,
      DATABASE_URL: databaseUrl.toString(),
      DATABASE_NAME: database,
      NODE_ENV: "development",
      DEPLOYMENT_ENV: "development",
      JOVY_STRIPE_SANDBOX_ENABLED: "false",
      JOVY_REVALIDATION_ENABLED: "false",
      JWT_SECRET: randomBytes(48).toString("base64url"),
      COOKIE_SECRET: randomBytes(48).toString("base64url"),
      PORT: "0",
    }

    for (const pass of [1, 2]) {
      const bootstrapArgs = ["-ExecutionPolicy", "Bypass", "-File", path.join(REPOSITORY_ROOT, "scripts", "bootstrap-dev.ps1")]
      if (process.env.BOOTSTRAP_APPLY_LEGACY === "1") bootstrapArgs.push("-ApplyLegacy")
      const result = run("powershell", bootstrapArgs, { env })
      const output = redact(`${result.stdout ?? ""}${result.stderr ?? ""}`)
      report.runs.push({ pass, status: result.status, durationMs: result.durationMs, tail: output.slice(-3_000) })
      assertRun(`bootstrap pass ${pass}`, result)
    }

    const query = [
      "select 'regions' as name, count(*)::int as count from region",
      "union all select 'products', count(*)::int from product",
      "union all select 'variants', count(*)::int from product_variant",
      "union all select 'categories', count(*)::int from product_category",
      "union all select 'collections', count(*)::int from product_collection",
      "union all select 'stock_locations', count(*)::int from stock_location",
      "union all select 'sales_channels', count(*)::int from sales_channel",
      "union all select 'shipping_options', count(*)::int from shipping_option",
      "union all select 'publishable_keys', count(*)::int from api_key where type = 'publishable' and revoked_at is null",
      "union all select 'inventory_levels', count(*)::int from inventory_level",
      "order by name",
    ].join(" ")
    const inspect = run(process.execPath, ["-e", [
      "const { Client } = require('@medusajs/framework/pg');",
      "const client = new Client({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USERNAME, password: process.env.DB_PASSWORD, database: process.env.DATABASE_NAME });",
      `(async () => { await client.connect(); const r = await client.query(${JSON.stringify(query)}); await client.end(); process.stdout.write(JSON.stringify(r.rows)); })().catch(async (error) => { await client.end().catch(() => undefined); console.error(error.message); process.exit(1); });`,
    ].join("\n")], { cwd: BACKEND_DIRECTORY, env })
    assertRun("inspect", inspect)
    report.counts = JSON.parse(inspect.stdout)
    report.status = "pass"
  } catch (error) {
    report.status = "fail"
    report.error = redact(error?.message ?? error).slice(0, 6_000)
    process.exitCode = 1
  } finally {
    report.finishedAt = new Date().toISOString()
    fs.writeFileSync(path.join(reportDirectory, `${identity.runId}.json`), `${JSON.stringify(report, null, 2)}\n`, "utf8")
    if (started) {
      try { launcher.stopCluster(metadata) } catch (error) { report.cleanupError = redact(error?.message ?? error) }
    }
    if (report.status === "pass") {
      fs.rmSync(root, { recursive: true, force: false })
    }
    console.log(JSON.stringify(report, null, 2))
  }
}

await main()

