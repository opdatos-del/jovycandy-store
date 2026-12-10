import { createProductsWorkflow } from "@medusajs/medusa/core-flows"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { StepResponse } from "@medusajs/framework/workflows-sdk"
import type { LinkDefinition } from "@medusajs/framework/types"
import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"

type CreatedProductsHookInput = {
  products: Array<{ id: string }>
  additional_data?: Record<string, unknown> | null
}

type LinkService = {
  create: (payload: LinkDefinition[]) => Promise<unknown>
  dismiss: (payload: LinkDefinition[]) => Promise<unknown>
}

/**
 * Asigna la familia cuando el alta de producto envía `additional_data.family_id`.
 * Es el mismo contrato que usa el endpoint de edición: una familia activa por
 * producto y ningún dato comercial duplicado.
 *
 * El campo es opcional en la API nativa para no romper importaciones ni el
 * wizard actual. La ficha editorial sí exige familia para publicar.
 */
createProductsWorkflow.hooks.productsCreated(
  async ({ products, additional_data }: CreatedProductsHookInput, { container }) => {
    const familyId = additional_data?.family_id
    if (typeof familyId !== "string" || !familyId.trim()) {
      return new StepResponse([], [])
    }

    const catalogue = container.resolve(JOVY_CATALOGUE_MODULE)
    const [family] = await catalogue.listProductFamilies({ id: familyId, active: true })
    if (!family) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "La familia no existe o está inactiva",
      )
    }

    const link = container.resolve(ContainerRegistrationKeys.LINK) as LinkService
    const links: LinkDefinition[] = products.map((product) => ({
      [JOVY_CATALOGUE_MODULE]: { jovy_product_family_id: family.id },
      [Modules.PRODUCT]: { product_id: product.id },
    }))

    await link.create(links)
    return new StepResponse(links, links)
  },
  async (links: LinkDefinition[] | undefined, { container }) => {
    if (!links?.length) return
    const link = container.resolve(ContainerRegistrationKeys.LINK) as LinkService
    await link.dismiss(links)
  },
)
