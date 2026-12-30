import { MedusaError } from "@medusajs/framework/utils"

import type { RuntimeConfiguration } from "./runtime-configuration"

type PreflightLevel = "error" | "warning"

export type PreflightIssue = {
  level: PreflightLevel
  variable: string
  message: string
}

const PLACEHOLDER_PATTERN =
  /(replace|generate|change[-_ ]?me|supersecret|placeholder|example|ci-|demo-only|change-this|jovy-local)/i

const PUBLIC_SECRET_VALUES = new Set([
  "demo-only-jwt-secret-change-before-sharing-32b",
  "demo-only-cookie-secret-change-before-sharing-32b",
  "demo-only-commerce-secret-change-me-32b",
  "demo-only-revalidation-secret-change-me-32b",
  "change-this-demo-jwt-secret-before-sharing-32b",
  "change-this-demo-cookie-secret-before-sharing-32b",
  "change-this-demo-commerce-secret-before-sharing",
  "change-this-demo-revalidation-secret-before-sharing",
  "jovy-local-commerce-dev-secret",
  "jovy_demo_local_password",
  "jovy-demo-admin-2026",
  "GENERATE_A_UNIQUE_LOCAL_SECRET",
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  "ci-build-only-jwt-secret",
  "ci-build-only-cookie-secret",
  "ci-integration-jwt-secret",
  "ci-integration-cookie-secret",
])

const MIN_SECRET_LENGTH = 32
const MFA_KEY_LENGTH = 64
const CORS_VARIABLES = ["STORE_CORS", "ADMIN_CORS", "AUTH_CORS"] as const

function isPublicSecret(value: string) {
  return PUBLIC_SECRET_VALUES.has(value) || isPlaceholder(value)
}

/**
 * El build puede omitir el preflight porque usa valores de compilación. El
 * runtime no: `MEDUSA_BUILD=true` no debe ser una puerta trasera.
 */
export function isBuildCommand(
  environment: NodeJS.ProcessEnv = process.env,
  argv: readonly string[] = process.argv,
) {
  return environment.npm_lifecycle_event?.trim() === "build" || argv.includes("build")
}

function issue(
  level: PreflightLevel,
  variable: string,
  message: string,
): PreflightIssue {
  return { level, variable, message }
}

function parseUrl(_variable: string, raw: string): URL | null {
  try {
    return new URL(raw)
  } catch {
    return null
  }
}

function isPlaceholder(value: string): boolean {
  return (
    PLACEHOLDER_PATTERN.test(value) ||
    /^(.)\1+$/.test(value) ||
    /^0+$/.test(value)
  )
}

function isLoopback(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase()

  return (
    host === "localhost" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.startsWith("127.")
  )
}

function validateDatabase(
  environment: NodeJS.ProcessEnv,
  deployed: boolean,
  demoMode: boolean,
): PreflightIssue[] {
  const raw = environment.DATABASE_URL?.trim()

  if (!raw) {
    return [issue("error", "DATABASE_URL", "DATABASE_URL es obligatorio.")]
  }

  const url = parseUrl("DATABASE_URL", raw)
  if (!url || !["postgres:", "postgresql:"].includes(url.protocol)) {
    return [
      issue(
        "error",
        "DATABASE_URL",
        "DATABASE_URL debe ser una URL PostgreSQL válida.",
      ),
    ]
  }

  if (isPlaceholder(raw)) {
    return [
      issue(
        "error",
        "DATABASE_URL",
        "DATABASE_URL conserva un placeholder; carga la credencial real desde el gestor de secretos.",
      ),
    ]
  }

  if (deployed && isLoopback(url.hostname)) {
    return [
      issue(
        "error",
        "DATABASE_URL",
        "DATABASE_URL no puede apuntar a loopback en staging ni producción.",
      ),
    ]
  }

  if (
    (deployed || demoMode) &&
    (!url.password || url.password.length < 12 || isPlaceholder(decodeURIComponent(url.password)))
  ) {
    return [
      issue(
        "error",
        "DATABASE_URL",
        "La contraseña de DATABASE_URL debe ser real y tener al menos 12 caracteres.",
      ),
    ]
  }

  return []
}

function validateRequiredSecrets(
  values: Record<string, string | undefined>,
): PreflightIssue[] {
  const issues: PreflightIssue[] = []
  for (const variable of ["JWT_SECRET", "COOKIE_SECRET"] as const) {
    const value = values[variable]
    if (!value) {
      issues.push(issue("error", variable, `${variable} es obligatorio.`))
      continue
    }
    if (isPublicSecret(value)) {
      issues.push(
        issue(
          "error",
          variable,
          `${variable} usa un valor público, demo o placeholder; genera un secreto único.`,
        ),
      )
      continue
    }
    if (value.length < MIN_SECRET_LENGTH) {
      issues.push(
        issue(
          "error",
          variable,
          `${variable} debe tener al menos ${MIN_SECRET_LENGTH} caracteres.`,
        ),
      )
    }
  }
  return issues
}

