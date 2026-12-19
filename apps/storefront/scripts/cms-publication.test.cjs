"use strict"
/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const ts = require("typescript")

function loadClient(payloads, options = {}) {
  const source = fs.readFileSync(path.join(__dirname, "../src/lib/cms/client.ts"), "utf8")
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  const publishableKey =
    "publishableKey" in options ? options.publishableKey : "test-key"
  const context = {
    exports,
    require(name) {
      if (name === "next/cache") return { cacheLife() {}, cacheTag() {} }
      if (name === "@/lib/medusa/config") return {
        MEDUSA_BACKEND_URL: "https://medusa.example",
        MEDUSA_PUBLISHABLE_API_KEY: publishableKey,
      }
      if (name === "@/lib/media/public-url") return {
        publicMediaUrl: (value) => value || "",
      }
      throw new Error(`Unexpected import: ${name}`)
    },
    fetch: async (url, init) => {
      if (options.fetch) return options.fetch(url, init)
      const resource = new URL(url).pathname
      if (!(resource in payloads)) return { ok: false, status: 404, json: async () => ({}) }
      return { ok: true, status: 200, json: async () => payloads[resource] }
    },
    URL, AbortController, setTimeout, clearTimeout,
    console: { warn() {} },
  }
  vm.runInNewContext(compiled, context)
  return exports
}

function loadEditorialPageModule({ getEditorialPage }) {
  const source = fs.readFileSync(
    path.join(__dirname, "../src/app/[locale]/paginas/[slug]/page.tsx"),
    "utf8",
  )
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText
  const exports = {}
  const calls = { notFound: 0, getEditorialPage: 0 }
  const cacheStore = new Map()
  const context = {
    exports,
    require(name) {
      if (name === "react") {
        return {
          cache(fn) {
            return (...args) => {
              const key = JSON.stringify(args)
              if (!cacheStore.has(key)) cacheStore.set(key, fn(...args))
              return cacheStore.get(key)
            }
          },
        }
      }
      if (name === "react/jsx-runtime") {
        return {
          jsx: (type, props) => ({ type, props }),
          jsxs: (type, props) => ({ type, props }),
          Fragment: "Fragment",
        }
      }
      if (name === "next/navigation") {
        return {
          notFound() {
            calls.notFound += 1
            const error = new Error("NEXT_NOT_FOUND")
            error.digest = "NEXT_NOT_FOUND"
            throw error
          },
        }
      }
      if (name === "@/lib/cms/client") {
        return {
          getEditorialPage: (...args) => {
            calls.getEditorialPage += 1
            return getEditorialPage(...args)
          },
        }
      }
      if (name === "@/lib/i18n") {
        return { isLocale: (value) => value === "es" || value === "en" }
      }
      throw new Error(`Unexpected import: ${name}`)
    },
    URL, AbortController, setTimeout, clearTimeout,
    console: { warn() {} },
  }
  vm.runInNewContext(compiled, context)
  return { exports, calls }
}

