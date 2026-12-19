import { MedusaError } from "@medusajs/framework/utils"

/**
 * Política central de proveedores de pago de la Store API.
 *
 * El storefront no es una frontera de seguridad: cualquiera puede llamar
 * directamente a `/store/payment-collections` y crear sesiones. El backend debe
 * decidir si el proveedor solicitado está autorizado para el perfil actual.
 *
 * En desarrollo/demo el modo se decide con la misma precedencia que
 * `checkoutPaymentMode` del storefront:
 * - Stripe sandbox si `JOVY_STRIPE_SANDBOX_ENABLED=true` y modo demo;
 * - pago manual solo si Stripe está apagado y `JOVY_MANUAL_CHECKOUT_FOR_E2E=true`;
 * - en cualquier otro caso no hay proveedor habilitado.
 *
 * Fuera de desarrollo (staging/producción) se conserva Stripe como proveedor
 * comercial permitido. Cualquier otro identificador se rechaza por defecto.
 */

export const STRIPE_PAYMENT_PROVIDER = "pp_stripe_stripe"
export const MANUAL_PAYMENT_PROVIDER = "pp_system_default"

export type PaymentProviderPolicy = {
  demoMode: boolean
  manualAllowed: boolean
  allowedProviders: ReadonlySet<string>
}

type PolicyEnvironment = Partial<
  Pick<
    NodeJS.ProcessEnv,
    | "JOVY_DEMO_MODE"
    | "JOVY_STRIPE_SANDBOX_ENABLED"
    | "DEPLOYMENT_ENV"
    | "NODE_ENV"
    | "JOVY_MANUAL_CHECKOUT_FOR_E2E"
  >
>

export function resolvePaymentProviderPolicy(
  environment: PolicyEnvironment = process.env,
): PaymentProviderPolicy {
  const deployment =
    environment.DEPLOYMENT_ENV?.trim() ||
    (environment.NODE_ENV === "production" ? "production" : "development")
  const development = deployment === "development"
  const demoMode =
    development && environment.JOVY_DEMO_MODE?.trim() === "true"
  const stripeSandbox =
    demoMode && environment.JOVY_STRIPE_SANDBOX_ENABLED?.trim() === "true"
  const manualAllowed =
    demoMode &&
    !stripeSandbox &&
    environment.JOVY_MANUAL_CHECKOUT_FOR_E2E?.trim() === "true"

  if (!development) {
    return {
      demoMode: false,
      manualAllowed: false,
      allowedProviders: new Set([STRIPE_PAYMENT_PROVIDER]),
    }
  }

  return {
    demoMode,
    manualAllowed,
    allowedProviders: new Set([
      ...(stripeSandbox ? [STRIPE_PAYMENT_PROVIDER] : []),
      ...(manualAllowed ? [MANUAL_PAYMENT_PROVIDER] : []),
    ]),
  }
}

export function isPaymentProviderAllowed(
  providerId: unknown,
  environment: PolicyEnvironment = process.env,
): providerId is string {
  return (
    typeof providerId === "string" &&
    resolvePaymentProviderPolicy(environment).allowedProviders.has(providerId)
  )
}

export function assertAllowedPaymentProvider(
  providerId: unknown,
  environment: PolicyEnvironment = process.env,
): asserts providerId is string {
  if (!isPaymentProviderAllowed(providerId, environment)) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "El método de pago solicitado no está autorizado.",
    )
  }
}
