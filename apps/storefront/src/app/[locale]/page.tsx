import { AboutSection } from "@/components/home/about-section"
import { CasaJovy } from "@/components/home/casa-jovy"
import { CategoryExplorer } from "@/components/home/category-explorer"
import { Certifications } from "@/components/home/certifications"
import { EventsSection } from "@/components/home/events-section"
import { HeroPromo } from "@/components/home/hero-promo"
import { ScrollLogo } from "@/components/home/scroll-logo"
import { getHomeContentFresh } from "@/lib/cms/client"
import { getDictionary, isLocale, type Locale } from "@/lib/i18n"
import { notFound } from "next/navigation"

type HomePageProps = {
  params: Promise<{ locale: string }>
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  const dictionary = getDictionary(locale)
  const content = await getHomeContentFresh(locale)
  const products = content.products.filter((product) => Boolean(product.handle))
  const homeContent = { ...content, products }
  // Nunca sustituir productos públicos por el catálogo histórico.
  const fallbackProducts: typeof products = []

  return (
    <main id="contenido" tabIndex={-1} className="relative bg-[#fff5d4] selection:bg-[#0d3b6e] selection:text-white">
      <link rel="preload" as="image" href="/assets/marketing/frames/logo/frame-01.webp" fetchPriority="high" />
      <ScrollLogo banner={content.hint[0] ?? null} locale={locale as Locale} />
      <HeroPromo locale={locale} dictionary={dictionary} content={homeContent} />
      <EventsSection content={content} dictionary={dictionary} />
      <Certifications dictionary={dictionary} />
      <CategoryExplorer locale={locale} dictionary={dictionary} categories={content.categories} products={products} familyLogos={content.familyLogos} fallbackProducts={fallbackProducts} />
      <div aria-hidden="true" className="h-[clamp(1.25rem,3vw,2.5rem)] bg-white" />
      <CasaJovy dictionary={dictionary} gallery={content.gallery} />
      <AboutSection dictionary={dictionary} />
    </main>
  )
}

export const instant = false
