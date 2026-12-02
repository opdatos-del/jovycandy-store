/**
 * Identidad comercial Jovy: verificación e inicialización controlada.
 *
 *   pnpm --dir apps/backend bootstrap:identity:check
 *   JOVY_IDENTITY_INIT_AUTHORIZED=1 pnpm --dir apps/backend bootstrap:identity:init
 *
 * `check` es de solo lectura. `init` escribe únicamente en un entorno local
 * autorizado y nunca reemplaza una identidad persistida.
 */
import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils"

import { checkJovyBootstrapIdentity } from "@jovy/lib/jovy/commercial-channel"
import {
  assertJovyKeyLink,
  initializeJovyCommercialIdentity,
} from "@jovy/lib/jovy/commercial-identity-bootstrap"
import {
  inspectDatabaseUrl,
  readDeploymentEnvironment,
} from "./check-dev-environment"

const JOVY_KEY_TITLE = "JovyCandy DEV storefront"

type QueryGraph = {
  graph: (input: {
    entity: string
    fields: string[]
    filters?: Record<string, unknown>
    pagination?: { take: number; skip: number }
  }) => Promise<{ data: Array<Record<string, unknown>> }>
}

function assertSafeEnvironment() {
  const deployment = readDeploymentEnvironment()
  if (deployment !== "development") {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `La identidad Jovy solo se gestiona en development (DEPLOYMENT_ENV=${deployment}).`,
    )
  }
  const database = inspectDatabaseUrl(process.env.DATABASE_URL)
  if (!database.ok) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `DATABASE_URL no es aceptable para aprovisionamiento: ${database.detail}`,
    )
  }
}

async function resolveJovyKeyId(query: QueryGraph): Promise<string> {
  const configured = process.env.JOVY_PUBLISHABLE_KEY_ID?.trim()
  if (configured) {
    const { data } = await query.graph({
      entity: "api_key",
      fields: ["id"],
      filters: { id: configured },
      pagination: { take: 2, skip: 0 },
    })
    if (data.length !== 1 || data[0].id !== configured) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "JOVY_PUBLISHABLE_KEY_ID no existe.")
    }
    return configured
  }

  const { data } = await query.graph({
    entity: "api_key",
    fields: ["id", "title", "revoked_at"],
    filters: { type: "publishable", title: JOVY_KEY_TITLE },
    pagination: { take: 100, skip: 0 },
  })
  const active = (data as Array<{ id: string; revoked_at?: string | Date | null }>).filter(
    (key) => !key.revoked_at || new Date(key.revoked_at).getTime() > Date.now(),
  )
  if (active.length !== 1) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      `Se requiere exactamente una publishable key Jovy activa; hay ${active.length}.`,
    )
  }
  return active[0].id
}

export default async function manageJovyCommercialIdentity({ container }: ExecArgs) {
  const mode = process.env.JOVY_IDENTITY_MODE === "init" ? "init" : "check"
  assertSafeEnvironment()

  const query = container.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph
  const keyId = await resolveJovyKeyId(query)
  const configuredChannelId = process.env.JOVY_SALES_CHANNEL_ID?.trim() || undefined

  if (mode === "init" && process.env.JOVY_IDENTITY_INIT_AUTHORIZED !== "1") {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Init requiere JOVY_IDENTITY_INIT_AUTHORIZED=1 y una ejecución administrativa explícita.",
    )
  }

  const report = await initializeJovyCommercialIdentity(
    container,
    query as never,
    {
      authorizeInit: mode === "init",
      checkOnly: mode === "check",
      configuredChannelId,
      jovyPublishableKeyId: keyId,
    },
  )

  if (mode === "init" &&
    (await assertJovyKeyLink(query as never, keyId, report.channelId)) === "unlinked") {
    const link = container.resolve(ContainerRegistrationKeys.LINK) as {
      create: (payload: Record<string, Record<string, string>>) => Promise<unknown>
    }
    await link.create({
      [Modules.API_KEY]: { publishable_key_id: keyId },
      [Modules.SALES_CHANNEL]: { sales_channel_id: report.channelId },
    })
  }

  const verified = await checkJovyBootstrapIdentity(query as never, keyId, configuredChannelId)
  console.log(JSON.stringify({ mode, ...report, verifiedChannel: verified }, null, 2))
}
