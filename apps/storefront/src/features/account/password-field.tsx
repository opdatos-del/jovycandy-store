"use client"

import { useState, type KeyboardEvent } from "react"

import { cx } from "@/components/ui/primitives"

/**
 * Campo de contraseña con revelado accesible y aviso de Bloq Mayús.
 *
 * No guarda la contraseña en estado global ni en almacenamiento del navegador;
 * solo mantiene el valor del formulario controlado por `AuthScreen`.
 */
export function PasswordField({
  label,
  name,
  value,
  onChange,
  autoComplete,
  hint,
  error,
  minLength,
  spanish,
}: {
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  hint?: string
  error?: string
  minLength?: number
  spanish: boolean
}) {
  const [visible, setVisible] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const describedBy = [capsLock ? `${name}-caps` : null, error ? `${name}-error` : null, hint ? `${name}-hint` : null]
    .filter(Boolean)
    .join(" ") || undefined

  const syncCapsLock = (event: KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(event.getModifierState?.("CapsLock") === true)
  }

  return (
    <span className="grid gap-1.5">
      <span className="flex items-baseline justify-between gap-2 text-sm font-semibold text-jovy-ink">
        <label htmlFor={name}>{label}</label>
        {!hint ? (
          <span className="text-xs font-normal text-jovy-ink-soft">
            {minLength ? (spanish ? `Mínimo ${minLength}` : `Min ${minLength}`) : null}
          </span>
        ) : null}
      </span>
      <span className="relative block">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={syncCapsLock}
          onKeyUp={syncCapsLock}
          onBlur={() => setCapsLock(false)}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={128}
          required
          spellCheck={false}
          autoCapitalize="none"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cx(
            "jovy-input min-h-12 w-full rounded-xl border bg-white py-3 pl-3.5 pr-14 text-base text-stone-900 outline-none transition",
            "placeholder:text-stone-400 focus:border-jovy-teal-deep focus:ring-2 focus:ring-jovy-teal-deep/25",
            error ? "border-jovy-danger" : "border-jovy-ink-line",
          )}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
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
      </span>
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
    </span>
  )
}
