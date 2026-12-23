import {
  createMediaUrlPolicy,
  normalizeMediaUrlsInPayload,
  resolvePublicMediaUrl,
} from "../media-url"

const DEMO_ENV = {
  PUBLIC_MEDUSA_URL: "http://10.110.110.19:8080",
  PUBLIC_BASE_URL: "http://10.110.110.19:8080",
  PUBLIC_STOREFRONT_URL: "http://10.110.110.19:8080",
  FILE_BACKEND_URL: "http://10.110.110.19:8080/static",
}
const DEMO_POLICY = createMediaUrlPolicy(DEMO_ENV)

const STAGING_ENV = {
  PUBLIC_STOREFRONT_URL: "https://jovy.example",
  FILE_BACKEND_URL: "https://jovy.example/api/medusa/static",
}
const STAGING_POLICY = createMediaUrlPolicy(STAGING_ENV)

const STAGING_BACKEND_ONLY_ENV = {
  FILE_BACKEND_URL: "https://jovy.example/api/medusa/static",
}
const STAGING_BACKEND_ONLY_POLICY = createMediaUrlPolicy(STAGING_BACKEND_ONLY_ENV)

describe("createMediaUrlPolicy", () => {
  it("deriva basePath vacío para la demo con gateway en raíz", () => {
    expect(DEMO_POLICY.basePath).toBe("")
    expect(DEMO_POLICY.internalHosts.has("10.110.110.19")).toBe(true)
  })

  it("deriva basePath /api/medusa desde FILE_BACKEND_URL en staging", () => {
    expect(STAGING_POLICY.basePath).toBe("/api/medusa")
    expect(STAGING_POLICY.internalHosts.has("jovy.example")).toBe(true)
  })

  it("deriva /api/medusa cuando sólo existe FILE_BACKEND_URL", () => {
    expect(STAGING_BACKEND_ONLY_POLICY.basePath).toBe("/api/medusa")
    expect(
      resolvePublicMediaUrl(
        "/static/a.png",
        STAGING_BACKEND_ONLY_POLICY,
      ),
    ).toBe("/api/medusa/static/a.png")
    expect(
      resolvePublicMediaUrl(
        "/uploads/v.mp4",
        STAGING_BACKEND_ONLY_POLICY,
      ),
    ).toBe("/api/medusa/uploads/v.mp4")
  })
})

