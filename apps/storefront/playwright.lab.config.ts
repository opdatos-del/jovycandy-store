import { existsSync } from "node:fs"
import path from "node:path"
import { defineConfig } from "@playwright/test"

/**
 * E2E del laboratorio comercial ya levantado por `scripts/ux-lab.mjs`.
 *
 * No inicia servidores ni usa la base compartida: el runner entrega la
 * publishable key y la URL por entorno. `PLAYWRIGHT_BASE_URL` permite apuntar a
 * otro puerto sin editar el archivo.
 */
const braveCandidates = [
  process.env.PLAYWRIGHT_BROWSER_EXECUTABLE,
  "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
  "C:\\Program Files (x86)\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
  process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, "BraveSoftware", "Brave-Browser", "Application", "brave.exe")
    : undefined,
].filter((candidate): candidate is string => Boolean(candidate))

const executablePath = braveCandidates.find((candidate) => existsSync(candidate))

export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  retries: 0,
  workers: 1,
  fullyParallel: false,
  outputDir: ".test-results/lab-e2e",
  reporter: [["list"], ["html", { outputFolder: ".playwright-report/lab-e2e", open: "never" }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3100",
    browserName: "chromium",
    launchOptions: executablePath ? { executablePath } : undefined,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
})
