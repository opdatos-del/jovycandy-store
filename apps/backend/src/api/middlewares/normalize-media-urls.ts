import {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { normalizeMediaUrlsInPayload } from "@jovy/lib/jovy/media-url"

/**
 * Normaliza las URLs de medios internos en las respuestas JSON de la API
 * (AUD-10-R). Se envuelve `res.json` una sola vez por petición; si la
 * transformación falla, se responde el payload original para no afectar la API.
 */
export function normalizeMediaUrls(
  _req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
) {
  const originalJson = res.json.bind(res)
  res.json = (body?: unknown) => {
    let payload = body
    try {
      payload = normalizeMediaUrlsInPayload(body)
    } catch {
      payload = body
    }
    return originalJson(payload as never)
  }
  next()
}
