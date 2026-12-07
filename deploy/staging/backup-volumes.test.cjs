"use strict"

const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")

function assertBackupVolumes(compose, backup) {
  assert.match(compose, /^name:\s*jovycandy-staging\s*$/m)
  const volumes = compose.split(/^volumes:\s*$/m)[1]
  assert.ok(volumes, "Falta declaración de volúmenes en Compose")
  const declared = [...volumes.matchAll(/^  ([\w-]+):\s*$/gm)].map((match) => match[1])
  const expected = ["media-data", "redis-data", "staging-data"]
  for (const name of expected) {
    assert.ok(declared.includes(name), `Falta volumen ${name} en Compose`)
    assert.match(compose, new RegExp(`- ${name}:/`, "m"))
  }
  const archived = [...backup.matchAll(/-v jovycandy-staging_([\w-]+):\/data\b/g)]
    .map((match) => match[1])
  assert.deepEqual(archived.sort(), expected.sort())
}

test("los respaldos usan todos los volúmenes de datos declarados por Compose", () => {
  const directory = __dirname
  const compose = fs.readFileSync(path.join(directory, "compose.yaml"), "utf8")
  const backup = fs.readFileSync(path.join(directory, "backup.sh"), "utf8")
  assertBackupVolumes(compose, backup)
  assert.throws(
    () => assertBackupVolumes(compose, backup.replace("jovycandy-staging_media-data", "jovycandy-staging_media")),
    assert.AssertionError,
  )
})
