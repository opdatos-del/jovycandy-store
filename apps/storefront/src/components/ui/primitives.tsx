import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react"

/**
 * Primitivas visuales del comercio. No sustituyen al sistema del sitio:
 * concentran las decisiones repetidas (color, radio, foco, error) para que el
 * checkout y la cuenta compartan el mismo lenguaje sin valores sueltos.
 */

export function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ")
}

const baseButton =
  "jovy-button inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep " +
  "focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"

const buttonVariants = {
  primary: "bg-jovy-ink text-white hover:bg-jovy-ink/90",
  secondary: "border border-jovy-ink-line bg-white text-jovy-ink hover:bg-jovy-sand",
  ghost: "text-jovy-ink hover:bg-jovy-ink/5",
  danger: "border border-jovy-danger/30 bg-white text-jovy-danger hover:bg-jovy-danger-soft",
  inverse: "border border-white/25 bg-white/10 text-white hover:bg-white/20",
} as const

const buttonSizes = {
  sm: "min-h-10 px-4 text-sm",
  md: "min-h-12 px-6 text-[0.9375rem]",
  lg: "min-h-13 px-7 text-base",
} as const

export type ButtonVariant = keyof typeof buttonVariants

export function buttonClass(variant: ButtonVariant = "primary", size: keyof typeof buttonSizes = "md") {
  return cx(baseButton, `jovy-button--${variant} jovy-button--${size}`, buttonVariants[variant], buttonSizes[size])
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: keyof typeof buttonSizes
}) {
  return <button type={type} className={cx(buttonClass(variant, size), className)} {...props} />
}

export function Card({
  children,
  className,
  as: Tag = "section",
}: {
  children: ReactNode
  className?: string
  as?: "section" | "div" | "article" | "aside"
}) {
  return (
    <Tag className={cx("jovy-card p-5 sm:p-6", className)}>
      {children}
    </Tag>
  )
}

export function SectionTitle({
  children,
  as: Tag = "h2",
  className,
}: {
  children: ReactNode
  as?: "h1" | "h2" | "h3"
  className?: string
}) {
  return (
    <Tag className={cx("jovy-section-title text-lg font-semibold tracking-tight text-jovy-ink", className)}>
      {children}
    </Tag>
  )
}

type FieldChrome = {
  label: string
  name: string
  error?: string
  hint?: string
  optional?: boolean
  optionalLabel?: string
}

function describedBy(name: string, error?: string, hint?: string) {
  return [error ? `${name}-error` : null, hint ? `${name}-hint` : null].filter(Boolean).join(" ") || undefined
}

function FieldLabel({ label, name, optional, optionalLabel }: Pick<FieldChrome, "label" | "name" | "optional" | "optionalLabel">) {
  return (
    <span className="flex items-baseline justify-between gap-2 text-sm font-semibold text-jovy-ink">
      <label htmlFor={name}>{label}</label>
      {optional ? <span className="text-xs font-normal text-jovy-ink-soft">{optionalLabel ?? "Opcional"}</span> : null}
    </span>
  )
}

function FieldMessages({ name, error, hint }: Pick<FieldChrome, "name" | "error" | "hint">) {
  return (
    <>
      {hint ? <span id={`${name}-hint`} className="text-xs leading-5 text-jovy-ink-soft">{hint}</span> : null}
      {error ? (
        <span id={`${name}-error`} role="alert" className="text-xs font-medium text-jovy-danger">
          {error}
        </span>
      ) : null}
    </>
  )
}

const inputClass =
  "jovy-input min-h-12 w-full rounded-xl border bg-white px-3.5 text-base text-stone-900 outline-none transition " +
  "placeholder:text-stone-400 focus:border-jovy-teal-deep focus:ring-2 focus:ring-jovy-teal-deep/25"

export function TextField({
  label,
  name,
  error,
  hint,
  optional,
  optionalLabel,
  className,
  ...props
}: FieldChrome & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className="grid gap-1.5">
      <FieldLabel label={label} name={name} optional={optional} optionalLabel={optionalLabel} />
      <input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, error, hint)}
        className={cx(inputClass, error ? "border-jovy-danger" : "border-jovy-ink-line", className)}
        {...props}
      />
      <FieldMessages name={name} error={error} hint={hint} />
    </span>
  )
}

