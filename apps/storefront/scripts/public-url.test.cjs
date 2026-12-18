"use strict"
/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const ts = require("typescript")

const SOURCE = fs.readFileSync(path.join(__dirname, "../src/lib/media/public-url.ts"), "utf8")
const COMPILED = ts.transpileModule(SOURCE, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText

function loadPublicMediaUrl(env) {
  const exports = {}
  const context = {
    exports,
    module: { exports },
    require(name) {
      throw new Error(`Unexpected import: ${name}`)
    },
    process: { env },
    URL,
    console,
  }
  vm.runInNewContext(COMPILED, context)
  return exports.publicMediaUrl
}

test("desarrollo nativo resolviendo /static y /uploads contra el backend :9000", () => {
  const media = loadPublicMediaUrl({
    NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    NEXT_PUBLIC_MEDUSA_BACKEND_URL: "http://localhost:9000",
  })

  assert.equal(media("/static/a.png"), "http://localhost:9000/static/a.png")
  assert.equal(media("/uploads/video.mp4"), "http://localhost:9000/uploads/video.mp4")
  assert.equal(
    media("http://localhost:9000/static/a.png"),
    "http://localhost:9000/static/a.png",
  )
  assert.equal(
    media("http://backend:9000/static/a.png"),
    "http://localhost:9000/static/a.png",
  )
  assert.equal(
    media("http://localhost:9000/static/a.png?v=1"),
    "http://localhost:9000/static/a.png?v=1",
  )
})

test("desarrollo nativo prioriza MEDUSA_BACKEND_URL si es alcanzable", () => {
  const media = loadPublicMediaUrl({
    NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    MEDUSA_BACKEND_URL: "http://127.0.0.1:9000",
  })

  assert.equal(media("/static/a.png"), "http://127.0.0.1:9000/static/a.png")
})

test("nunca emite hostnames internos de Compose al navegador", () => {
  const media = loadPublicMediaUrl({
    NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    MEDUSA_BACKEND_URL: "http://backend:9000",
  })

  assert.equal(media("/static/a.png"), "/static/a.png")
  assert.equal(media("http://backend:9000/static/a.png"), "/static/a.png")
  assert.doesNotMatch(media("/static/a.png"), /backend:9000/)
  assert.doesNotMatch(media("http://backend:9000/static/a.png"), /backend:9000/)
})

test("demo con gateway mismo origen conserva rutas root-relative", () => {
  const media = loadPublicMediaUrl({
    SITE_URL: "http://10.110.110.19:8080",
    PUBLIC_MEDUSA_URL: "http://10.110.110.19:8080/",
  })

  assert.equal(media("/static/a.png"), "/static/a.png")
  assert.equal(
    media("http://10.110.110.19:8080/static/a.png"),
    "/static/a.png",
  )
  assert.equal(media("/uploads/video.mp4"), "/uploads/video.mp4")
})

test("staging publica medios bajo /api/medusa sin doble prefijo", () => {
  const media = loadPublicMediaUrl({
    SITE_URL: "https://jovy.example",
    PUBLIC_MEDUSA_URL: "https://jovy.example/api/medusa",
  })

  assert.equal(media("/static/a.png"), "/api/medusa/static/a.png")
  assert.equal(media("/uploads/video.mp4"), "/api/medusa/uploads/video.mp4")
  assert.equal(
    media("/api/medusa/static/a.png"),
    "/api/medusa/static/a.png",
  )
  assert.equal(
    media("https://jovy.example/static/a.png"),
    "/api/medusa/static/a.png",
  )
  assert.equal(
    media("https://jovy.example/api/medusa/static/a.png"),
    "/api/medusa/static/a.png",
  )
  assert.equal(
    media(media("/static/a.png")),
    "/api/medusa/static/a.png",
  )
})

test("medios CDN externos, protocol-relative y esquemas no HTTP se conservan", () => {
  const media = loadPublicMediaUrl({
    SITE_URL: "https://jovy.example",
    PUBLIC_MEDUSA_URL: "https://jovy.example/api/medusa",
  })

  assert.equal(
    media("https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee.png"),
    "https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee.png",
  )
  assert.equal(media("//cdn.example/a.png"), "//cdn.example/a.png")
  assert.equal(media("data:image/png;base64,AAAA"), "data:image/png;base64,AAAA")
  assert.equal(media("blob:https://jovy.example/abc"), "blob:https://jovy.example/abc")
})
