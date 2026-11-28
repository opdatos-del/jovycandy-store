/**
 * Contrato de disponibilidad por línea de carrito.
 *
 * Medusa sigue siendo la única fuente: este módulo solo interpreta la
 * información de inventario y la cantidad solicitada. No reserva stock ni
 * calcula precios.
 */

export type CartAvailabilityStatus =
  | "available"
  | "limited"
  | "out_of_stock"
  | "unavailable"
  | "not_checked"
  | "backorder_allowed"
  | "not_managed"

export type CartItemAvailability = {
  status: CartAvailabilityStatus
  availableQuantity: number | null
  requestedQuantity: number
  manageInventory: boolean
  allowBackorder: boolean
}

export function availabilityFor(params: {
  manageInventory: boolean
  allowBackorder: boolean
  availableQuantity: number | null
  requestedQuantity: number
}): CartItemAvailability {
  const { manageInventory, allowBackorder, availableQuantity, requestedQuantity } = params
  let status: CartAvailabilityStatus

  if (!manageInventory) {
    status = "not_managed"
  } else if (availableQuantity === null) {
    status = "not_checked"
  } else if (availableQuantity >= requestedQuantity) {
    status = "available"
  } else if (allowBackorder) {
    status = "backorder_allowed"
  } else if (availableQuantity <= 0) {
    status = "out_of_stock"
  } else {
    status = "limited"
  }

  return {
    status,
    availableQuantity,
    requestedQuantity,
    manageInventory,
    allowBackorder,
  }
}

export function unknownAvailability(requestedQuantity: number): CartItemAvailability {
  return {
    status: "not_checked",
    availableQuantity: null,
    requestedQuantity,
    manageInventory: false,
    allowBackorder: false,
  }
}

/** Recalcula el estado al cambiar la cantidad pedida, sin consultar otra fuente. */
export function withRequestedQuantity(
  availability: CartItemAvailability | undefined,
  requestedQuantity: number,
): CartItemAvailability {
  if (!availability) return unknownAvailability(requestedQuantity)
  if (availability.status === "unavailable") {
    return { ...availability, requestedQuantity }
  }
  return availabilityFor({
    manageInventory: availability.manageInventory,
    allowBackorder: availability.allowBackorder,
    availableQuantity: availability.availableQuantity,
    requestedQuantity,
  })
}

/** Estados que impiden pagar hasta que el comprador ajuste o quite la línea. */
export function isAvailabilityBlocking(availability: CartItemAvailability | undefined) {
  return Boolean(availability && ["limited", "out_of_stock", "unavailable"].includes(availability.status))
}