export function SelectField({
  label,
  name,
  error,
  hint,
  optional,
  optionalLabel,
  className,
  children,
  ...props
}: FieldChrome & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="grid gap-1.5">
      <FieldLabel label={label} name={name} optional={optional} optionalLabel={optionalLabel} />
      <select
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, error, hint)}
        className={cx(inputClass, error ? "border-jovy-danger" : "border-jovy-ink-line", className)}
        {...props}
      >
        {children}
      </select>
      <FieldMessages name={name} error={error} hint={hint} />
    </span>
  )
}

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "success" | "error" | "warning"
  title?: string
  children?: ReactNode
  className?: string
}) {
  const tones = {
    info: "border-jovy-ink-line bg-white text-jovy-ink-soft",
    success: "border-jovy-teal/40 bg-jovy-teal-soft text-jovy-teal-deep",
    error: "border-jovy-danger/30 bg-jovy-danger-soft text-jovy-danger",
    warning: "border-amber-300 bg-amber-50 text-amber-900",
  } as const
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("jovy-alert jovy-alert--" + tone + " rounded-xl border px-4 py-3 text-sm leading-6", tones[tone], className)}>
      {title ? <p className="font-semibold">{title}</p> : null}
      {children}
    </div>
  )
}

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode
  tone?: "neutral" | "success" | "warning" | "danger" | "info"
}) {
  const tones = {
    neutral: "border-jovy-ink-line bg-white text-jovy-ink-soft",
    success: "border-jovy-teal/40 bg-jovy-teal-soft text-jovy-teal-deep",
    warning: "border-amber-300 bg-amber-50 text-amber-900",
    danger: "border-jovy-danger/30 bg-jovy-danger-soft text-jovy-danger",
    info: "border-jovy-ink/20 bg-jovy-ink/5 text-jovy-ink",
  } as const
  return (
    <span className={cx("jovy-badge inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold", tones[tone])}>
      {children}
    </span>
  )
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  titleAs: Title = "p",
}: {
  title: string
  description: string
  action?: ReactNode
  icon?: ReactNode
  titleAs?: "p" | "h1" | "h2"
}) {
  return (
    <div className="jovy-empty grid justify-items-center gap-3 rounded-jovy border border-dashed border-jovy-ink-line bg-jovy-sand px-6 py-12 text-center">
      {icon ? (
        <span aria-hidden="true" className="jovy-empty__icon grid h-14 w-14 place-items-center rounded-full bg-jovy-teal-soft text-jovy-teal-deep">
          {icon}
        </span>
      ) : null}
      <Title className="jovy-empty__title text-lg font-semibold text-jovy-ink">{title}</Title>
      <p className="jovy-empty__desc max-w-md text-sm leading-6 text-jovy-ink-soft">{description}</p>
      {action}
    </div>
  )
}

/**
 * Preferencia binaria estilizada como interruptor. El control real sigue
 * siendo un checkbox nativo (visible para teclado y lector de pantalla) y el
 * guardado se confirma con una acción explícita, nunca al cambiar el valor.
 */
export function ToggleSwitch({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <label
      className={cx(
        "jovy-switch flex items-start justify-between gap-4 rounded-jovy border border-jovy-ink-line bg-white p-4 transition-colors",
        disabled ? "opacity-70" : "cursor-pointer hover:border-jovy-teal/50",
      )}
    >
      <span className="grid min-w-0 gap-1">
        <span className="text-sm font-semibold text-jovy-ink">{label}</span>
        {description ? <span className="text-xs leading-5 text-jovy-ink-soft">{description}</span> : null}
      </span>
      <span className="relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center">
        <input
          type="checkbox"
          role="switch"
          className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none h-7 w-12 rounded-full bg-stone-400 transition-colors peer-checked:bg-jovy-teal-deep peer-focus-visible:ring-2 peer-focus-visible:ring-jovy-teal-deep peer-focus-visible:ring-offset-2 peer-disabled:opacity-50"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5"
        />
      </span>
    </label>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("account-skeleton block rounded-xl bg-jovy-ink/5 motion-safe:animate-pulse", className)}
    />
  )
}

export function LoadingBlock({ label }: { label: string }) {
  return (
    <div role="status" className="grid gap-3">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  )
}
