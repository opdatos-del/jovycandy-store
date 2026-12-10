import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils"
import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"

export type SetProductFamilyInput = {
  product_id: string
  /** `null` desvincula el producto de su familia actual. */
  family_id: string | null
}

type LinkedProduct = {
  id: string
  jovy_product_family?: { id?: string | null } | null
}

type FamilySummary = {
  id: string
  slug: string
  name: string
}

type LinkService = {
  create: (payload: Record<string, Record<string, string>>) => Promise<unknown>
  dismiss: (payload: Record<string, Record<string, string>>) => Promise<unknown>
}

export type ProductFamilyCompensationInput = {
  product_id: string
  previous_family_id: string | null
  next_family_id: string | null
}

type CompensationContainer = {
  resolve: (key: string) => unknown
}

/**
 * Restaura el link anterior y descarta el nuevo. Se exporta para probar la
 * compensación sin ejecutar el workflow completo.
 */
export async function compensateProductFamilyLink(
  data: ProductFamilyCompensationInput | undefined,
  container: CompensationContainer,
) {
  if (!data) return
  const link = container.resolve(ContainerRegistrationKeys.LINK) as LinkService

  if (data.next_family_id) {
    await link.dismiss({
      [JOVY_CATALOGUE_MODULE]: { jovy_product_family_id: data.next_family_id },
      [Modules.PRODUCT]: { product_id: data.product_id },
    })
  }

  if (data.previous_family_id) {
    await link.create({
      [JOVY_CATALOGUE_MODULE]: { jovy_product_family_id: data.previous_family_id },
      [Modules.PRODUCT]: { product_id: data.product_id },
    })
  }
}

/**
 * Asigna o reemplaza la familia canónica de un producto. La relación vive en el
 * Module Link `jovy_product_family.product`; el producto comercial no se toca.
 *
 * Un producto tiene como máximo una familia. Antes de crear el link nuevo se
 * descarta el anterior, y la compensación restaura el estado previo si algo
 * falla después.
 */
const setProductFamilyStep = createStep(
  "set-product-family",
  async (input: SetProductFamilyInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const link = container.resolve(ContainerRegistrationKeys.LINK) as LinkService
    const catalogue = container.resolve(JOVY_CATALOGUE_MODULE)

    const { data } = await query.graph({
      entity: "product",
      fields: ["id", "jovy_product_family.id"],
      filters: { id: input.product_id },
    })
    const product = (data as LinkedProduct[])[0]

    if (!product) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Producto no encontrado")
    }

    let family: FamilySummary | null = null
    if (input.family_id) {
      const [found] = await catalogue.listProductFamilies({
        id: input.family_id,
        active: true,
      })
      if (!found) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "La familia no existe o está inactiva",
        )
      }
      family = { id: found.id, slug: found.slug, name: found.name }
    }

    const previousFamilyId = product.jovy_product_family?.id ?? null
    if (previousFamilyId === input.family_id) {
      return new StepResponse(
        { product_id: input.product_id, family },
        { product_id: input.product_id, previous_family_id: previousFamilyId, next_family_id: input.family_id },
      )
    }

    if (previousFamilyId) {
      await link.dismiss({
        [JOVY_CATALOGUE_MODULE]: { jovy_product_family_id: previousFamilyId },
        [Modules.PRODUCT]: { product_id: input.product_id },
      })
    }

    if (input.family_id) {
      await link.create({
        [JOVY_CATALOGUE_MODULE]: { jovy_product_family_id: input.family_id },
        [Modules.PRODUCT]: { product_id: input.product_id },
      })
    }

    return new StepResponse(
      { product_id: input.product_id, family },
      {
        product_id: input.product_id,
        previous_family_id: previousFamilyId,
        next_family_id: input.family_id,
      },
    )
  },
  async (data: ProductFamilyCompensationInput | undefined, { container }) => {
    await compensateProductFamilyLink(data, container)
  },
)

export const setProductFamilyWorkflow = createWorkflow(
  "set-product-family",
  (input: SetProductFamilyInput) =>
    new WorkflowResponse(setProductFamilyStep(input)),
)
