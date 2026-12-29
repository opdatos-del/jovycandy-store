"use client"

import { useState, type KeyboardEvent } from "react"

import { cx } from "@/components/ui/primitives"

import {
  PasswordFieldMessages,
  PasswordLabelRow,
  PasswordRevealButton,
} from "./password-field-parts"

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
      <PasswordLabelRow
        name={name}
        label={label}
        hint={hint}
        minLength={minLength}
        spanish={spanish}
      />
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
        <PasswordRevealButton
          visible={visible}
          spanish={spanish}
          onToggle={() => setVisible((current) => !current)}
        />
      </span>
      <PasswordFieldMessages
        name={name}
        spanish={spanish}
        hint={hint}
        error={error}
        capsLock={capsLock}
      />
    </span>
  )
}
