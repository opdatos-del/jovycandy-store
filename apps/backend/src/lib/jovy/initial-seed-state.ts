/**
 * Clasificación del estado base para el seed inicial de Medusa.
 *
 * Medusa v2 ejecuta `createDefaultsWorkflow` al cargar la aplicación y crea,
 * cuando faltan, un store, un sales channel y una publishable key. Por eso la
 * base "recién migrada" puede verse de dos formas antes de este script:
 *
 * - `empty`: 0 entidades base (base sin defaults de Medusa).
 * - `defaults`: exactamente los defaults de Medusa (1 store, 1 canal y al
 *   menos una publishable key), sin región ni productos. El seed inicial se
 *   omite para no duplicar el store/canal; el comercio y catálogo se cargan
 *   con el seed explícito (`seed-commerce-lab` + `seed-jovy-catalog`).
 * - `initialized`: base ya sembrada de forma coherente (1 store, 1 canal, y
 *   al menos una key, región y producto) → el seed se omite.
 * - `partial`: mezcla de entidades presentes y ausentes que no corresponde a
 *   los defaults de Medusa (por ejemplo, región creada pero sin productos) →
 *   no se ejecuta ni se omite en silencio; se informa y se aborta.
 * - `inconsistent`: múltiples stores o sales channels → tampoco se reintenta
 *   el seed; se informa y se aborta.
 *
 * Los conteos se obtienen con muestras acotadas (`take: 2`): 0 y 1 son
 * exactos y 2 significa "dos o más".
 */
export type InitialSeedCounts = {
  store: number
  salesChannel: number
  apiKey: number
  region: number
  product: number
}

export type InitialSeedState =
  | "empty"
  | "defaults"
  | "initialized"
  | "partial"
  | "inconsistent"

/**
 * Convierte una muestra acotada (`take: 2`) en conteo para el clasificador.
 * 0 y 1 son exactos; 2 representa "dos o más".
 */
export function cappedSampleCount(rows: number): number {
  return Math.max(0, Math.min(2, rows))
}

export function classifyInitialSeedState(counts: InitialSeedCounts): InitialSeedState {
  const total =
    counts.store + counts.salesChannel + counts.apiKey + counts.region + counts.product
  if (total === 0) return "empty"

  if (counts.store >= 2 || counts.salesChannel >= 2) return "inconsistent"
  if (counts.store !== 1 || counts.salesChannel !== 1) return "partial"

  const hasCommerceData = counts.region > 0 || counts.product > 0
  if (!hasCommerceData) {
    return counts.apiKey > 0 ? "defaults" : "partial"
  }
  if (counts.apiKey > 0 && counts.region > 0 && counts.product > 0) {
    return "initialized"
  }
  return "partial"
}

export function describeInitialSeedCounts(counts: InitialSeedCounts): string {
  return `store=${counts.store}, sales_channel=${counts.salesChannel}, api_key=${counts.apiKey}, region=${counts.region}, product=${counts.product}`
}
