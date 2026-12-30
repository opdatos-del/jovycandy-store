import { cacheLife, cacheTag } from "next/cache"

import type { Locale } from "@/lib/i18n"
import {
  MEDUSA_BACKEND_URL as BACKEND,
  MEDUSA_PUBLISHABLE_API_KEY as PUBLISHABLE_KEY,
} from "@/lib/medusa/config"
import { publicMediaUrl } from "@/lib/media/public-url"

const REQUEST_TIMEOUT_MS = 4_000

export type CmsCategory = {
  key: string
  name: string
  description: string | null
  image: string | null
  /** Isotipo técnico local; no sustituye la imagen editorial del CMS. */
  logo?: string | null
  hoverImage: string | null
  accent: string
  active: boolean
  comingSoon: boolean
  interactionLocked: boolean
  /** Categoría comercial nativa de Medusa; la tarjeta solo aporta presentación. */
  medusaCategoryId?: string | null
}

export type CmsProduct = {
  id: string
  productId: string | null
  title: string
  handle: string | null
  thumbnail: string | null
  commercialMode: "SELLABLE" | "CATALOG_ONLY"
  gramaje: string | null
  certifications: string[]
  isNew: boolean
  categoryKeys: string[]
  family: { id: string; slug: string; name: string; cardPreset?: string | null } | null
}

export type CmsEvent = {
  id: string
  title: string
  description: string | null
  image: string | null
  video: string | null
  startsAt: string | null
}

export type CmsGalleryItem = {
  id: string
  title: string
  description: string | null
  image: string
}

type CmsLaunch = {
  id: string
  productId: string | null
  handle: string | null
  title: string
  description: string | null
  image: string | null
}

export type CmsBanner = {
  id: string
  title: string
  description: string | null
  alt: string
  ctaLabel: string | null
  ctaUrl: string | null
  image: string | null
  autoOpen: boolean
  frequency: "every" | "session" | "daily" | "once"
  rotationSeconds: number
}

type CmsAnnouncement = {
  es: string
  en: string
}

type CmsEditorialPage = {
  slug: string
  title: string
  excerpt: string | null
  body: string | null
  seo: { title: string | null; description: string | null; imageFileId: string | null }
  publishedAt: string | null
  updatedAt: string
}

export type EditorialPageResult =
  | { status: "ok"; page: CmsEditorialPage }
  | { status: "not-found" }
  | { status: "unavailable" }

export type CmsFamilyLogo = {
  id: string
  name: string
  image: string
  familyIds: string[]
  familySlugs: string[]
}

export type HomeContent = {
  hero: {
    id: string
    title: string
    description: string | null
    ctaLabel: string | null
    ctaUrl: string | null
    image: string | null
    backgroundColor: string | null
  } | null
  promo: CmsBanner[]
  hint: CmsBanner[]
  categories: CmsCategory[]
  products: CmsProduct[]
  familyLogos: CmsFamilyLogo[]
  productsAvailable: boolean
  events: CmsEvent[]
  gallery: CmsGalleryItem[]
  launches: CmsLaunch[]
  launchesBackgroundColor: string | null
  announcement: CmsAnnouncement | null
}

type RawCategory = {
  key: string
  name: string
  description?: string | null
  active?: boolean
  coming_soon?: boolean
  interaction_locked?: boolean
  image_url?: string | null
  medusa_category_id?: string | null
}

type RawProduct = {
  id: string
  commercial_mode?: string | null
  gramaje?: string | null
  certifications?: string[] | null
  is_new?: boolean | null
  category_keys?: string[] | null
  product?: {
    id?: string
    title?: string
    handle?: string
    thumbnail?: string | null
  } | null
  family?: { id?: string; slug?: string; name?: string; card_preset?: string | null } | null
}

type RawBanner = {
  id: string
  translations?: Record<string, { title?: string; alt?: string; description?: string; cta_label?: string }>
  media_url?: string | null
  cta_url?: string | null
  auto_open?: boolean | null
  frequency?: string | null
  rotation_seconds?: number | null
}

type RawEvent = {
  id: string
  title?: string
  title_en?: string | null
  description?: string | null
  media_url?: string | null
  media_type?: string | null
  image_url?: string | null
  video_url?: string | null
  starts_at?: string | null
}

type RawGalleryItem = {
  id: string
  title?: string
  description?: string | null
  media_url?: string
}

type RawBrandLogo = {
  id: string
  name?: string
  media_url?: string | null
  family_ids?: string[]
  family_slugs?: string[]
}

