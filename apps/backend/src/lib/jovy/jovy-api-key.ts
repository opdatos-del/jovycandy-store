import type { QueryGraph } from "./product-editorial-graph"

export type JovyApiKeyRow = {
  id?: string
  type?: string
  revoked_at?: string | Date | null
  sales_channels?: Array<{ id?: string } | null> | null
}

export async function readJovyPublishableKey(
  query: QueryGraph,
  keyId: string,
): Promise<{ key: JovyApiKeyRow; valid: boolean }> {
  const { data } = await query.graph({
    entity: "api_key",
    fields: ["id", "type", "revoked_at", "sales_channels.id"],
    filters: { id: keyId },
    pagination: { take: 2, skip: 0 },
  })
  const keys = data as JovyApiKeyRow[]
  const key = keys[0]
  const revokedAt = key?.revoked_at == null ? null : new Date(key.revoked_at).getTime()
  const valid = keys.length === 1 &&
    key !== undefined &&
    key.id === keyId &&
    key.type === "publishable" &&
    (revokedAt === null || (Number.isFinite(revokedAt) && revokedAt > Date.now()))
  return { key, valid }
}
