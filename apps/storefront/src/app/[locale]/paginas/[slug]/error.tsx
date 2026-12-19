"use client"

import { useParams } from "next/navigation"

import { getDictionary, isLocale, type Locale } from "@/lib/i18n"

type EditorialPageErrorProps = {
  error: Error & { digest?: string }
  reset: () => void
}

export default function EditorialPageError({ reset }: EditorialPageErrorProps) {
  const params = useParams<{ locale?: string }>()
  const locale: Locale = params?.locale && isLocale(params.locale) ? params.locale : "es"
  const dictionary = getDictionary(locale)

  return (
    <main id="contenido" tabIndex={-1} className="bg-jovy-cream pb-20 pt-28 sm:pt-32">
      <section role="alert" className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight text-jovy-ink sm:text-4xl">
          {dictionary.commerce.unavailable}
        </h1>
        <p className="mt-4 text-base leading-7 text-jovy-ink-soft">{dictionary.commerce.error}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-full bg-jovy-ink px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jovy-ink motion-reduce:transition-none"
        >
          {dictionary.commerce.retry}
        </button>
      </section>
    </main>
  )
}
