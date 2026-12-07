"use strict"
/* eslint-disable @typescript-eslint/no-require-imports */

const fs = require("node:fs")
const { spawn } = require("node:child_process")

function startLoggedProcess(command, args, options) {
  // El proceso padre bloquea su event loop con spawnSync durante Playwright.
  // Los hijos escriben directamente al archivo; un pipe sin lector se llena.
  const log = fs.openSync(options.logFile, "a")
  try {
    return spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      windowsHide: true,
      shell: options.shell ?? process.platform === "win32",
      stdio: ["ignore", log, log],
    })
  } finally {
    fs.closeSync(log)
  }
}

module.exports = { startLoggedProcess }