describe("resolvePublicMediaUrl", () => {
  it("convierte URLs absolutas con host LAN almacenado a root-relative", () => {
    expect(
      resolvePublicMediaUrl(
        "http://10.110.110.19:8080/static/1795708309588-jovy-rings.webp",
        DEMO_POLICY,
      ),
    ).toBe("/static/1795708309588-jovy-rings.webp")
  })

  it("convierte hosts internos de contenedor y loopback", () => {
    expect(resolvePublicMediaUrl("http://backend:9000/static/a.png", DEMO_POLICY)).toBe(
      "/static/a.png",
    )
    expect(resolvePublicMediaUrl("http://localhost:9000/uploads/b.jpg", DEMO_POLICY)).toBe(
      "/uploads/b.jpg",
    )
    expect(resolvePublicMediaUrl("http://127.0.0.1:8080/static/c.png", DEMO_POLICY)).toBe(
      "/static/c.png",
    )
    expect(resolvePublicMediaUrl("http://192.168.1.44:8080/static/d.png", DEMO_POLICY)).toBe(
      "/static/d.png",
    )
  })

  it("conserva rutas root-relative ya normalizadas y les añade el basePath", () => {
    expect(resolvePublicMediaUrl("/static/a.png", DEMO_POLICY)).toBe("/static/a.png")
    expect(resolvePublicMediaUrl("/static/a.png", STAGING_POLICY)).toBe(
      "/api/medusa/static/a.png",
    )
    expect(
      resolvePublicMediaUrl("/api/medusa/static/a.png", STAGING_POLICY),
    ).toBe("/api/medusa/static/a.png")
    expect(
      resolvePublicMediaUrl("/api/medusa/static/a.png", STAGING_BACKEND_ONLY_POLICY),
    ).toBe("/api/medusa/static/a.png")
    expect(
      resolvePublicMediaUrl(
        resolvePublicMediaUrl("/static/a.png", STAGING_POLICY),
        STAGING_POLICY,
      ),
    ).toBe("/api/medusa/static/a.png")
  })

  it("normaliza URLs absolutas del propio origen público en staging", () => {
    expect(
      resolvePublicMediaUrl(
        "https://jovy.example/api/medusa/static/a.png?v=1",
        STAGING_POLICY,
      ),
    ).toBe("/api/medusa/static/a.png?v=1")
  })

  it("no reescribe CDN externas, protocol-relative ni esquemas no HTTP", () => {
    expect(
      resolvePublicMediaUrl(
        "https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee.png",
        DEMO_POLICY,
      ),
    ).toBe("https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee.png")
    expect(resolvePublicMediaUrl("//cdn.example/a.png", DEMO_POLICY)).toBe(
      "//cdn.example/a.png",
    )
    expect(resolvePublicMediaUrl("data:image/png;base64,AAAA", DEMO_POLICY)).toBe(
      "data:image/png;base64,AAAA",
    )
    expect(resolvePublicMediaUrl("blob:http://localhost/x", DEMO_POLICY)).toBe(
      "blob:http://localhost/x",
    )
  })

  it("no convierte rutas internas que no sean de medios", () => {
    expect(resolvePublicMediaUrl("http://10.110.110.19:8080/es/catalogo", DEMO_POLICY)).toBe(
      "http://10.110.110.19:8080/es/catalogo",
    )
    expect(resolvePublicMediaUrl("/es/catalogo", STAGING_POLICY)).toBe("/es/catalogo")
    expect(resolvePublicMediaUrl("", DEMO_POLICY)).toBe("")
    expect(resolvePublicMediaUrl(null, DEMO_POLICY)).toBe("")
  })
})

describe("normalizeMediaUrlsInPayload", () => {
  it("normaliza thumbnail, imágenes y media_url anidadas", () => {
    const payload = {
      products: [
        {
          id: "prod_1",
          thumbnail: "http://10.110.110.19:8080/static/t.webp",
          images: [
            { id: "img_1", url: "http://10.110.110.19:8080/static/i1.webp" },
            {
              id: "img_2",
              url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee.png",
            },
          ],
          metadata: {
            card_hover_image: "http://10.110.110.19:8080/static/hover.webp",
            card_hover_video: "https://cdn.example/v.mp4",
          },
        },
      ],
      count: 1,
      nested: { items: [{ media_url: "/static/logo.png" }] },
    }

    expect(normalizeMediaUrlsInPayload(payload, DEMO_POLICY)).toEqual({
      products: [
        {
          id: "prod_1",
          thumbnail: "/static/t.webp",
          images: [
            { id: "img_1", url: "/static/i1.webp" },
            {
              id: "img_2",
              url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee.png",
            },
          ],
          metadata: {
            card_hover_image: "/static/hover.webp",
            card_hover_video: "https://cdn.example/v.mp4",
          },
        },
      ],
      count: 1,
      nested: { items: [{ media_url: "/static/logo.png" }] },
    })
  })

  it("mantiene la misma referencia cuando no hay cambios", () => {
    const payload = {
      products: [
        {
          id: "prod_1",
          thumbnail: "/static/t.webp",
          images: [{ url: "https://cdn.example/i.webp" }],
          title: "Producto",
        },
      ],
    }
    expect(normalizeMediaUrlsInPayload(payload, DEMO_POLICY)).toBe(payload)
  })

  it("preserva tipos no JSON dentro del payload", () => {
    const date = new Date("2026-12-16T00:00:00.000Z")
    const payload = { date, values: [1, true, null], text: "no-url" }
    const result = normalizeMediaUrlsInPayload(payload, DEMO_POLICY)
    expect(result.date).toBe(date)
    expect(result.values).toEqual([1, true, null])
    expect(result.text).toBe("no-url")
  })
})
