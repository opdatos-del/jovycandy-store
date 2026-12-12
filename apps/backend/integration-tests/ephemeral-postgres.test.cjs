"use strict"

const assert = require("node:assert/strict")
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")
const test = require("node:test")
const {
  CI_SERVICE_DATABASE_MARKER,
  CI_SERVICE_MARKER,
  assertRunRoot,
  createRunDirectory,
  createRunIdentity,
  getRunRoot,
  redactSecrets,
  validateCiServiceEnvironment,
} = require("./ephemeral-postgres.cjs")
const {
  assertNoResidualDatabases,
  assertSingleIntegrationSuite,
  createPassword,
  parseTestCommand,
} = require("./run-ephemeral-postgres.cjs")

test("valida el servicio PostgreSQL de CI con la contraseña dedicada", () => {
  const base = {
    TEST_TYPE: "integration:http",
    [CI_SERVICE_MARKER]: "1",
    [CI_SERVICE_DATABASE_MARKER]: "medusa_ci_http",
    CI: "true",
    DB_HOST: "localhost",
    DB_PORT: "5432",
    DB_USERNAME: "postgres",
    DB_PASSWORD: "postgres_ci_password",
    DATABASE_URL: "postgres://postgres:postgres_ci_password@localhost:5432/medusa_ci_http",
  }
  assert.doesNotThrow(() => validateCiServiceEnvironment(base, { platform: "linux" }))
  assert.throws(() => validateCiServiceEnvironment({
    ...base,
    DB_PASSWORD: "postgres",
    DATABASE_URL: "postgres://postgres:postgres@localhost:5432/medusa_ci_http",
  }, { platform: "linux" }))
})

test("crea un directorio nuevo y nunca reutiliza una ejecución anterior", (t) => {
  const localAppData = fs.mkdtempSync(path.join(os.tmpdir(), "jovycandy-it-run-"))
  t.after(() => fs.rmSync(localAppData, { recursive: true, force: true }))

  const { runId } = createRunIdentity("3c0c0c0c-1111-4aaa-8bbb-222222222222")
  const root = createRunDirectory(localAppData, runId)
  assert.equal(root, getRunRoot(localAppData, runId))
  assert.doesNotThrow(() => assertRunRoot(root, localAppData, runId))
  assert.throws(() => createRunDirectory(localAppData, runId))
  assert.throws(() => assertRunRoot(path.join(localAppData, "outside"), localAppData, runId))
})

test("falla si el runner deja cualquier base no predeterminada", () => {
  assert.doesNotThrow(() => assertNoResidualDatabases([]))
  assert.throws(() => assertNoResidualDatabases(["medusa-jovy-http-contacts-rate-limit"]))
})

test("exige un comando explícito y no expone secretos al registrar fallos", () => {
  assert.deepEqual(parseTestCommand(["--", "pnpm.cmd", "exec", "jest"]), ["pnpm.cmd", "exec", "jest"])
  assert.throws(() => parseTestCommand([]))
  assert.equal(
    assertSingleIntegrationSuite([
      "node",
      "./node_modules/jest/bin/jest.js",
      "integration-tests/http/contacts-rate-limit.spec.ts",
      "--runInBand",
    ]),
    "integration-tests/http/contacts-rate-limit.spec.ts",
  )
  assert.equal(
    assertSingleIntegrationSuite([
      "node",
      "./node_modules/jest/bin/jest.js",
      "src/modules/jovy-catalogue/__tests__/catalogue.integration.test.ts",
    ]),
    "src/modules/jovy-catalogue/__tests__/catalogue.integration.test.ts",
  )
  assert.throws(() => assertSingleIntegrationSuite(["node", "./node_modules/jest/bin/jest.js"]))
  assert.throws(() =>
    assertSingleIntegrationSuite([
      "node",
      "integration-tests/http/contacts-rate-limit.spec.ts",
      "integration-tests/http/legacy-import.spec.ts",
    ]),
  )

  const password = createPassword()
  assert.match(password, /^[A-Za-z0-9_-]+$/)
  assert.ok(password.length >= 40)
  assert.equal(
    redactSecrets("postgres://runner:super-secret@localhost:45678/postgres DB_PASSWORD=super-secret"),
    "postgres://runner:<redacted>@localhost:45678/postgres DB_PASSWORD=<redacted>",
  )
})