function validateFeatureSecrets(
  values: Record<string, string | undefined>,
  deployed: boolean,
  demoMode: boolean,
): PreflightIssue[] {
  const issues: PreflightIssue[] = []
  for (const variable of ["JOVY_COMMERCE_SECRET", "JOVY_REVALIDATION_SECRET"] as const) {
    const value = values[variable]
    if (!value) {
      if (deployed || demoMode) {
        issues.push(issue("error", variable, `${variable} es obligatorio en este perfil.`))
      }
      continue
    }
    if (isPublicSecret(value) || value.length < MIN_SECRET_LENGTH) {
      issues.push(
        issue(
          "error",
          variable,
          `${variable} debe ser real, único y tener al menos ${MIN_SECRET_LENGTH} caracteres.`,
        ),
      )
    }
  }
  return issues
}

function validateMfaKey(mfaKey: string | undefined): PreflightIssue[] {
  if (mfaKey && (!/^[a-f0-9]{64}$/i.test(mfaKey) || isPublicSecret(mfaKey))) {
    return [
      issue(
        "error",
        "AUTH_MFA_ENCRYPTION_KEY",
        `AUTH_MFA_ENCRYPTION_KEY debe tener ${MFA_KEY_LENGTH} caracteres hexadecimales y no ser un valor público.`,
      ),
    ]
  }
  return []
}

function validateDistinctSecrets(
  values: Record<string, string | undefined>,
): PreflightIssue[] {
  const issues: PreflightIssue[] = []
  const provided = Object.entries(values)
    .filter(([, value]) => Boolean(value))
    .map(([variable, value]) => ({ variable, value: value as string }))
  for (let left = 0; left < provided.length; left += 1) {
    for (let right = left + 1; right < provided.length; right += 1) {
      if (provided[left].value === provided[right].value) {
        issues.push(
          issue(
            "error",
            provided[right].variable,
            `${provided[left].variable} y ${provided[right].variable} deben ser secretos distintos.`,
          ),
        )
      }
    }
  }
  return issues
}

function validateSecrets(
  environment: NodeJS.ProcessEnv,
  deployed: boolean,
  demoMode: boolean,
): PreflightIssue[] {
  const values: Record<string, string | undefined> = {
    JWT_SECRET: environment.JWT_SECRET?.trim(),
    COOKIE_SECRET: environment.COOKIE_SECRET?.trim(),
    JOVY_COMMERCE_SECRET: environment.JOVY_COMMERCE_SECRET?.trim(),
    JOVY_REVALIDATION_SECRET: environment.JOVY_REVALIDATION_SECRET?.trim(),
    AUTH_MFA_ENCRYPTION_KEY: environment.AUTH_MFA_ENCRYPTION_KEY?.trim(),
  }

  return [
    ...validateRequiredSecrets(values),
    ...validateFeatureSecrets(values, deployed, demoMode),
    ...validateMfaKey(values.AUTH_MFA_ENCRYPTION_KEY),
    ...validateDistinctSecrets(values),
  ]
}

function validateCorsOrigin(
  variable: string,
  rawOrigin: string,
  deployed: boolean,
): PreflightIssue[] {
  if (rawOrigin === "*") {
    return [
      issue(
        "error",
        variable,
        `${variable} no admite comodín; declara orígenes exactos.`,
      ),
    ]
  }

  const url = parseUrl(variable, rawOrigin)
  if (!url || !["http:", "https:"].includes(url.protocol)) {
    return [
      issue(
        "error",
        variable,
        `${variable} contiene un origen inválido; usa http(s)://host[:puerto].`,
      ),
    ]
  }

  if (rawOrigin !== url.origin) {
    return [
      issue(
        "error",
        variable,
        `${variable} debe contener orígenes exactos, sin path ni slash final.`,
      ),
    ]
  }

  if (!deployed) return []

  const issues: PreflightIssue[] = []
  if (url.protocol !== "https:") {
    issues.push(
      issue(
        "error",
        variable,
        `${variable} debe usar HTTPS en staging y producción.`,
      ),
    )
  }

  if (isLoopback(url.hostname)) {
    issues.push(
      issue(
        "error",
        variable,
        `${variable} no puede apuntar a loopback en staging ni producción.`,
      ),
    )
  }

  return issues
}

