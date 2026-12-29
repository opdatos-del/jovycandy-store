"use client"

export function PasswordLabelRow({
  name,
  label,
  hint,
  minLength,
  spanish,
}: {
  name: string
  label: string
  hint?: string
  minLength?: number
  spanish: boolean
}) {
  return (
    <span className="flex items-baseline justify-between gap-2 text-sm font-semibold text-jovy-ink">
      <label htmlFor={name}>{label}</label>
      {!hint ? (
        <span className="text-xs font-normal text-jovy-ink-soft">
          {minLength ? (spanish ? `Mínimo ${minLength}` : `Min ${minLength}`) : null}
        </span>
      ) : null}
    </span>
  )
}

export function PasswordRevealButton({
  visible,
  spanish,
  onToggle,
}: {
  visible: boolean
  spanish: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible
        ? (spanish ? "Ocultar contraseña" : "Hide password")
        : (spanish ? "Mostrar contraseña" : "Show password")}
      aria-pressed={visible}
      className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-jovy-ink-soft transition hover:text-jovy-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jovy-teal-deep focus-visible:ring-inset"
    >
      {visible ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 3l18 18" />
          <path d="M10.6 10.7a2 2 0 0 0 2.8 2.8" />
          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 9 4.5 9 7a10.6 10.6 0 0 1-2.3 3.6M6.3 6.4C4.2 8 3 10.2 3 12c0 2.5 4 7 9 7 1.4 0 2.7-.4 3.8-1" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7Z" />
          <circle cx="12" cy="12" r="2.6" />
        </svg>
      )}
    </button>
  )
}

export function PasswordFieldMessages({
  name,
  spanish,
  hint,
  error,
  capsLock,
}: {
  name: string
  spanish: boolean
  hint?: string
  error?: string
  capsLock: boolean
}) {
  return (
    <>
      {capsLock ? (
        <span id={`${name}-caps`} role="status" className="text-xs font-medium text-amber-800">
          {spanish ? "Bloq Mayús está activado." : "Caps Lock is on."}
        </span>
      ) : null}
      {hint ? <span id={`${name}-hint`} className="text-xs leading-5 text-jovy-ink-soft">{hint}</span> : null}
      {error ? (
        <span id={`${name}-error`} role="alert" className="text-xs font-medium text-jovy-danger">
          {error}
        </span>
      ) : null}
    </>
  )
}
