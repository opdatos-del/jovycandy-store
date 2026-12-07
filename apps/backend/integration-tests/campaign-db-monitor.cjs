"use strict"

// Observa el clúster efímero mientras Playwright bloquea el proceso padre.
// No registra texto SQL, credenciales ni datos de clientes.
const { Client } = require("@medusajs/framework/pg")

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 3_000,
})
let stopping = false
let timer
let sampleCount = 0

async function stop() {
  if (stopping) return
  stopping = true
  clearInterval(timer)
  await client.end().catch(() => undefined)
}

process.stdin.resume()
process.stdin.on("end", () => { void stop() })
process.on("SIGTERM", () => { void stop() })

async function sample() {
  if (stopping) return
  const result = await client.query(`
    SELECT pid, state, wait_event_type, wait_event,
           pg_blocking_pids(pid) AS blocked_by,
           EXTRACT(EPOCH FROM (clock_timestamp() - query_start))::integer AS query_age_seconds,
           EXTRACT(EPOCH FROM (clock_timestamp() - xact_start))::integer AS transaction_age_seconds
    FROM pg_stat_activity
    WHERE datname = current_database() AND pid <> pg_backend_pid()
      AND (state = 'active' OR state LIKE 'idle in transaction%')
    ORDER BY query_start NULLS LAST LIMIT 100
  `)
  const stalled = result.rows.filter((row) =>
    row.blocked_by.length || row.query_age_seconds >= 3 || row.transaction_age_seconds >= 3
  )
  sampleCount += 1
  if (sampleCount % 10 === 0) {
    process.stdout.write(`${JSON.stringify({ at: new Date().toISOString(), sampleCount, active: result.rows.length })}\n`)
  }
  if (stalled.length) {
    process.stdout.write(`${JSON.stringify({ at: new Date().toISOString(), sessions: stalled })}\n`)
  }
}

async function main() {
  await client.connect()
  await client.query("SET statement_timeout = 3000")
  timer = setInterval(() => {
    void sample().catch(() => {
      // El runner preserva logs y verifica cierre del monitor por separado.
    })
  }, 1_000)
}

main().catch(() => {
  process.stderr.write("No se pudo iniciar la observación de PostgreSQL efímero.\n")
  process.exitCode = 1
})
