import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"

import { getEditorialPage } from "@/lib/cms/client"
import { isLocale, type Locale } from "@/lib/i18n"

type EditorialPageProps = {
  params: Promise<{ locale: string; slug: string }>
}

/**
 * La lectura no se persiste entre peticiones: una despublicación no debe
 * quedar expuesta. `cache()` de React solo comparte el resultado entre
 * `generateMetadata` y el render de la misma solicitud.
 */
const loadEditorialPage = cache((slug: string, locale: Locale) =>
  getEditorialPage(slug, locale),
)

export async function generateMetadata({
  params,
}: EditorialPageProps): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return { title: "Jovy Candy" }
  const result = await loadEditorialPage(slug, locale)
  if (result.status !== "ok") return { title: "Jovy Candy" }

  const { page } = result
  const baseTitle = page.seo.title ?? page.title
  const title = baseTitle.endsWith(" | Jovy Candy")
    ? baseTitle
    : `${baseTitle} | Jovy Candy`
  const description = page.seo.description ?? page.excerpt ?? undefined

  return {
    title,
    description,
    alternates: { canonical: `/${locale}/paginas/${slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      locale: locale === "es" ? "es_MX" : "en_US",
    },
  }
}

export default async function EditorialPage({ params }: EditorialPageProps) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const result = await loadEditorialPage(slug, locale)
  if (result.status === "not-found") notFound()
  if (result.status === "unavailable") {
    throw new Error("Editorial page unavailable")
  }

  const { page } = result

  return (
    <main id="contenido" tabIndex={-1} className="bg-jovy-cream pb-20 pt-28 sm:pt-32">
      <article className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight text-jovy-ink sm:text-4xl">
          {page.title}
        </h1>
        {page.excerpt ? (
          <p className="mt-4 text-base leading-7 text-jovy-ink-soft">{page.excerpt}</p>
        ) : null}
        {page.body ? (
          <div className="mt-8 whitespace-pre-line text-base leading-7 text-jovy-ink">
            {page.body}
          </div>
        ) : null}
      </article>
    </main>
  )
}

export const instant = false