type RawEditorialPageTranslation = {
  title?: string | null
  excerpt?: string | null
  body?: string | null
}

type RawEditorialPageSeo = {
  title?: string | null
  description?: string | null
  image_file_id?: string | null
}

type RawEditorialPage = {
  slug?: string | null
  translations?: Partial<Record<Locale, RawEditorialPageTranslation>> | null
  seo?: Partial<Record<Locale, RawEditorialPageSeo>> | null
  published_at?: string | null
  updated_at?: string | null
}

type RawEditorialPageResponse = {
  page?: RawEditorialPage | null
}

type JsonResult<T> =
  | { status: "ok"; data: T }
  | { status: "not-found" }
  | { status: "unavailable" }

const EDITORIAL_PAGE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const EDITORIAL_PAGE_SLUG_MAX_LENGTH = 120

async function jovyGet<T>(path: string): Promise<T | null> {
  if (!PUBLISHABLE_KEY) return null

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(`${BACKEND}${path}`, {
      headers: {
        "x-publishable-api-key": PUBLISHABLE_KEY,
        accept: "application/json",
      },
      signal: controller.signal,
    })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

async function jovyFetchJson<T>(path: string): Promise<JsonResult<T>> {
  if (!PUBLISHABLE_KEY) return { status: "unavailable" }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(`${BACKEND}${path}`, {
      headers: {
        "x-publishable-api-key": PUBLISHABLE_KEY,
        accept: "application/json",
      },
      signal: controller.signal,
    })
    if (response.status === 404) return { status: "not-found" }
    if (!response.ok) return { status: "unavailable" }
    return { status: "ok", data: (await response.json()) as T }
  } catch {
    return { status: "unavailable" }
  } finally {
    clearTimeout(timeout)
  }
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null
}

function validEditorialSlug(slug: string): boolean {
  if (slug.length > EDITORIAL_PAGE_SLUG_MAX_LENGTH) return false
  return EDITORIAL_PAGE_SLUG_PATTERN.test(slug)
}

function pickTranslationText(
  localized: RawEditorialPageTranslation | null | undefined,
  fallback: RawEditorialPageTranslation | null | undefined,
  key: "title" | "excerpt" | "body",
): string | null {
  return asText(localized?.[key]) ?? asText(fallback?.[key])
}

function pickSeoText(
  localized: RawEditorialPageSeo | null | undefined,
  fallback: RawEditorialPageSeo | null | undefined,
  key: "title" | "description" | "image_file_id",
): string | null {
  return asText(localized?.[key]) ?? asText(fallback?.[key])
}

function editorialPageFrom(
  raw: RawEditorialPage,
  slug: string,
  locale: Locale,
): EditorialPageResult {
  const localized = raw.translations?.[locale] ?? null
  const fallback = raw.translations?.es ?? null
  const title = pickTranslationText(localized, fallback, "title")
  if (!title) return { status: "unavailable" }

  const updatedAt = asText(raw.updated_at)
  if (!updatedAt) return { status: "unavailable" }

  const seoLocalized = raw.seo?.[locale] ?? null
  const seoFallback = raw.seo?.es ?? null

  return {
    status: "ok",
    page: {
      slug: asText(raw.slug) || slug,
      title,
      excerpt: pickTranslationText(localized, fallback, "excerpt"),
      body: pickTranslationText(localized, fallback, "body"),
      seo: {
        title: pickSeoText(seoLocalized, seoFallback, "title"),
        description: pickSeoText(seoLocalized, seoFallback, "description"),
        imageFileId: pickSeoText(seoLocalized, seoFallback, "image_file_id"),
      },
      publishedAt: asText(raw.published_at),
      updatedAt,
    },
  }
}

export async function getEditorialPage(
  slug: string,
  locale: Locale,
): Promise<EditorialPageResult> {
  if (!validEditorialSlug(slug)) {
    return { status: "not-found" }
  }

  const result = await jovyFetchJson<RawEditorialPageResponse>(
    `/store/jovy/content/pages/${encodeURIComponent(slug)}`,
  )
  if (result.status !== "ok") return result

  const raw = result.data?.page
  if (!raw) return { status: "unavailable" }

  return editorialPageFrom(raw, slug, locale)
}

