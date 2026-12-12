import type { Metadata, Viewport } from "next"
import { Archivo_Narrow, Playfair_Display } from "next/font/google"
import { notFound } from "next/navigation"

import { ContactDialog } from "@/components/dialogs/contact-dialog"
import { LocationDialog } from "@/components/dialogs/location-dialog"
import { UpcomingEventsDialog } from "@/components/dialogs/upcoming-events-dialog"
import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { CartDrawer } from "@/features/commerce/cart-drawer"
import { CommerceProvider } from "@/features/commerce/cart-provider"
import { ToastProvider } from "@/features/commerce/toast-provider"
import { getHomeContent } from "@/lib/cms/client"
import { getDictionary, isLocale, locales, type Locale } from "@/lib/i18n"
import { SITE_URL } from "@/lib/site"

import "../globals.css"
import "@/styles/commerce/commerce.css"

type LocaleLayoutProps = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

const jovySans = Archivo_Narrow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jovy-sans",
  display: "swap",
})

const jovySerif = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-jovy-serif",
  display: "swap",
})

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fff5d4",
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  return {
    title: locale === "en" ? "Jovy Candy | Mexican candy" : "Jovy Candy | Dulces mexicanos",
    description:
      locale === "en"
        ? "Discover Jovy Candy's catalog of Mexican sweets, gummies, chamoy and more."
        : "Descubre el catálogo de dulces, gomitas, chamoy y productos Jovy Candy.",
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: `/${locale}`,
      languages: { es: "/es", en: "/en" },
    },
    openGraph: {
      title: locale === "en" ? "Jovy Candy | Mexican candy" : "Jovy Candy | Dulces mexicanos",
      description:
        locale === "en"
          ? "Discover Jovy Candy's catalog of Mexican sweets, gummies, chamoy and more."
          : "Descubre el catálogo de dulces, gomitas, chamoy y productos Jovy Candy.",
      locale: locale === "en" ? "en_US" : "es_MX",
      type: "website",
    },
  }
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  const dictionary = getDictionary(locale as Locale)
  // El layout solo usa `promo`; no debe consultar Novedades. Así se evita el
  // warning de un fetch que no se muestra en esta capa.
  const content = await getHomeContent(locale as Locale, false)

  return (
    <html lang={locale} className={`${jovySans.variable} ${jovySerif.variable}`} data-scroll-behavior="smooth">
      <body className="flex min-h-svh flex-col bg-[#fff5d4]">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[#0d3b6e] focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
        >
          {locale === "es" ? "Saltar al contenido" : "Skip to content"}
        </a>
        <ToastProvider closeLabel={locale === "es" ? "Cerrar notificación" : "Close notification"}>
          <CommerceProvider>
            <SiteHeader locale={locale as Locale} dictionary={dictionary} />
            <UpcomingEventsDialog banners={content.promo} dictionary={dictionary} />
            <div className="flex min-w-0 flex-1 flex-col">{children}</div>
            <SiteFooter locale={locale as Locale} dictionary={dictionary} />
            <ContactDialog locale={locale as Locale} dictionary={dictionary} />
            <LocationDialog locale={locale as Locale} dictionary={dictionary} />
            <CartDrawer locale={locale as Locale} dictionary={dictionary} />
          </CommerceProvider>
        </ToastProvider>
      </body>
    </html>
  )
}
