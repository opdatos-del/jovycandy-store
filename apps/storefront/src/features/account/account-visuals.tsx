import type { ReactNode } from "react"

import { ListIcon } from "@/components/icons"
import { HeartIcon } from "@/components/icons-animated"
import { cx } from "@/components/ui/primitives"
import type { Locale } from "@/lib/i18n"
import type { CustomerList } from "@/lib/medusa/customer"

export function initialsOf(firstName?: string | null, lastName?: string | null, email?: string | null) {
  const letters = [firstName, lastName]
    .map((part) => part?.trim().charAt(0))
    .filter((letter) => Boolean(letter))
    .join("")
  if (letters) return letters.slice(0, 2).toUpperCase()
  const fallback = email?.trim().charAt(0)
  return fallback ? fallback.toUpperCase() : "J"
}

/** Avatar de iniciales para identificar la cuenta sin depender de una foto. */
export function AccountAvatar({
  firstName,
  lastName,
  email,
  size = "md",
  className,
}: {
  firstName?: string | null
  lastName?: string | null
  email?: string | null
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const sizeClass = size === "lg" ? "h-16 w-16 text-xl" : size === "sm" ? "h-9 w-9 text-xs" : "h-14 w-14 text-lg"
  return (
    <span
      aria-hidden="true"
      className={cx(
        "account-avatar grid shrink-0 place-items-center rounded-full border border-jovy-teal/30 bg-jovy-teal-soft font-semibold tracking-wide text-jovy-ink",
        sizeClass,
        className,
      )}
    >
      {initialsOf(firstName, lastName, email)}
    </span>
  )
}

/** Cabecera de sección con icono para las tarjetas de cuenta. */
export function AccountSectionHeading({
  icon,
  title,
  description,
  as: Heading = "h3",
  action,
}: {
  icon?: ReactNode
  title: string
  description?: string
  as?: "h2" | "h3"
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {icon ? (
          <span
            aria-hidden="true"
            className="account-section-icon grid h-10 w-10 shrink-0 place-items-center rounded-full bg-jovy-teal-soft text-jovy-teal-deep"
          >
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <Heading className="account-section-title text-lg font-semibold tracking-tight text-jovy-ink">{title}</Heading>
          {description ? <p className="account-section-desc mt-0.5 text-sm leading-5 text-jovy-ink-soft">{description}</p> : null}
        </div>
      </div>
      {action}
    </div>
  )
}

/**
 * Portada de una lista construida con miniaturas reales del catálogo. Si la
 * lista está vacía muestra un estado decorativo para que la tarjeta no quede
 * como un hueco en blanco.
 */
export function ListCover({
  list,
  locale,
  variant = "card",
}: {
  list: CustomerList
  locale: Locale
  variant?: "card" | "hero" | "summary"
}) {
  const spanish = locale === "es"
  const isFavorites = list.id === "favorites"
  const thumbs = list.items.flatMap((item) => {
    const source = item.variant?.thumbnail
    return source ? [source] : []
  })
  const ratio =
    variant === "hero"
      ? "aspect-[16/9] sm:aspect-[16/10]"
      : variant === "summary"
        ? "aspect-[4/3]"
        : "aspect-[16/10]"

  if (!thumbs.length) {
    return (
      <div
        aria-hidden="true"
        className={cx(
          "account-list-cover account-list-cover--" + variant + " relative grid place-items-center overflow-hidden rounded-xl border border-dashed border-jovy-ink-line bg-jovy-cream",
          ratio,
        )}
      >
        <span className="pointer-events-none absolute -right-6 -top-10 h-24 w-24 rounded-full bg-jovy-teal-soft" />
        <span className="pointer-events-none absolute -bottom-10 -left-6 h-24 w-24 rounded-full bg-jovy-danger-soft" />
        <span className="relative grid justify-items-center gap-1.5 px-3 text-center">
          <span
            className={cx(
              "account-list-cover__icon grid h-11 w-11 place-items-center rounded-full bg-white shadow-jovy-card",
              isFavorites ? "text-jovy-berry" : "text-jovy-teal-deep",
            )}
          >
            {isFavorites ? <HeartIcon className="h-5 w-5" /> : <ListIcon className="h-5 w-5" />}
          </span>
          <span className="text-xs font-semibold text-jovy-ink-soft">
            {spanish
              ? isFavorites
                ? "Aún sin favoritos"
                : "Lista vacía"
              : isFavorites
                ? "No favorites yet"
                : "Empty list"}
          </span>
        </span>
      </div>
    )
  }

  const tiles = thumbs.slice(0, 4)
  const layout =
    tiles.length === 1
      ? "grid-cols-1 grid-rows-1"
      : tiles.length === 2
        ? "grid-cols-2 grid-rows-1"
        : "grid-cols-2 grid-rows-2"

  return (
    <div
      aria-hidden="true"
      className={cx(
        "account-list-cover account-list-cover--" + variant + " grid gap-1.5 overflow-hidden rounded-xl border border-jovy-ink-line bg-jovy-cream p-1.5",
        ratio,
        layout,
      )}
    >
      {tiles.map((src, index) => (
        <span
          key={`${src}-${index}`}
          className={cx(
            "grid min-h-0 place-items-center overflow-hidden rounded-lg bg-white",
            tiles.length === 3 && index === 0 ? "row-span-2" : "",
          )}
        >
          <img
            src={src}
            alt=""
            width={160}
            height={160}
            loading="lazy"
            className="h-full w-full object-contain p-1.5"
          />
        </span>
      ))}
    </div>
  )
}