/** Fallback visual recuperado del sitio oficial mientras el CMS no tenga contenido real. */
const FALLBACK_CATEGORIES: CmsCategory[] = [
  {
    key: "sazonador",
    name: "Sazonadores",
    description: "Sazonadores Jovy.",
    image: "/assets/brand/isotypes/isotipos-n-01.webp",
    hoverImage: "/assets/catalog/backgrounds/category-cards/sazonador/hover.webp",
    accent: "#FFE400",
    active: true,
    comingSoon: true,
    interactionLocked: true,
  },
  {
    key: "chamoy",
    name: "Grenetina Chamoy",
    description: "Gomitas de grenetina con chamoy.",
    image: "/assets/brand/isotypes/isotipo-chamoy.webp",
    hoverImage: "/assets/catalog/backgrounds/category-cards/chamoy/hover.webp",
    accent: "#E51B41",
    active: true,
    comingSoon: false,
    interactionLocked: false,
  },
  {
    key: "gomitas_almidon",
    name: "Almidón Chamoy",
    description: "Gomitas de almidón con chamoy.",
    image: "/assets/brand/isotypes/isotipos-n-05.webp",
    hoverImage: "/assets/catalog/backgrounds/category-cards/gomitas-almidon/hover.webp",
    accent: "#EC681C",
    active: true,
    comingSoon: false,
    interactionLocked: false,
  },
  {
    key: "dulces_paletas",
    name: "Caramelos y Paletas",
    description: "Caramelos y paletas Jovy.",
    image: "/assets/brand/isotypes/isotipos-n-04.webp",
    hoverImage: "/assets/catalog/backgrounds/category-cards/dulces-paletas/hover.webp",
    accent: "#16A1DC",
    active: true,
    comingSoon: true,
    interactionLocked: true,
  },
  {
    key: "pinatero",
    name: "Piñateros",
    description: "Piñateros y mezclas surtidas.",
    image: "/assets/brand/isotypes/isotipos-n-03.webp",
    hoverImage: "/assets/catalog/backgrounds/category-cards/pinatero/hover.webp",
    accent: "#CB87B9",
    active: true,
    comingSoon: false,
    interactionLocked: false,
  },
  {
    key: "gomitas_grenetina",
    name: "Gomitas Grenetina",
    description: "Gomitas de grenetina.",
    image: "/assets/brand/isotypes/isotipo-gomitas-grenetina.webp",
    hoverImage: "/assets/catalog/backgrounds/category-cards/gomitas-grenetina/hover.webp",
    accent: "#FABD05",
    active: true,
    comingSoon: false,
    interactionLocked: false,
  },
]

function normalizeProductFamily(raw: RawProduct): CmsProduct["family"] {
  const family = raw.family
  if (!family?.name) return null
  return {
    id: family.id ?? family.slug ?? "",
    slug: family.slug ?? "",
    name: family.name,
    cardPreset: family.card_preset ?? null,
  }
}

function normalizeProduct(raw: RawProduct): CmsProduct | null {
  const product = raw.product
  if (!product?.title) return null
  return {
    id: raw.id,
    productId: product.id ?? null,
    title: product.title,
    handle: product.handle ?? null,
    thumbnail: publicMediaUrl(product.thumbnail) || null,
    commercialMode: raw.commercial_mode === "SELLABLE" ? "SELLABLE" : "CATALOG_ONLY",
    gramaje: raw.gramaje ?? null,
    certifications: Array.isArray(raw.certifications) ? raw.certifications : [],
    isNew: Boolean(raw.is_new),
    categoryKeys: Array.isArray(raw.category_keys) ? raw.category_keys : [],
    family: normalizeProductFamily(raw),
  }
}

const BANNER_FREQUENCIES = ["every", "session", "daily", "once"] as const
type BannerFrequency = (typeof BANNER_FREQUENCIES)[number]

function isBannerFrequency(value: unknown): value is BannerFrequency {
  return typeof value === "string" && (BANNER_FREQUENCIES as readonly string[]).includes(value)
}

function bannerTranslation(raw: RawBanner, locale: Locale) {
  return raw.translations?.[locale] ?? raw.translations?.es ?? {}
}

function normalizeBanner(raw: RawBanner, locale: Locale): CmsBanner {
  const translation = bannerTranslation(raw, locale)
  return {
    id: raw.id,
    title: translation.title ?? "",
    description: translation.description ?? null,
    alt: translation.alt ?? translation.title ?? "",
    ctaLabel: translation.cta_label ?? null,
    ctaUrl: raw.cta_url ?? null,
    image: mediaUrl(raw.media_url) || null,
    autoOpen: Boolean(raw.auto_open),
    frequency: isBannerFrequency(raw.frequency) ? raw.frequency : "every",
    rotationSeconds: typeof raw.rotation_seconds === "number" ? raw.rotation_seconds : 8,
  }
}

