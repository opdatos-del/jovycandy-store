import {
  clearProductRating,
  getCustomerProductRating,
  rateProduct,
} from "@/lib/medusa/customer"
import { getCustomerToken } from "@/lib/medusa/customer-session"
import {
  assertSameOrigin,
  errorResponse,
  privateJson,
  requiredString,
  ValidationError,
} from "@/lib/medusa/http"

const PRODUCT_ID_PATTERN = /^prod_[A-Za-z0-9]+$/
const RATE_FIELDS = new Set(["action", "product_id", "rating"])
const CLEAR_FIELDS = new Set(["action", "product_id"])

function parseProductId(value: unknown) {
  const productId = requiredString(value, "producto", 80)
  if (!PRODUCT_ID_PATTERN.test(productId)) throw new ValidationError("Producto inválido.")
  return productId
}

export async function GET(request: Request) {
  try {
    const token = await getCustomerToken()
    if (!token) {
      return privateJson({ message: "Inicia sesión para ver tu calificación." }, { status: 401 })
    }
    const productId = parseProductId(new URL(request.url).searchParams.get("product_id"))
    return privateJson(await getCustomerProductRating(token, productId))
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const token = await getCustomerToken()
    if (!token) {
      return privateJson({ message: "Inicia sesión para calificar este producto." }, { status: 401 })
    }

    const raw = (await request.json().catch(() => null)) as unknown
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new ValidationError("La solicitud no es válida.")
    }
    const input = raw as Record<string, unknown>
    if (input.action !== "rate" && input.action !== "clear") {
      throw new ValidationError("Acción no válida.")
    }
    const allowedFields = input.action === "rate" ? RATE_FIELDS : CLEAR_FIELDS
    if (Object.keys(input).some((key) => !allowedFields.has(key))) {
      throw new ValidationError("La solicitud contiene campos no permitidos.")
    }
    const productId = parseProductId(input.product_id)

    if (input.action === "clear") {
      return privateJson(await clearProductRating(token, productId))
    }

    const rating = input.rating
    if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new ValidationError("La calificación debe ser un entero de 1 a 5.")
    }
    return privateJson(await rateProduct(token, productId, rating))
  } catch (error) {
    return errorResponse(error)
  }
}