function validateCors(
  environment: NodeJS.ProcessEnv,
  deployed: boolean,
): PreflightIssue[] {
  const issues: PreflightIssue[] = []

  for (const variable of CORS_VARIABLES) {
    const raw = environment[variable]?.trim()

    if (!raw) {
      issues.push(
        issue(
          deployed ? "error" : "warning",
          variable,
          `${variable} no está definido.`,
        ),
      )
      continue
    }

    for (const origin of raw.split(",").map((value) => value.trim())) {
      if (!origin) {
        issues.push(
          issue(
            "error",
            variable,
            `${variable} contiene un origen vacío.`,
          ),
        )
        continue
      }

      issues.push(...validateCorsOrigin(variable, origin, deployed))
    }
  }

  return issues
}

type EnabledRedis = Extract<RuntimeConfiguration["redis"], { enabled: true }>

function validateRedisPassword(
  environment: NodeJS.ProcessEnv,
  deployed: boolean,
): PreflightIssue[] {
  if (!deployed) return []
  const redisPassword = environment.REDIS_PASSWORD?.trim()
  if (redisPassword && redisPassword.length >= 24 && !isPlaceholder(redisPassword)) return []
  return [
    issue(
      "error",
      "REDIS_PASSWORD",
      "REDIS_PASSWORD debe ser real y tener al menos 24 caracteres.",
    ),
  ]
}

function validateRedisUrls(redis: EnabledRedis): PreflightIssue[] {
  const urls = [redis.eventsUrl, redis.workflowUrl, redis.cacheUrl, redis.lockingUrl]
  if (new Set(urls).size === urls.length) return []
  return [
    issue(
      "warning",
      "MEDUSA_REDIS_ENABLED",
      "Las URLs Redis no están segregadas; usa bases o instancias distintas por responsabilidad.",
    ),
  ]
}

function validateRedis(
  configuration: RuntimeConfiguration,
  environment: NodeJS.ProcessEnv,
  deployed: boolean,
): PreflightIssue[] {
  const issues: PreflightIssue[] = []
  const separateProcesses = configuration.workerMode !== "shared"

  if (separateProcesses && !configuration.redis.enabled) {
    issues.push(
      issue(
        deployed ? "error" : "warning",
        "MEDUSA_REDIS_ENABLED",
        "server y worker separados requieren Redis para eventos, workflows y locking compartidos.",
      ),
    )
  }

  if (configuration.redis.enabled) {
    issues.push(...validateRedisPassword(environment, deployed))
    issues.push(...validateRedisUrls(configuration.redis))
  }

  if (deployed && !configuration.sessionRedisUrl && !separateProcesses) {
    issues.push(
      issue(
        "warning",
        "SESSION_REDIS_URL",
        "Las sesiones quedan en memoria; no es apto para varias instancias del servidor.",
      ),
    )
  }

  if (environment.SESSION_REDIS_URL && !configuration.sessionRedisUrl) {
    issues.push(
      issue(
        "error",
        "SESSION_REDIS_URL",
        "SESSION_REDIS_URL no es una URL Redis válida.",
      ),
    )
  }

  return issues
}

function validateFileStorage(
  configuration: RuntimeConfiguration,
  _environment: NodeJS.ProcessEnv,
  deployed: boolean,
): PreflightIssue[] {
  if (!deployed) return []

  if (configuration.file.provider === "local") {
    if (
      configuration.deploymentEnvironment === "staging" &&
      configuration.allowLocalStorageInStaging
    ) {
      return [
        issue(
          "warning",
          "FILE_STORAGE_PROVIDER",
          "staging usa file-local por excepción explícita; el volumen debe ser persistente y respaldado.",
        ),
      ]
    }

    return [
      issue(
        "error",
        "FILE_STORAGE_PROVIDER",
        "staging y producción requieren almacenamiento persistente; configura s3.",
      ),
    ]
  }

  const issues: PreflightIssue[] = []
  const fileUrl = parseUrl("S3_FILE_URL", configuration.file.fileUrl)

  if (!fileUrl || fileUrl.protocol !== "https:") {
    issues.push(
      issue(
        "error",
        "S3_FILE_URL",
        "S3_FILE_URL debe ser una URL HTTPS en staging y producción.",
      ),
    )
  } else if (fileUrl.search || fileUrl.hash) {
    issues.push(
      issue(
        "error",
        "S3_FILE_URL",
        "S3_FILE_URL no debe incluir query ni fragmento.",
      ),
    )
  }

  if (
    isPlaceholder(configuration.file.accessKeyId) ||
    isPlaceholder(configuration.file.secretAccessKey)
  ) {
    issues.push(
      issue(
        "error",
        "S3_ACCESS_KEY_ID",
        "Las credenciales S3 conservan un placeholder.",
      ),
    )
  }

  if (configuration.file.endpoint) {
    const endpoint = parseUrl("S3_ENDPOINT", configuration.file.endpoint)
    if (!endpoint || endpoint.protocol !== "https:") {
      issues.push(
        issue(
          "error",
          "S3_ENDPOINT",
          "S3_ENDPOINT debe usar HTTPS en staging y producción.",
        ),
      )
    }
  }

  return issues
}