export async function getHomeContent(
  locale: Locale,
  includeEvents = true,
): Promise<HomeContent> {
  "use cache"
  cacheLife("minutes")
  cacheTag("jovy-content")

  return loadHomeContent(locale, includeEvents)
}

/**
 * Lectura sin la caché de contenido. Se usa solo cuando una ruta concreta no
 * encuentra un producto recién publicado: evita un 404 falso mientras el TTL
 * de `jovy-content` sigue vigente, sin renunciar a la caché en el resto de
 * navegaciones.
 */
export async function getHomeContentFresh(
  locale: Locale,
  includeEvents = true,
): Promise<HomeContent> {
  return loadHomeContent(locale, includeEvents)
}

type RawHero = {
  id: string
  translations?: Record<string, { title?: string; description?: string; cta_label?: string }>
  media_url?: string | null
  cta_url?: string | null
  background_color?: string | null
}

type RawLaunch = {
  id: string
  product_id?: string | null
  title?: string | null
  description?: string | null
  image_url?: string | null
}

type AnnouncementSettings = {
  corporate_message_es?: string | null
  corporate_message_en?: string | null
}

function heroTranslation(rawHero: RawHero, locale: Locale) {
  return rawHero.translations?.[locale] ?? rawHero.translations?.es
}

function normalizeHero(payload: { hero_items?: RawHero[] } | null, locale: Locale): HomeContent["hero"] {
  const rawHero = payload?.hero_items?.[0]
  if (!rawHero) return null
  const translation = heroTranslation(rawHero, locale)
  return {
    id: rawHero.id,
    title: translation?.title ?? "",
    description: translation?.description ?? null,
    ctaLabel: translation?.cta_label ?? null,
    ctaUrl: rawHero.cta_url ?? null,
    image: mediaUrl(rawHero.media_url) || null,
    backgroundColor: rawHero.background_color ?? null,
  }
}

function normalizeCategory(item: RawCategory): CmsCategory {
  const fallback = FALLBACK_CATEGORIES.find((category) => category.key === item.key)
  return {
    key: item.key,
    name: item.name,
    description: item.description ?? null,
    image: mediaUrl(item.image_url) || null,
    logo: fallback?.image ?? null,
    hoverImage: fallback?.hoverImage ?? null,
    accent: fallback?.accent ?? "#00AFAA",
    active: item.active !== false,
    comingSoon: Boolean(item.coming_soon),
    interactionLocked: Boolean(item.interaction_locked),
    medusaCategoryId: item.medusa_category_id ?? null,
  }
}

function normalizeCategories(categories: RawCategory[] | undefined): CmsCategory[] {
  return (categories ?? [])
    .filter((item) => item.key && item.name)
    .map(normalizeCategory)
}

function normalizeProducts(products: RawProduct[] | undefined): CmsProduct[] {
  return (products ?? [])
    .map(normalizeProduct)
    .filter((product): product is CmsProduct => Boolean(product))
}

function normalizeEvent(event: RawEvent, locale: Locale): CmsEvent {
  return {
    id: event.id,
    title: (locale === "en" ? event.title_en : null) || event.title || "Jovy",
    description: event.description ?? null,
    image: mediaUrl(event.image_url ?? (event.media_type !== "video" ? event.media_url : null)) || null,
    video: mediaUrl(event.video_url ?? (event.media_type === "video" ? event.media_url : null)) || null,
    startsAt: event.starts_at ?? null,
  }
}

function normalizeEvents(events: RawEvent[] | undefined, locale: Locale): CmsEvent[] {
  return (events ?? [])
    .filter((event) => event.id)
    .map((event) => normalizeEvent(event, locale))
}

function normalizeGalleryItem(item: RawGalleryItem): CmsGalleryItem {
  return {
    id: item.id,
    title: item.title ?? "Casa Jovy",
    description: item.description ?? null,
    image: mediaUrl(item.media_url),
  }
}

function normalizeGallery(items: RawGalleryItem[] | undefined): CmsGalleryItem[] {
  return (items ?? [])
    .filter((item) => item.media_url)
    .map(normalizeGalleryItem)
}

