"use strict"

// Prueba aislada del formato pg_dump+gzip y tar usado por staging.
// No ejecuta Docker ni accede a bases/volúmenes persistentes.
const assert = require("node:assert/strict")
const { randomBytes, createHash } = require("node:crypto")
const { spawnSync } = require("node:child_process")
const fs = require("node:fs")
const path = require("node:path")
const zlib = require("node:zlib")
const { Client } = require("@medusajs/framework/pg")
const {
  BINARIES, createPassword, findAvailablePort, initializeCluster,
  startCluster, stopCluster, saveEvidence,
} = require("./run-ephemeral-postgres.cjs")
const {
  createRunIdentity, createRunDirectory, readOwnedRunMarker, writeRunMarker,
} = require("./ephemeral-postgres.cjs")

const RESTORE_DATABASE = "jovy_restore_lab"
const POSTGRES_BIN = path.dirname(BINARIES.initdb)

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    env: options.env ?? process.env,
    input: options.input,
    encoding: options.encoding,
    windowsHide: true,
    timeout: 30_000,
    maxBuffer: 16 * 1024 * 1024,
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${path.basename(command)} falló (${result.status})`)
  return result.stdout
}

function digest(buffer) {
  return createHash("sha256").update(buffer).digest("hex")
}

function filesUnder(root) {
  const files = []
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name)
      if (entry.isDirectory()) walk(fullPath)
      else {
        assert.ok(entry.isFile() && !entry.isSymbolicLink())
        const relative = path.relative(root, fullPath).replace(/\\/g, "/")
        files.push({ path: relative, sha256: digest(fs.readFileSync(fullPath)) })
      }
    }
  }
  walk(root)
  return files.sort((left, right) => left.path.localeCompare(right.path))
}

function requireEmpty(directory) {
  if (fs.readdirSync(directory).length) {
    throw new Error("Restauración exige un destino vacío")
  }
}

async function main() {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA) {
    throw new Error("Este laboratorio usa PostgreSQL 18 local de Windows")
  }
  for (const binary of ["pg_dump.exe", "psql.exe"]) {
    if (!fs.existsSync(path.join(POSTGRES_BIN, binary))) {
      throw new Error(`Falta ${binary} de PostgreSQL 18`)
    }
  }
  const identity = createRunIdentity()
  const port = await findAvailablePort()
  const root = createRunDirectory(process.env.LOCALAPPDATA, identity.runId)
  const metadata = {
    ...identity,
    root,
    dataDirectory: path.join(root, "data"),
    postgresLog: path.join(root, "postgres.log"),
    port,
    postgresPid: null,
  }
  const password = createPassword()
  let stopped = false
  try {
    writeRunMarker(root, metadata)
    initializeCluster(metadata, password)
    const launch = await startCluster(metadata, password)
    const connection = {
      host: "127.0.0.1", port: metadata.port, user: metadata.user,
      password, database: "postgres",
    }
    const source = new Client(connection)
    await source.connect()
    try {
      await source.query("CREATE TABLE lab_product (id text PRIMARY KEY, media_path text NOT NULL)")
      await source.query("CREATE TABLE lab_order (id text PRIMARY KEY, product_id text NOT NULL REFERENCES lab_product(id), quantity integer NOT NULL CHECK (quantity > 0))")
      await source.query("INSERT INTO lab_product VALUES ($1, $2)", ["product-lab", "imágenes/café con leche.png"])
      await source.query("INSERT INTO lab_order VALUES ($1, $2, $3)", ["order-lab", "product-lab", 2])
      await source.query(`CREATE DATABASE ${RESTORE_DATABASE}`)
    } finally {
      await source.end()
    }

    const media = path.join(root, "media")
    const restoredMedia = path.join(root, "restored-media")
    const backup = path.join(root, "backup")
    fs.mkdirSync(path.join(media, "imágenes"), { recursive: true })
    fs.mkdirSync(path.join(media, "con espacios"), { recursive: true })
    fs.mkdirSync(restoredMedia)
    fs.mkdirSync(backup)
    fs.writeFileSync(
      path.join(media, "imágenes", "café con leche.png"),
      Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==", "base64"),
    )
    fs.writeFileSync(path.join(media, "con espacios", "grande.bin"), randomBytes(128 * 1024))
    fs.writeFileSync(path.join(media, ".oculto"), "laboratorio\n")
    const before = filesUnder(media)

    const environment = { ...launch, PGPASSWORD: password }
    const args = ["-h", "127.0.0.1", "-p", String(metadata.port), "-U", metadata.user]
    const dump = run(path.join(POSTGRES_BIN, "pg_dump.exe"), [
      ...args, "--no-owner", "--no-privileges", "-d", "postgres",
    ], { env: environment })
    const compressed = zlib.gzipSync(dump)
    const sqlBackup = path.join(backup, "postgres.sql.gz")
    fs.writeFileSync(sqlBackup, compressed, { mode: 0o600 })
    assert.deepEqual(zlib.gunzipSync(fs.readFileSync(sqlBackup)), dump)
    assert.throws(() => zlib.gunzipSync(Buffer.from("archive corrupted")))
    assert.throws(
      () => run(path.join(POSTGRES_BIN, "pg_dump.exe"), [...args, "-d", "missing_lab_database"], { env: environment }),
      /pg_dump\.exe falló/,
    )

    const archive = path.join(backup, "media.tgz")
    run("tar", ["-czf", archive, "-C", media, "."])
    assert.ok(fs.statSync(archive).size > 0)
    const corruptArchive = path.join(backup, "corrupt.tgz")
    fs.writeFileSync(corruptArchive, "not a tar archive", { mode: 0o600 })
    assert.throws(() => run("tar", ["-tzf", corruptArchive]), /tar falló/)
    assert.throws(() => run("tar", ["-czf", path.join(backup, "invalid.tgz"), "-C", path.join(root, "missing"), "."]), /tar falló/)
    requireEmpty(restoredMedia)
    run("tar", ["-xzf", archive, "-C", restoredMedia])
    assert.deepEqual(filesUnder(restoredMedia), before)
    assert.throws(() => requireEmpty(restoredMedia), /destino vacío/)
    for (const file of before) {
      fs.accessSync(path.join(restoredMedia, file.path), fs.constants.R_OK)
    }

    const restoredSql = path.join(root, "restored.sql")
    fs.writeFileSync(restoredSql, zlib.gunzipSync(compressed), { mode: 0o600 })
    run(path.join(POSTGRES_BIN, "psql.exe"), [
      ...args, "-v", "ON_ERROR_STOP=1", "-d", RESTORE_DATABASE, "-f", restoredSql,
    ], { env: environment })
    const restored = new Client({ ...connection, database: RESTORE_DATABASE })
    await restored.connect()
    try {
      const rows = (await restored.query(
        "SELECT p.id, p.media_path, o.id AS order_id, o.quantity FROM lab_product p JOIN lab_order o ON o.product_id = p.id"
      )).rows
      assert.deepEqual(rows, [{
        id: "product-lab", media_path: "imágenes/café con leche.png",
        order_id: "order-lab", quantity: 2,
      }])
      assert.ok(before.some((file) => file.path === rows[0].media_path))
      assert.ok(fs.existsSync(path.join(restoredMedia, rows[0].media_path)))
    } finally {
      await restored.end()
    }

    stopCluster(metadata)
    stopped = true
    saveEvidence(metadata, {
      suite: "backup-restore-lab", result: "passed", media: before,
      databaseRows: 2, archiveBytes: fs.statSync(archive).size,
      sqlGzipBytes: fs.statSync(sqlBackup).size, restoreDatabase: RESTORE_DATABASE,
      negativeCases: ["corrupt-gzip", "corrupt-tar", "missing-database", "missing-media", "non-empty-restore"],
    })
    readOwnedRunMarker(root, process.env.LOCALAPPDATA, identity.runId)
    fs.rmSync(root, { recursive: true })
    console.log(`Backup/restore local correcto: ${identity.runId}, 3 archivos, 2 filas, PostgreSQL detenido y raíz eliminada`)
  } catch (error) {
    if (metadata.postgresPid && !stopped) {
      stopCluster(metadata)
      stopped = true
    }
    saveEvidence(metadata, {
      suite: "backup-restore-lab", result: "failed",
      error: error instanceof Error ? error.message : String(error),
      cleanup: stopped ? "cluster stopped; directory retained" : "cluster status unknown",
    })
    throw error
  }
}

main().catch((error) => {
  console.error(`Laboratorio de restore falló: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
})
