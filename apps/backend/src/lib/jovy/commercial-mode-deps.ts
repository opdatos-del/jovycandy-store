import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { isEditorialTableMissing, type CommercialModeDeps } from "@jovy/lib/jovy/commercial-mode"
import type { QueryGraph } from "@jovy/lib/jovy/product-editorial-graph"
import { JOVY_PRODUCT_EDITORIAL_MODULE } from "@jovy/modules/jovy-product-editorial"
import { JOVY_CATALOGUE_MODULE } from "@jovy/modules/jovy-catalogue"

type Scope = { resolve: (key: string) => unknown }
let warnedMissingEditorialTable = false
let warnedValidationError = false

/** Dependencias compartidas para validaciones comerciales del carrito y pago. */
export function buildCommercialModeDeps(container: Scope): CommercialModeDeps {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER) as { warn?: (message: string) => void }
  return {
    query: container.resolve(ContainerRegistrationKeys.QUERY) as QueryGraph,
    editorialService: container.resolve(JOVY_PRODUCT_EDITORIAL_MODULE) as CommercialModeDeps["editorialService"],
    catalogueService: container.resolve(JOVY_CATALOGUE_MODULE) as CommercialModeDeps["catalogueService"],
    onMissingTable: (error: unknown) => {
      if (warnedMissingEditorialTable) return
      warnedMissingEditorialTable = true
      logger?.warn?.(
        `jovy-commercial-mode: tabla editorial no disponible (${isEditorialTableMissing(error) ? "sin migrar" : "error"}); la compra queda bloqueada`,
      )
    },
    onValidationError: () => {
      if (warnedValidationError) return
      warnedValidationError = true
      logger?.warn?.("jovy-commercial-mode: fallo al validar la modalidad; la compra queda bloqueada")
    },
  }
}
