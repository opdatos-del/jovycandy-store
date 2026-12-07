"use strict"
/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require("node:assert/strict")
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")
const { spawnSync } = require("node:child_process")
const { once } = require("node:events")
const test = require("node:test")
const { startLoggedProcess } = require("./campaign-logged-process.cjs")

test("logs grandes no bloquean hijo mientras padre ejecuta comando síncrono", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "jovy-logged-process-"))
  const logFile = path.join(root, "service.log")
  const marker = path.join(root, "done")
  let child
  try {
    const script = [
      "const fs = require('node:fs');",
      "process.stdout.write('x'.repeat(1024 * 1024));",
      "process.stderr.write('y'.repeat(1024 * 1024));",
      "fs.writeFileSync(process.argv[1], 'done');",
    ].join("")
    child = startLoggedProcess(process.execPath, ["-e", script, marker], {
      cwd: root,
      env: process.env,
      logFile,
      shell: false,
    })
    const finished = once(child, "exit")
    // Simula el spawnSync de Playwright; el event loop del padre no puede drenar pipes.
    const blocker = spawnSync(process.execPath, ["-e", [
      "const fs = require('node:fs');",
      "const deadline = Date.now() + 5000;",
      "while (!fs.existsSync(process.argv[1]) && Date.now() < deadline) {",
      "  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);",
      "}",
      "if (!fs.existsSync(process.argv[1])) process.exit(1);",
    ].join(""), marker], {
      timeout: 10_000,
      windowsHide: true,
    })
    assert.equal(blocker.status, 0, blocker.stderr?.toString())
    const [code] = await finished
    assert.equal(code, 0)
    assert.equal(fs.readFileSync(marker, "utf8"), "done")
    assert.ok(fs.statSync(logFile).size >= 2 * 1024 * 1024)
  } finally {
    if (child && child.exitCode === null) {
      const stopped = once(child, "exit")
      child.kill()
      await stopped
    }
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test("dos servicios mantienen respuestas concurrentes con padre bloqueado y logs abundantes", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "jovy-logged-services-"))
  const services = []
  try {
    const script = [
      "const fs = require('node:fs');",
      "const http = require('node:http');",
      "const server = http.createServer((_req, res) => {",
      "  process.stdout.write('x'.repeat(1024 * 1024), () => {",
      "    process.stderr.write('y'.repeat(1024 * 1024), () => res.end('ok'));",
      "  });",
      "});",
      "server.listen(0, '127.0.0.1', () =>",
      "  fs.writeFileSync(process.argv[1], String(server.address().port)));",
    ].join("")
    for (const name of ["backend", "storefront"]) {
      const logFile = path.join(root, `${name}.log`)
      const ready = path.join(root, `${name}.port`)
      const child = startLoggedProcess(process.execPath, ["-e", script, ready], {
        cwd: root,
        env: process.env,
        logFile,
        shell: false,
      })
      services.push({ child, logFile, ready })
    }

    const probe = [
      "const fs = require('node:fs');",
      "const ports = process.argv.slice(1);",
      "const deadline = Date.now() + 5000;",
      "while (ports.some((file) => !fs.existsSync(file)) && Date.now() < deadline) {",
      "  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);",
      "}",
      "if (ports.some((file) => !fs.existsSync(file))) process.exit(1);",
      "Promise.all(ports.flatMap((file) => Array.from({ length: 3 }, async () => {",
      "  const port = fs.readFileSync(file, 'utf8');",
      "  const response = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(5000) });",
      "  if (response.status !== 200 || await response.text() !== 'ok') throw Error('HTTP failed');",
      "}))).catch(() => { process.exitCode = 1; });",
    ].join("")
    const result = spawnSync(process.execPath, ["-e", probe, ...services.map(({ ready }) => ready)], {
      timeout: 15_000,
      windowsHide: true,
    })
    assert.equal(result.status, 0, result.stderr?.toString())
    for (const { logFile } of services) {
      assert.ok(fs.statSync(logFile).size >= 6 * 1024 * 1024)
    }
  } finally {
    for (const { child } of services) {
      if (child.exitCode === null) {
        const stopped = once(child, "exit")
        child.kill()
        await stopped
      }
    }
    fs.rmSync(root, { recursive: true, force: true })
  }
})
