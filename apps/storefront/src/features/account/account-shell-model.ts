import type { Dictionary, Locale } from "@/lib/i18n"
import { safeNextPath } from "@/lib/security/safe-next-path"

export type AuthMode = "login" | "register"

export type AuthFields = {
  email: string
  password: string
  first_name: string
  last_name: string
}

export type AuthFieldErrors = Partial<Record<keyof AuthFields, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function emptyAuth(): AuthFields {
  return { email: "", password: "", first_name: "", last_name: "" }
}

export function currentNextPath(locale: Locale) {
  if (typeof window === "undefined") return null
  return safeNextPath(new URLSearchParams(window.location.search).get("next"), locale)
}

export function validateAuthFields(
  auth: AuthFields,
  mode: AuthMode,
  spanish: boolean,
): AuthFieldErrors {
  const next: AuthFieldErrors = {}
  if (mode === "register") {
    if (!auth.first_name.trim()) next.first_name = spanish ? "Escribe tu nombre." : "Enter your first name."
    if (!auth.last_name.trim()) next.last_name = spanish ? "Escribe tus apellidos." : "Enter your last name."
  }
  if (!EMAIL_PATTERN.test(auth.email.trim())) {
    next.email = spanish ? "Escribe un correo válido." : "Enter a valid email."
  }
  if (auth.password.length < 8) {
    next.password = spanish ? "La contraseña debe tener al menos 8 caracteres." : "Password must be at least 8 characters."
  }
  return next
}

export function accountNavLabels(dictionary: Dictionary, spanish: boolean) {
  return {
    dashboard: spanish ? "Resumen" : "Overview",
    orders: dictionary.account.orders,
    lists: spanish ? "Mis listas" : "My lists",
    addresses: dictionary.account.addresses,
    profile: dictionary.account.profile,
    notices: spanish ? "Notificaciones" : "Notifications",
  }
}