function loadEditorialPageErrorModule() {
  const source = fs.readFileSync(
    path.join(__dirname, "../src/app/[locale]/paginas/[slug]/error.tsx"),
    "utf8",
  )
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText
  const exports = {}
  const state = { effects: [] }
  const context = {
    exports,
    require(name) {
      if (name === "react") return {
        useEffect: (fn) => { state.effects.push(fn) },
        useRef: (value) => ({ current: value }),
      }
      if (name === "react/jsx-runtime") {
        return {
          jsx: (type, props) => ({ type, props }),
          jsxs: (type, props) => ({ type, props }),
          Fragment: "Fragment",
        }
      }
      if (name === "next/navigation") return { useParams: () => ({ locale: "es" }) }
      if (name === "@/lib/i18n") return {
        isLocale: (value) => value === "es" || value === "en",
        getDictionary: () => ({
          commerce: {
            unavailable: "No disponible",
            error: "No se pudo completar la operación.",
            retry: "Reintentar",
          },
        }),
      }
      throw new Error(`Unexpected import: ${name}`)
    },
    console: { error() {} },
  }
  vm.runInNewContext(compiled, context)
  return { exports, effects: state.effects }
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

test("getEditorialPage en español mapea todos los campos publicados", async () => {
  const result = await loadClient({
    "/store/jovy/content/pages/aviso-legal": {
      page: {
        slug: "aviso-legal",
        translations: {
          es: {
            title: "Aviso legal",
            excerpt: "Resumen legal",
            body: "Línea 1\nLínea 2",
          },
          en: { title: "Legal notice" },
        },
        seo: {
          es: {
            title: "Aviso legal SEO",
            description: "Descripción legal",
            image_file_id: "file_123",
          },
          en: {
            title: "Legal SEO",
            description: "Legal description",
            image_file_id: "file_en",
          },
        },
        published_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-02T00:00:00.000Z",
      },
    },
  }).getEditorialPage("aviso-legal", "es")
  assert.equal(result.status, "ok")
  assert.equal(result.page.slug, "aviso-legal")
  assert.equal(result.page.title, "Aviso legal")
  assert.equal(result.page.excerpt, "Resumen legal")
  assert.equal(result.page.body, "Línea 1\nLínea 2")
  assert.equal(result.page.seo.title, "Aviso legal SEO")
  assert.equal(result.page.seo.description, "Descripción legal")
  assert.equal(result.page.seo.imageFileId, "file_123")
  assert.equal(result.page.publishedAt, "2026-01-01T00:00:00.000Z")
  assert.equal(result.page.updatedAt, "2026-01-02T00:00:00.000Z")
})

test("getEditorialPage en inglés conserva title de en y cae a es en opcionales", async () => {
  const result = await loadClient({
    "/store/jovy/content/pages/aviso-legal": {
      page: {
        slug: "aviso-legal",
        translations: {
          es: { title: "Aviso legal", excerpt: "Resumen ES", body: "Cuerpo ES" },
          en: { title: "Legal notice" },
        },
        seo: null,
        published_at: null,
        updated_at: "2026-01-02T00:00:00.000Z",
      },
    },
  }).getEditorialPage("aviso-legal", "en")
  assert.equal(result.status, "ok")
  assert.equal(result.page.title, "Legal notice")
  assert.equal(result.page.excerpt, "Resumen ES")
  assert.equal(result.page.body, "Cuerpo ES")
  assert.equal(result.page.seo.title, null)
  assert.equal(result.page.seo.description, null)
  assert.equal(result.page.seo.imageFileId, null)
  assert.equal(result.page.publishedAt, null)

  const withEmptyStrings = await loadClient({
    "/store/jovy/content/pages/aviso-legal": {
      page: {
        slug: "aviso-legal",
        translations: {
          es: { title: "Aviso legal", excerpt: "Resumen ES", body: "Cuerpo ES" },
          en: { title: "Legal notice", excerpt: "", body: "" },
        },
        seo: {
          es: { title: "Aviso legal SEO", description: "Descripción ES", image_file_id: "file_es" },
          en: { title: "", description: "" },
        },
        published_at: null,
        updated_at: "2026-01-02T00:00:00.000Z",
      },
    },
  }).getEditorialPage("aviso-legal", "en")
  assert.equal(withEmptyStrings.status, "ok")
  assert.equal(withEmptyStrings.page.title, "Legal notice")
  assert.equal(withEmptyStrings.page.excerpt, "Resumen ES")
  assert.equal(withEmptyStrings.page.body, "Cuerpo ES")
  assert.equal(withEmptyStrings.page.seo.title, "Aviso legal SEO")
  assert.equal(withEmptyStrings.page.seo.description, "Descripción ES")
  assert.equal(withEmptyStrings.page.seo.imageFileId, "file_es")
})

test("getEditorialPage devuelve not-found cuando la API responde 404", async () => {
  const result = await loadClient({}, {
    fetch: async () => ({
      ok: false,
      status: 404,
      json: async () => ({ message: "Contenido no encontrado" }),
    }),
  }).getEditorialPage("aviso-legal", "es")
  assert.equal(result.status, "not-found")
})

test("getEditorialPage marca unavailable ante 500, timeout, JSON inválido o sin llave", async (t) => {
  await t.test("500", async () => {
    const result = await loadClient({}, {
      fetch: async () => ({ ok: false, status: 500, json: async () => ({}) }),
    }).getEditorialPage("aviso-legal", "es")
    assert.equal(result.status, "unavailable")
  })

  await t.test("timeout", async () => {
    const abortError = new Error("The operation was aborted")
    abortError.name = "AbortError"
    const result = await loadClient({}, {
      fetch: async () => { throw abortError },
    }).getEditorialPage("aviso-legal", "es")
    assert.equal(result.status, "unavailable")
  })

  await t.test("JSON inválido", async () => {
    const result = await loadClient({}, {
      fetch: async () => ({
        ok: true,
        status: 200,
        json: async () => { throw new SyntaxError("Unexpected token") },
      }),
    }).getEditorialPage("aviso-legal", "es")
    assert.equal(result.status, "unavailable")
  })

  await t.test("sin publishable key", async () => {
    let fetchCalls = 0
    const result = await loadClient({}, {
      publishableKey: "",
      fetch: async () => {
        fetchCalls += 1
        return { ok: true, status: 200, json: async () => ({}) }
      },
    }).getEditorialPage("aviso-legal", "es")
    assert.equal(result.status, "unavailable")
    assert.equal(fetchCalls, 0)
  })

  await t.test("200 sin page", async () => {
    const result = await loadClient({}, {
      fetch: async () => ({ ok: true, status: 200, json: async () => ({}) }),
    }).getEditorialPage("aviso-legal", "es")
    assert.equal(result.status, "unavailable")
  })

  await t.test("sin updated_at", async () => {
    const result = await loadClient({}, {
      fetch: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ page: { slug: "aviso-legal", translations: { es: { title: "Aviso legal" } } } }),
      }),
    }).getEditorialPage("aviso-legal", "es")
    assert.equal(result.status, "unavailable")
  })
})

