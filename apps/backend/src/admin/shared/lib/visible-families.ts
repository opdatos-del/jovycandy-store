/**
 * Filtro de presentación para la demo. No modifica datos: solo oculta familias
 * DEMO y familias sin productos en los selectores del Admin.
 */
export type DemoFamilyLike = {
  name: string
  product_ids?: string[] | null
}

export function isDemoFamily(name: string) {
  return /^DEMO\b/i.test(name.trim())
}

export function isVisibleDemoFamily(family: DemoFamilyLike) {
  return !isDemoFamily(family.name) && (family.product_ids?.length ?? 0) > 0
}
