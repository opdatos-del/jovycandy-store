export const STRIPE_PROVIDER = "pp_stripe_stripe"
export const MANUAL_PROVIDER = "pp_system_default"
export const PAYMENT_DISABLED_MESSAGE = "El pago no está habilitado en este entorno."
export const PAYMENT_PREPARATION_ERROR_MESSAGE =
  "No se pudo preparar el pago. Reintenta en unos segundos."

export type CheckoutPaymentFailure = {
  status: number
  body: {
    message: string
    supportCode?: string
    retryable: boolean
  }
}

/**
 * Traduce un fallo de la Store API al contrato del BFF de checkout.
 * Los errores transitorios reciben un código de soporte y permiten reintento;
 * un modo de pago deshabilitado se comunica sin sugerir que el reintento sirva.
 */
export function checkoutPaymentFailure(
  error: { status?: number; message?: string } | null | undefined,
  supportCode: string,
): CheckoutPaymentFailure | null {
  if (!error || typeof error.status !== "number" || error.status < 500) {
    return null
  }
  if (error.message === PAYMENT_DISABLED_MESSAGE) {
    return {
      status: 503,
      body: { message: PAYMENT_DISABLED_MESSAGE, retryable: false },
    }
  }
  return {
    status: 503,
    body: {
      message: PAYMENT_PREPARATION_ERROR_MESSAGE,
      supportCode,
      retryable: true,
    },
  }
}

const PUBLIC_COMMERCE_SECRETS = new Set([
  "demo-only-commerce-secret-change-me-32b",
  "change-this-demo-commerce-secret-before-sharing",
  "jovy-local-commerce-dev-secret",
  "GENERATE_A_UNIQUE_LOCAL_SECRET",
])

export function isPublicCommerceSecret(value: string | undefined | null) {
  if (!value) return true
  return PUBLIC_COMMERCE_SECRETS.has(value) ||
    /^(demo-only|change-this|jovy-local|generate|replace|placeholder|example|ci-)/i.test(value) ||
    new Set(value).size < 8
}

export function checkoutPaymentMode(env: NodeJS.ProcessEnv) {
  const local =
    (env.DEPLOYMENT_ENV ?? (env.NODE_ENV === "production" ? "production" : "development")) ===
      "development" &&
    env.JOVY_DEMO_MODE === "true"
  if (!local) return "disabled"
  if (env.JOVY_STRIPE_SANDBOX_ENABLED === "true") {
    try {
      const url = new URL(env.MEDUSA_BACKEND_URL ?? env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ?? "http://localhost:9000")
      return ["http:", "https:"].includes(url.protocol) &&
        ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) &&
        hasCommerceSigningSecret(env) &&
        /^pk_test_[A-Za-z0-9]+$/.test(env.STRIPE_PUBLISHABLE_KEY ?? "") ? "stripe" : "disabled"
    } catch {
      return "disabled"
    }
  }
  return env.JOVY_MANUAL_CHECKOUT_FOR_E2E === "true"
    ? "manual"
    : "disabled"
}

export function hasCommerceSigningSecret(env: NodeJS.ProcessEnv) {
  const secret = env.JOVY_COMMERCE_SECRET?.trim()
  return Boolean(secret && secret.length >= 32 && !isPublicCommerceSecret(secret))
}

export type NativePaymentSession = {
  id?: string
  provider_id?: string
  currency_code?: string
  amount?: number
  data?: {
    id?: string
    client_secret?: string
    amount?: number
    currency?: string
    livemode?: boolean
    payment_method_types?: string[]
    metadata?: { session_id?: string }
  }
}

function validCartTotal(
  cart: { total?: number | null; currency_code?: string | null },
): cart is { total: number; currency_code: "mxn" } {
  if (cart.currency_code !== "mxn") return false
  if (typeof cart.total !== "number") return false
  if (!Number.isFinite(cart.total)) return false
  if (cart.total <= 0) return false
  return true
}

function validSessionId(session: NativePaymentSession, total: number): string | null {
  if (!session.id) return null
  if (session.provider_id !== STRIPE_PROVIDER) return null
  if (session.currency_code !== "mxn") return null
  if (session.amount !== total) return null
  return session.id
}

function validStripeIntent(
  intent: NonNullable<NativePaymentSession["data"]>,
  sessionId: string,
  total: number,
): string | null {
  if (intent.livemode !== false) return null
  if (intent.currency !== "mxn") return null
  if (!intent.payment_method_types?.includes("card")) return null
  if (intent.payment_method_types.some((method) => !["card", "link"].includes(method))) return null
  if (intent.metadata?.session_id !== sessionId) return null
  if (Math.round(total * 100) !== intent.amount) return null
  if (!intent.id?.startsWith("pi_")) return null
  if (!intent.client_secret?.startsWith(`${intent.id}_secret_`)) return null
  return intent.client_secret
}

/** Verifica el importe existente; nunca se usa para crear o actualizar un cobro. */
export function matchingStripeSession(
  cart: { total?: number | null; currency_code?: string | null },
  session?: NativePaymentSession,
) {
  if (!validCartTotal(cart) || !session) return null
  const sessionId = validSessionId(session, cart.total)
  const intent = session.data
  if (!sessionId || !intent) return null
  const clientSecret = validStripeIntent(intent, sessionId, cart.total)
  if (!clientSecret) return null
  return { sessionId, clientSecret }
}
