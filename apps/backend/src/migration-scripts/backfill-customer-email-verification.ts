import { MedusaContainer } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  generateEntityId,
  Modules,
} from "@medusajs/framework/utils"

type ProviderIdentityRow = {
  id: string
  entity_id: string
  provider: string
}

type AuthIdentityRow = {
  id: string
  app_metadata?: Record<string, unknown> | null
  provider_identities?: ProviderIdentityRow[]
}

type KnexConnection = {
  (table: string): {
    where: (filters: Record<string, unknown>) => {
      first: () => Promise<{ id: string; verified_at: Date | null } | undefined>
      update: (values: Record<string, unknown>) => Promise<number>
    }
    insert: (values: Record<string, unknown>) => Promise<unknown>
  }
}

/**
 * Marca como verificadas las identidades de cliente que ya existían antes de
 * activar `authVerificationsPerActor`.
 *
 * Sin este relleno, el siguiente inicio de sesión de cada cliente histórico
 * quedaría detenido esperando un código de correo. Solo toca identidades con
 * `app_metadata.customer_id` y proveedor `emailpass`; las identidades del Admin
 * y las de invitados no se modifican.
 *
 * El módulo Auth no expone create/update de verificaciones en su interfaz
 * pública, por eso el relleno escribe la tabla del módulo directamente.
 */
export default async function backfillCustomerEmailVerification({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const db = container.resolve(ContainerRegistrationKeys.PG_CONNECTION) as KnexConnection

  const { data } = await query.graph({
    entity: "auth_identity",
    fields: [
      "id",
      "app_metadata",
      "provider_identities.id",
      "provider_identities.entity_id",
      "provider_identities.provider",
    ],
  })

  let created = 0
  let updated = 0
  const now = new Date()

  for (const identity of data as AuthIdentityRow[]) {
    if (!identity.app_metadata?.customer_id) continue

    for (const providerIdentity of identity.provider_identities ?? []) {
      if (providerIdentity.provider !== "emailpass" || !providerIdentity.entity_id) continue

      const existing = await db("auth_verification")
        .where({
          auth_identity_id: identity.id,
          entity_id: providerIdentity.entity_id,
          entity_type: "email",
        })
        .first()
      if (existing?.verified_at) continue

      if (existing) {
        await db("auth_verification")
          .where({ id: existing.id })
          .update({ verified_at: now, updated_at: now })
        updated += 1
        continue
      }

      await db("auth_verification").insert({
        id: generateEntityId(undefined, "authver"),
        auth_identity_id: identity.id,
        entity_id: providerIdentity.entity_id,
        entity_type: "email",
        code_provider: "token",
        requested_at: now,
        verified_at: now,
        provider_metadata: JSON.stringify({ backfilled: true }),
        created_at: now,
        updated_at: now,
      })
      created += 1
    }
  }

  logger.info(
    `Customer email verification backfill: ${created} created, ${updated} updated`,
  )
}
