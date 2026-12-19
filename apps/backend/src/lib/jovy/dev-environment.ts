/**
 * Comprobaciones puras de higiene del entorno local.
 *
 * Se separan del script `bootstrap:check` para poder probarlas sin levantar
 * Medusa. No devuelven valores secretos: solo nombres de variables y motivos.
 */

export type SecretConfigurationInspection = {
  ok: boolean
  detail: string
  problems: string[]
}

const REQUIRED_SECRETS = ["JWT_SECRET", "COOKIE_SECRET"] as const
const OPTIONAL_SECRETS = ["JOVY_COMMERCE_SECRET", "AUTH_MFA_ENCRYPTION_KEY"] as const
const MIN_SECRET_LENGTH = 32
const MFA_KEY_LENGTH = 64

export function inspectSecretConfiguration(
  environment: NodeJS.ProcessEnv = process.env,
): SecretConfigurationInspection {
  const problems: string[] = []

  for (const variable of REQUIRED_SECRETS) {
    const value = environment[variable]?.trim()
    if (!value) {
      problems.push(`${variable} no está definida`)
    } else if (value.length < MIN_SECRET_LENGTH) {
      problems.push(`${variable} debe tener al menos ${MIN_SECRET_LENGTH} caracteres`)
    }
  }

  const jovyRevalidation = environment.JOVY_REVALIDATION_SECRET?.trim() ?? ""
  const storefrontRevalidation =
    environment.STOREFRONT_REVALIDATION_SECRET?.trim() ?? ""
  if (
    jovyRevalidation &&
    storefrontRevalidation &&
    jovyRevalidation !== storefrontRevalidation
  ) {
    problems.push(
      "JOVY_REVALIDATION_SECRET y STOREFRONT_REVALIDATION_SECRET deben coincidir",
    )
  }

  const demoMode = environment.JOVY_DEMO_MODE?.trim() === "true"
  if (demoMode) {
    for (const variable of ["JOVY_COMMERCE_SECRET", "JOVY_REVALIDATION_SECRET"] as const) {
      if (!environment[variable]?.trim()) {
        problems.push(`${variable} es obligatoria en modo demo`)
      }
    }
  }

  const entries: Array<{ variable: string; value: string }> = []
  for (const variable of [...REQUIRED_SECRETS, ...OPTIONAL_SECRETS] as const) {
    const value = environment[variable]?.trim()
    if (value) entries.push({ variable, value })
  }
  const revalidation = jovyRevalidation || storefrontRevalidation
  if (revalidation) {
    entries.push({ variable: "JOVY_REVALIDATION_SECRET", value: revalidation })
  }

  for (const entry of entries) {
    if (entry.variable === "AUTH_MFA_ENCRYPTION_KEY") {
      if (!new RegExp(`^[a-f0-9]{${MFA_KEY_LENGTH}}$`, "i").test(entry.value)) {
        problems.push(
          `AUTH_MFA_ENCRYPTION_KEY debe tener ${MFA_KEY_LENGTH} caracteres hexadecimales`,
        )
      }
    } else if (entry.value.length < MIN_SECRET_LENGTH) {
      problems.push(
        `${entry.variable} debe tener al menos ${MIN_SECRET_LENGTH} caracteres`,
      )
    }
  }

  for (let left = 0; left < entries.length; left += 1) {
    for (let right = left + 1; right < entries.length; right += 1) {
      if (entries[left].value === entries[right].value) {
        problems.push(
          `${entries[left].variable} y ${entries[right].variable} no pueden compartir el mismo valor`,
        )
      }
    }
  }

  return {
    ok: problems.length === 0,
    detail: problems.length
      ? problems.join("; ")
      : `${entries.length} secretos válidos y distintos`,
    problems,
  }
}
