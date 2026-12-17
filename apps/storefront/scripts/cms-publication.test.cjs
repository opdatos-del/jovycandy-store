"use strict"
/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const ts = require("typescript")

function loadClient(payloads) {
  const source = fs.readFileSync(path.join(__dirname, "../src/lib/cms/client.ts"), "utf8")
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  const context = {
    exports,
    require(name) {
      if (name === "next/cache") return { cacheLife() {}, cacheTag() {} }
      if (name === "@/lib/medusa/config") return {
        MEDUSA_BACKEND_URL: "https://medusa.example",
        MEDUSA_PUBLISHABLE_API_KEY: "test-key",
      }
      if (name === "@/lib/media/public-url") return {
        publicMediaUrl: (value) => value || "",
      }
      throw new Error(`Unexpected import: ${name}`)
    },
    fetch: async (url) => {
      const resource = new URL(url).pathname
      if (!(resource in payloads)) return { ok: false }
      return { ok: true, json: async () => payloads[resource] }
    },
    URL, AbortController, setTimeout, clearTimeout,
    console: { warn() {} },
  }
  vm.runInNewContext(compiled, context)
  return exports
}

test("respeta galería y eventos vacíos incluso si la API falla", async () => {
  for (const payloads of [
    {},
    { "/store/jovy/brand/gallery": { items: [] }, "/store/jovy/events": { events: [] } },
  ]) {
    const content = await loadClient(payloads).getHomeContentFresh("es")
    assert.equal(content.gallery.length, 0)
    assert.equal(content.events.length, 0)
  }
})

test("separa anuncios publicados por posición y respeta listas vacías", async () => {
  const content = await loadClient({
    "/store/jovy/marketing/banners/promo": { banners: [
      { id: "modal", media_url: "/uploads/modal.webp", translations: { es: { title: "Modal" } }, auto_open: true },
    ] },
    "/store/jovy/marketing/banners/hint": { banners: [
      { id: "logo", media_url: "/uploads/logo.png", translations: { es: { title: "Logo" } } },
    ] },
  }).getHomeContentFresh("es")
  assert.equal(content.promo[0].id, "modal")
  // `client.ts` delega la resolución en `publicMediaUrl`; aquí se sustituye
  // por identidad, así que la ruta interna se conserva tal cual.
  assert.equal(content.promo[0].image, "/uploads/modal.webp")
  assert.equal(content.hint[0].id, "logo")
  assert.equal(content.hint[0].image, "/uploads/logo.png")
  const empty = await loadClient({}).getHomeContentFresh("es")
  assert.equal(empty.promo.length, 0)
  assert.equal(empty.hint.length, 0)
})

test("conserva una imagen CMS, su orden y eventos de vídeo", async () => {
  const content = await loadClient({
    "/store/jovy/brand/gallery": { items: [{ id: "1", title: "Demo", media_url: "/uploads/a.webp" }] },
    "/store/jovy/events": { events: [{ id: "event", title: "Evento", title_en: "Event", media_type: "video", media_url: "/uploads/a.mp4" }] },
  }).getHomeContentFresh("en")
  assert.equal(content.gallery.length, 1)
  assert.equal(content.gallery[0].title, "Demo")
  assert.equal(content.gallery[0].image, "/uploads/a.webp")
  assert.equal(content.events[0].title, "Event")
  assert.equal(content.events[0].image, null)
  assert.equal(content.events[0].video, "/uploads/a.mp4")
})

test("un GIF publicado conserva su URL de imagen y no se trata como vídeo", async () => {
  const content = await loadClient({
    "/store/jovy/events": { events: [{ id: "gif", title: "Animación", media_type: "gif", media_url: "/uploads/test.gif" }] },
  }).getHomeContentFresh("es")
  assert.equal(content.events[0].image, "/uploads/test.gif")
  assert.equal(content.events[0].video, null)
})

test("conserva el orden de hasta cuatro imágenes recibidas del CMS", async () => {
  const items = ["d", "b", "c", "a"].map((id) => ({
    id, title: id, media_url: `/uploads/${id}.webp`,
  }))
  const content = await loadClient({
    "/store/jovy/brand/gallery": { items },
  }).getHomeContentFresh("es")
  assert.equal(Array.from(content.gallery, (item) => item.id).join(","), "d,b,c,a")
})

test("solo muestra lanzamientos vinculados a productos públicos o sin producto", async () => {
  const content = await loadClient({
    "/store/jovy/products": { products: [
      { id: "e1", product: { id: "p1", title: "Visible", handle: "visible" }, commercial_mode: "SELLABLE" },
    ] },
    "/store/jovy/launches": { launches: [
      { id: "l1", product_id: "p1", image_url: "/uploads/1.webp" },
      { id: "l2", product_id: "restricted", image_url: "/uploads/2.webp" },
      { id: "l3", product_id: null, title: "Editorial", image_url: "/uploads/3.webp" },
    ] },
  }).getHomeContentFresh("es")
  assert.equal(Array.from(content.launches, (item) => item.id).join(","), "l1,l3")
  assert.equal(content.launches[0].handle, "visible")
  assert.equal(content.launches[0].image, "/uploads/1.webp")
})

test("respeta categorías del CMS sin reponer categorías o imágenes históricas", async () => {
  const content = await loadClient({
    "/store/jovy/catalogue/categories": { categories: [
      { key: "chamoy", name: "Nuevo nombre", image_url: "/uploads/new.webp", active: true },
      { key: "sazonador", name: "Próxima", image_url: null, active: false, coming_soon: true },
    ] },
  }).getHomeContentFresh("es")
  assert.equal(Array.from(content.categories, (category) => category.key).join(","), "chamoy,sazonador")
  assert.equal(content.categories[0].image, "/uploads/new.webp")
  assert.equal(content.categories[0].logo, "/assets/brand/isotypes/isotipo-chamoy.webp")
  assert.equal(content.categories[1].image, null)
  assert.equal(content.categories[1].comingSoon, true)
})
