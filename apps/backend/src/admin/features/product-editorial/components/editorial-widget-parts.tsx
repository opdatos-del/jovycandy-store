import { Badge, Text } from "@medusajs/ui"
import type { ProductEditorial } from "../types"

export function EditorialFamilyWarning({ editorial }: { editorial: ProductEditorial | null }) {
  return (
    <div
      role="alert"
      className="border-ui-border-base bg-ui-bg-subtle mt-3 flex flex-wrap items-center gap-2 rounded-md border p-3"
      data-testid="editorial-family-missing"
    >
      <Badge color="orange">{editorial?.family ? "Familia derivada" : "Sin familia"}</Badge>
      <Text size="small">
        {editorial?.family
          ? "La familia viene de la categoría. Fíjala en Catálogo para publicar y aparecer en el carrusel."
          : "Asígnala en Catálogo. Sin familia el producto no se publica ni aparece en el carrusel."}
      </Text>
    </div>
  )
}