function normalizeBrandLogo(logo: RawBrandLogo): CmsFamilyLogo {
  return {
    id: logo.id,
    name: logo.name ?? "",
    image: mediaUrl(logo.media_url),
    familyIds: Array.isArray(logo.family_ids) ? logo.family_ids.filter(Boolean) : [],
    familySlugs: Array.isArray(logo.family_slugs) ? logo.family_slugs.filter(Boolean) : [],
  }
}

function normalizeLogos(logos: RawBrandLogo[] | undefined): CmsFamilyLogo[] {
  return (logos ?? [])
    .map(normalizeBrandLogo)
    .filter((logo) => Boolean(logo.image))
}

function normalizeBanners(banners: RawBanner[] | undefined, locale: Locale): CmsBanner[] {
  return (banners ?? [])
    .map((banner) => normalizeBanner(banner, locale))
    .filter((banner) => banner.image)
}

function normalizeLaunch(launch: RawLaunch, products: CmsProduct[]): CmsLaunch[] {
  const product = launch.product_id
    ? products.find((item) => item.productId === launch.product_id)
    : null
  if (launch.product_id && (!product || product.commercialMode !== "SELLABLE")) return []
  return [{
    id: launch.id,
    productId: launch.product_id ?? null,
    handle: product?.handle ?? null,
    title: launch.title || product?.title || "",
    description: launch.description ?? null,
    image: mediaUrl(launch.image_url) || null,
  }]
}

function normalizeLaunches(launches: RawLaunch[] | undefined, products: CmsProduct[]): CmsLaunch[] {
  return (launches ?? []).flatMap((launch) => normalizeLaunch(launch, products))
}

function normalizeAnnouncement(settings: AnnouncementSettings | undefined): CmsAnnouncement | null {
  if (!settings) return null
  return {
    es: settings.corporate_message_es ?? "",
    en: settings.corporate_message_en ?? "",
  }
}

async function loadHomeContent(locale: Locale, includeEvents = true): Promise<HomeContent> {
  const [heroPayload, promoPayload, hintPayload, categoriesPayload, productsPayload, eventsPayload, galleryPayload, announcementPayload, launchesPayload, logosPayload] =
    await Promise.all([
      jovyGet<{ hero_items?: RawHero[] }>("/store/jovy/marketing/hero"),
      jovyGet<{ banners?: RawBanner[] }>("/store/jovy/marketing/banners/promo"),
      jovyGet<{ banners?: RawBanner[] }>("/store/jovy/marketing/banners/hint"),
      jovyGet<{ categories?: RawCategory[] }>("/store/jovy/catalogue/categories"),
      jovyGet<{ products?: RawProduct[] }>("/store/jovy/products"),
      includeEvents ? jovyGet<{ events?: RawEvent[] }>("/store/jovy/events") : Promise.resolve(null),
      jovyGet<{ items?: RawGalleryItem[] }>("/store/jovy/brand/gallery"),
      jovyGet<{ settings?: AnnouncementSettings }>("/store/jovy/announcements/settings"),
      jovyGet<{ settings?: { background_color?: string | null }; launches?: RawLaunch[] }>("/store/jovy/launches"),
      jovyGet<{ logos?: RawBrandLogo[] }>("/store/jovy/brand/logos"),
    ])

  const products = normalizeProducts(productsPayload?.products)
  // Novedades es una sección opcional: si el fetch falla, la UI muestra su
  // estado vacío intencional. No se registra un warning de ejecución ni se
  // inventan eventos de respaldo.

  return {
    hero: normalizeHero(heroPayload, locale),
    promo: normalizeBanners(promoPayload?.banners, locale),
    hint: normalizeBanners(hintPayload?.banners, locale),
    categories: normalizeCategories(categoriesPayload?.categories),
    products,
    familyLogos: normalizeLogos(logosPayload?.logos),
    productsAvailable: productsPayload !== null,
    events: normalizeEvents(eventsPayload?.events, locale),
    gallery: normalizeGallery(galleryPayload?.items),
    launches: normalizeLaunches(launchesPayload?.launches, products),
    launchesBackgroundColor: launchesPayload?.settings?.background_color ?? null,
    announcement: normalizeAnnouncement(announcementPayload?.settings),
  }
}

export function mediaUrl(value: string | null | undefined) {
  if (!value) return ""
  // La política central devuelve rutas root-relative cuando storefront y
  // backend comparten gateway, y absolutas en desarrollo nativo o CDN externa.
  return publicMediaUrl(value)
}

