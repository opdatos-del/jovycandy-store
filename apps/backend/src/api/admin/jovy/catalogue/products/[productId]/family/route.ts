import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { setProductFamilyWorkflow } from "@jovy/workflows/jovy-catalogue/product-family"

const setFamilySchema = z
  .object({
    /** `null` desvincula el producto de su familia actual. */
    family_id: z.string().trim().min(1).max(255).nullable(),
  })
  .strict()

/**
 * Asigna o reemplaza la familia canónica de un producto. El vínculo es un
 * Module Link; no se modifica el producto comercial ni sus variantes.
 */
export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const parsed = setFamilySchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: "La familia no es válida",
      errors: parsed.error.flatten(),
    })
  }

  const { result } = await setProductFamilyWorkflow(req.scope).run({
    input: {
      product_id: req.params.productId,
      family_id: parsed.data.family_id,
    },
  })

  res.json(result)
}