/**
 * Revisa la configuración resuelta antes de arrancar. Devuelve errores y
 * advertencias sin exponer valores secretos. Solo debe invocarse cuando el
 * perfil de despliegue es explícito (`DEPLOYMENT_ENV`); así el build local y la
 * generación de tipos no exigen infraestructura de staging.
 */
function collectEnvironmentFlagIssues(
  configuration: RuntimeConfiguration,
  environment: NodeJS.ProcessEnv,
  deployed: boolean,
  demoMode: boolean,
): PreflightIssue[] {
  const issues: PreflightIssue[] = []

  if (demoMode && configuration.deploymentEnvironment !== "development") {
    issues.push(
      issue(
        "error",
        "JOVY_DEMO_MODE",
        "JOVY_DEMO_MODE=true solo se permite con DEPLOYMENT_ENV=development.",
      ),
    )
  }

  if (deployed && environment.NODE_ENV !== "production") {
    issues.push(
      issue(
        "error",
        "NODE_ENV",
        "staging y producción deben ejecutarse con NODE_ENV=production para cookies seguras.",
      ),
    )
  }

  if (
    environment.DEPLOYMENT_ENV === "development" &&
    environment.NODE_ENV === "production" &&
    !demoMode
  ) {
    issues.push(
      issue(
        "error",
        "DEPLOYMENT_ENV",
        "DEPLOYMENT_ENV=development con NODE_ENV=production exige JOVY_DEMO_MODE=true.",
      ),
    )
  }

  return issues
}

function collectDemoLabFlagIssues(
  environment: NodeJS.ProcessEnv,
  demoLab: boolean,
): PreflightIssue[] {
  const issues: PreflightIssue[] = []

  if (
    environment.JOVY_MANUAL_CHECKOUT_FOR_E2E?.trim() === "true" &&
    !demoLab
  ) {
    issues.push(
      issue(
        "error",
        "JOVY_MANUAL_CHECKOUT_FOR_E2E",
        "El checkout manual solo se permite en modo demo explícito y development.",
      ),
    )
  }

  if (
    environment.JOVY_ORDER_RECOVERY_PREVIEW?.trim() === "true" &&
    !demoLab
  ) {
    issues.push(
      issue(
        "error",
        "JOVY_ORDER_RECOVERY_PREVIEW",
        "El preview de recuperación solo se permite en un laboratorio demo explícito.",
      ),
    )
  }

  return issues
}

export function collectRuntimePreflightIssues(
  configuration: RuntimeConfiguration,
  environment: NodeJS.ProcessEnv = process.env,
): PreflightIssue[] {
  const deployed = configuration.deploymentEnvironment !== "development"
  const demoMode = environment.JOVY_DEMO_MODE?.trim() === "true"
  const demoLab = demoMode && configuration.deploymentEnvironment === "development"
  const issues: PreflightIssue[] = []

  issues.push(...collectEnvironmentFlagIssues(configuration, environment, deployed, demoMode))
  issues.push(...collectDemoLabFlagIssues(environment, demoLab))
  issues.push(...validateDatabase(environment, deployed, demoMode))
  issues.push(...validateSecrets(environment, deployed, demoMode))
  issues.push(...validateCors(environment, deployed))
  issues.push(...validateRedis(configuration, environment, deployed))
  issues.push(...validateFileStorage(configuration, environment, deployed))

  if (
    deployed &&
    configuration.deploymentEnvironment === "production" &&
    !configuration.sessionRedisUrl
  ) {
    issues.push(
      issue(
        "warning",
        "SESSION_REDIS_URL",
        "producción sin Redis de sesiones solo es válida con una única instancia.",
      ),
    )
  }

  return issues
}

/** Formatea el informe sin incluir valores de variables sensibles. */
export function formatRuntimePreflightIssues(
  issues: PreflightIssue[],
): string {
  return issues
    .map(
      (entry) =>
        `[${entry.level}] ${entry.variable}: ${entry.message}`,
    )
    .join("\n")
}

/** Falla el arranque ante cualquier error; las advertencias solo se informan. */
export function assertRuntimePreflight(
  configuration: RuntimeConfiguration,
  environment: NodeJS.ProcessEnv = process.env,
): PreflightIssue[] {
  const issues = collectRuntimePreflightIssues(configuration, environment)
  const errors = issues.filter((entry) => entry.level === "error")

  if (errors.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Preflight de runtime falló:\n${formatRuntimePreflightIssues(errors)}`,
    )
  }

  return issues
}
