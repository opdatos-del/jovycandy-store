import { MedusaError } from "@medusajs/framework/utils"

/**
 * Política central de proveedores de pago de la Store API.
 *
 * El storefront no es una frontera de seguridad: cualquiera puede llamar
 * directamente a `/store/payment-collections` y crear sesiones. El backend debe
 * decidir si el proveedor solicitado está autorizado para el perfil actual.
 *
 * - Stripe es el único proveedor comercial permitido.
 * - `pp_system_default` (pago manual) solo existe en demo explícita:
 *   `JOVY_DEMO_MODE=true`, `DEPLOYMENT_ENV=development` y
 *   `JOVY_MANUAL_CHECKOUT_FOR_E2E=true`.
 * - Cualquier otro identificador se rechaza por defecto.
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
    "JOVY_DEMO_MODE" | "DEPLOYMENT_ENV" | "JOVY_MANUAL_CHECKOUT_FOR_E2E"
  >
>

export function resolvePaymentProviderPolicy(
  environment: PolicyEnvironment = process.env,
): PaymentProviderPolicy {
  const demoMode =
    environment.JOVY_DEMO_MODE?.trim() === "true" &&
    environment.DEPLOYMENT_ENV?.trim() === "development"
  const manualAllowed =
    demoMode && environment.JOVY_MANUAL_CHECKOUT_FOR_E2E?.trim() === "true"

  return {
    demoMode,
    manualAllowed,
    allowedProviders: new Set([
      STRIPE_PAYMENT_PROVIDER,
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