test("getEditorialPage rechaza slugs inválidos sin consultar la API", async () => {
  let fetchCalls = 0
  const client = loadClient({}, {
    fetch: async () => {
      fetchCalls += 1
      return { ok: true, status: 200, json: async () => ({}) }
    },
  })
  for (const slug of ["../x", "Mayus", "", "a".repeat(121)]) {
    const result = await client.getEditorialPage(slug, "es")
    assert.equal(result.status, "not-found")
  }
  assert.equal(fetchCalls, 0)
})

test("la página de páginas corporativas cablea render, notFound y metadata", async () => {
  const params = (locale, slug) => Promise.resolve({ locale, slug })

  const unavailable = loadEditorialPageModule({
    getEditorialPage: async () => ({ status: "unavailable" }),
  })
  await assert.rejects(
    () => unavailable.exports.default({ params: params("es", "aviso-legal") }),
    /Editorial page unavailable/,
  )

  const missing = loadEditorialPageModule({
    getEditorialPage: async () => ({ status: "not-found" }),
  })
  await assert.rejects(
    () => missing.exports.default({ params: params("es", "aviso-legal") }),
    (error) => error.digest === "NEXT_NOT_FOUND",
  )
  assert.equal(missing.calls.notFound, 1)

  const okPage = {
    slug: "aviso-legal",
    title: "Aviso legal",
    excerpt: "Resumen",
    body: "Cuerpo",
    seo: {
      title: "Aviso legal | Jovy Candy",
      description: "Descripción SEO",
      imageFileId: "file_1",
    },
    publishedAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  }
  const published = loadEditorialPageModule({
    getEditorialPage: async () => ({ status: "ok", page: okPage }),
  })
  const metadata = await published.exports.generateMetadata({
    params: params("es", "aviso-legal"),
  })
  assert.equal(metadata.title, "Aviso legal | Jovy Candy")
  assert.equal(metadata.description, "Descripción SEO")
  assert.equal(metadata.alternates.canonical, "/es/paginas/aviso-legal")
  assert.equal(metadata.openGraph.title, "Aviso legal | Jovy Candy")
  assert.equal(metadata.openGraph.description, "Descripción SEO")
  assert.equal(metadata.openGraph.type, "article")
  assert.equal(metadata.openGraph.locale, "es_MX")
  assert.equal("images" in metadata.openGraph, false)

  const metadataEn = await published.exports.generateMetadata({
    params: params("en", "aviso-legal"),
  })
  assert.equal(metadataEn.openGraph.locale, "en_US")
  assert.equal(metadataEn.alternates.canonical, "/en/paginas/aviso-legal")

  const rendered = await published.exports.default({
    params: params("es", "aviso-legal"),
  })
  assert.equal(rendered.type, "main")
  // cache() deduplica por (slug, locale): metadata+render de "es" cuentan 1 y metadata de "en" suma 1.
  assert.equal(published.calls.getEditorialPage, 2)
})

test("error.tsx enfoca el título al montar, refleja semántica accesible y mantiene reset()", () => {
  const { exports: errorModule, effects } = loadEditorialPageErrorModule()
  let resetCalls = 0
  const error = Object.assign(new Error("Editorial page unavailable"), { digest: "next-error" })

  const tree = errorModule.default({
    error,
    reset: () => {
      resetCalls += 1
    },
  })
  assert.equal(tree.type, "main")
  assert.equal(tree.props.id, "contenido")
  const section = tree.props.children
  assert.equal(section.type, "section")
  assert.equal(section.props.role, undefined)
  assert.equal(section.props["aria-labelledby"], "editorial-error-title")
  const [heading, paragraph, button] = section.props.children
  assert.equal(heading.type, "h1")
  assert.equal(heading.props.id, "editorial-error-title")
  assert.equal(heading.props.tabIndex, -1)
  assert.equal(heading.props["aria-describedby"], "editorial-error-detail")
  assert.equal(heading.props.children, "No disponible")
  assert.equal(paragraph.type, "p")
  assert.equal(paragraph.props.id, "editorial-error-detail")
  assert.equal(paragraph.props.children, "No se pudo completar la operación.")
  assert.equal(button.type, "button")
  assert.equal(button.props.children, "Reintentar")

  let focused = 0
  heading.props.ref.current = {
    focus: () => {
      focused += 1
    },
  }
  for (const effect of effects) effect()
  assert.equal(focused, 1)

  button.props.onClick()
  assert.equal(resetCalls, 1)
})
