import {
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from '@medusajs/framework/http'
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { customerListMiddlewares } from "./store/jovy/customer-lists/middlewares"
import { customerNoticeMiddlewares } from "./store/jovy/customer-notices/middlewares"
import { productRatingMiddlewares } from "./store/jovy/product-ratings/middlewares"
import { restockSubscriptionMiddlewares } from "./store/jovy/restock-subscriptions/middlewares"
import { createAuthRateLimit } from "@jovy/lib/jovy/auth-rate-limit"
import { ensureOwnedStoreOrder } from "./middlewares/ensure-owned-store-order"
import { sanitizeGuestOrderResponse } from "./middlewares/sanitize-guest-order"
import { validateCartPayment } from "./middlewares/validate-cart-payment"
import { filterRestrictedProducts } from "./middlewares/filter-restricted-products"
import {
  filterRestrictedProductRelations,
  storeSearchRestrictions,
} from "./middlewares/filter-restricted-product-relations"
import { filterRestrictedProductVariants } from "./middlewares/filter-restricted-product-variants"
import { normalizeMediaUrls } from "./middlewares/normalize-media-urls"
import multer from "multer"
import {
  CONTENT_REVALIDATION_EVENT,
  CONTENT_REVALIDATION_TAG,
  isContentRevalidationRequest,
} from "@jovy/lib/jovy/content-revalidation"
import { createEventVideoUpload } from "@jovy/lib/jovy/event-video-upload"
import { authorizeJovyAdmin } from "@jovy/lib/jovy/authz/middleware"
import {
  acquireEventVideoUploadLock,
  consumeEventVideoUpload,
  exceedsEventVideoUploadLimit,
  releaseEventVideoUploadLock,
  removeEventVideoTempFile,
} from "@jovy/lib/jovy/events-media"

const jovyImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 5 * 1024 * 1024 },
})

// Carril propio de 20 MB para logos: reproduce el límite histórico sin relajar
// el carril general de imágenes de marketing, que sigue en 5 MB.
const jovyLogoImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 20 * 1024 * 1024 },
})

function jovyLogoImageMedia(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  jovyLogoImageUpload.array("files", 1)(req as never, res as never, (error: unknown) => {
    if (!error) {
      next()
      return
    }
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === "LIMIT_FILE_SIZE"
      res.status(tooLarge ? 413 : 400).json({
        type: "invalid_data",
        message: tooLarge ? "El archivo supera el límite de 20 MB." : "Se requiere una sola imagen",
      })
      return
    }
    next(error)
  })
}

function jovyProductVisualMedia(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  jovyImageUpload.array("files", 1)(req as never, res as never, (error: unknown) => {
    if (!error) {
      next()
      return
    }
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === "LIMIT_FILE_SIZE"
      res.status(tooLarge ? 413 : 400).json({
        type: "invalid_data",
        message: tooLarge ? "La imagen supera el límite de 5 MB." : "Se requiere una sola imagen",
      })
      return
    }
    next(error)
  })
}

// El carril de vídeo/GIF escribe a disco y tiene su propio límite (100 MB). No
// comparte el de imágenes para no relajar las pantallas que sólo admiten
// PNG/JPEG/WebP.
const jovyEventVideoUpload = createEventVideoUpload()

type VideoFile = { path?: string }
// `authenticate` de Medusa escribe el actor en `auth_context`; `auth` no existe
// en la solicitud y usarlo como clave compartía el rate limit por IP.
type RequestWithAuthContext = MedusaRequest & { auth_context?: { actor_id?: string | null } }

function uploadedVideoFiles(req: MedusaRequest) {
  const files = (req as unknown as { files?: VideoFile[] | Record<string, VideoFile[]> }).files
  if (!files) return []
  return Array.isArray(files) ? files : Object.values(files).flat()
}

function cleanupVideoTempFiles(req: MedusaRequest) {
  return Promise.all(
    uploadedVideoFiles(req)
      .map((file) => file.path)
      .filter((filePath): filePath is string => Boolean(filePath))
      .map((filePath) => removeEventVideoTempFile(filePath)),
  )
}

/**
 * Traduce los errores de `multer` a respuestas JSON explícitas: 413 cuando el
 * archivo excede 100 MB y 400 cuando el formulario no trae exactamente un
 * archivo. La comprobación de `Content-Length` responde antes de leer el cuerpo.
 *
 * Además aplica un rate limit por usuario/IP y un lock en proceso: una subida
 * de 100 MB a la vez. El lock se libera al terminar la respuesta y los archivos
 * temporales se eliminan tanto en éxito como en error o aborto del cliente.
 */
function jovyEventVideoMedia(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const declared = req.headers["content-length"]

  if (exceedsEventVideoUploadLimit(Array.isArray(declared) ? declared[0] : declared)) {
    res.status(413).json({ type: "invalid_data", message: "El archivo supera el límite de 100 MB." })
    return
  }

  const actorId = (req as RequestWithAuthContext).auth_context?.actor_id
  const rateKey = actorId ? `user:${actorId}` : `ip:${req.ip ?? "unknown"}`
  const rate = consumeEventVideoUpload(rateKey)
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSeconds))
    res.status(429).json({
      type: "invalid_data",
      message: "Demasiadas subidas de vídeo; intenta de nuevo más tarde.",
    })
    return
  }

  const lockToken = acquireEventVideoUploadLock()
  if (!lockToken) {
    res.status(429).json({
      type: "invalid_data",
      message: "Ya hay una subida de vídeo en curso; espera a que termine.",
    })
    return
  }

  const release = () => releaseEventVideoUploadLock(lockToken)
  const cleanup = () => void cleanupVideoTempFiles(req)
  // `finish` cubre la respuesta normal y `close` el aborto del cliente. Ambos
  // son idempotentes (`force` y token), así que no importa que se disparen dos.
  res.once("finish", release)
  res.once("close", release)
  res.once("finish", cleanup)
  res.once("close", cleanup)

  jovyEventVideoUpload.array("files", 1)(req as never, res as never, (error: unknown) => {
    if (!error) {
      next()
      return
    }

    void cleanup()
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === "LIMIT_FILE_SIZE"
      res.status(tooLarge ? 413 : 400).json({
        type: "invalid_data",
        message: tooLarge
          ? "El archivo supera el límite de 100 MB."
          : "Se requiere un solo vídeo MP4/WebM o GIF",
      })
      return
    }

    next(error)
  })
}

/**
 * Emite un evento interno cuando una mutación Admin ya respondió con éxito.
 * El subscriber decide si hay storefront configurado y firma la entrega. Se
 * registra después de `authorizeJovyAdmin`, así una petición no autorizada no
 * genera eventos.
 */
function notifyContentChange(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
) {
  const requestPath = req.originalUrl ?? req.url

  if (!isContentRevalidationRequest(req.method, requestPath)) {
    next()
    return
  }

  res.once("finish", () => {
    if (res.statusCode < 200 || res.statusCode >= 400) return

    const source = `${req.method} ${requestPath.split("?")[0]}`
    try {
      const eventBus = req.scope.resolve(Modules.EVENT_BUS)
      void eventBus
        .emit([
          {
            name: CONTENT_REVALIDATION_EVENT,
            data: { tags: [CONTENT_REVALIDATION_TAG], source },
          },
        ])
        .catch((error: unknown) => {
          const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
          logger.warn(
            `[content-revalidation] no se pudo emitir el evento (${error instanceof Error ? error.name : "error desconocido"}).`,
          )
        })
    } catch (error) {
      const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
      logger.warn(
        `[content-revalidation] event bus no disponible (${error instanceof Error ? error.name : "error desconocido"}).`,
      )
    }
  })

  next()
}

/**
 * El alta HTTP de producto exige familia. `additionalDataValidator` solo valida
 * el objeto cuando viene; esta guarda cubre el caso de un cliente que omite
 * `additional_data` por completo.
 */
function requireProductFamily(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
) {
  const familyId = (req.body as { additional_data?: { family_id?: unknown } } | undefined)
    ?.additional_data?.family_id

  if (typeof familyId !== "string" || !familyId.trim()) {
    res.status(400).json({
      message: "La familia es obligatoria para crear un producto",
      errors: { fieldErrors: { family_id: ["Selecciona una familia"] } },
    })
    return
  }

  next()
}

const adminAuthRateLimit = createAuthRateLimit("admin")
const customerAuthRateLimit = createAuthRateLimit("customer")

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    {
      matcher: "/auth/user/emailpass",
      method: ["POST"],
      middlewares: [adminAuthRateLimit],
    },
    {
      matcher: "/auth/customer/emailpass",
      method: ["POST"],
      middlewares: [customerAuthRateLimit],
    },
    {
      matcher: "/auth/customer/emailpass/reset-password",
      method: ["POST"],
      middlewares: [customerAuthRateLimit],
    },
    // El alta nativa puede enviar la familia en `additional_data`; el hook de
    // `createProductsWorkflow` crea el Module Link después de crear el producto.
    {
      matcher: "/admin/products",
      method: ["POST"],
      middlewares: [requireProductFamily],
      additionalDataValidator: {
        // Obligatorio para el alta HTTP: el wizard envía la familia y el hook
        // crea el Module Link. Los scripts internos usan workflows y no pasan
        // por este validador.
        family_id: z.string().trim().min(1).max(255),
      },
    },
    ...customerListMiddlewares,
    ...customerNoticeMiddlewares,
    ...productRatingMiddlewares,
    ...restockSubscriptionMiddlewares,
    // Toda la API Store comparte la política de medios del Admin: las URLs
    // internas persistidas salen como rutas root-relative válidas para
    // cualquier hostname de acceso.
    {
      matcher: "/store/*",
      middlewares: [normalizeMediaUrls],
    },
    {
      matcher: "/store/products",
      method: ["GET"],
      middlewares: [filterRestrictedProducts],
    },
    {
      matcher: "/store/products/:id",
      method: ["GET"],
      middlewares: [filterRestrictedProducts],
    },
    {
      matcher: "/store/product-variants",
      method: ["GET"],
      middlewares: [filterRestrictedProductVariants],
    },
    {
      matcher: "/store/product-variants/:id",
      method: ["GET"],
      middlewares: [filterRestrictedProductVariants],
    },
    {
      matcher: "/store/collections",
      method: ["GET"],
      middlewares: [filterRestrictedProductRelations],
    },
    {
      matcher: "/store/collections/:id",
      method: ["GET"],
      middlewares: [filterRestrictedProductRelations],
    },
    {
      matcher: "/store/product-categories",
      method: ["GET"],
      middlewares: [filterRestrictedProductRelations],
    },
    {
      matcher: "/store/product-categories/:id",
      method: ["GET"],
      middlewares: [filterRestrictedProductRelations],
    },
    {
      matcher: "/store/product-tags",
      method: ["GET"],
      middlewares: [filterRestrictedProductRelations],
    },
    {
      matcher: "/store/product-tags/:id",
      method: ["GET"],
      middlewares: [filterRestrictedProductRelations],
    },
    {
      matcher: "/store/product-types",
      method: ["GET"],
      middlewares: [filterRestrictedProductRelations],
    },
    {
      matcher: "/store/product-types/:id",
      method: ["GET"],
      middlewares: [filterRestrictedProductRelations],
    },
    {
      matcher: "/store/payment-collections",
      method: ["POST"],
      middlewares: [validateCartPayment],
    },
    {
      matcher: "/store/payment-collections/:id/payment-sessions",
      method: ["POST"],
      middlewares: [validateCartPayment],
    },
    {
      matcher: "/store/payment-collections/:id/payment-sessions/:session_id",
      method: ["POST"],
      middlewares: [validateCartPayment],
    },
    {
      matcher: "/store/orders/:id",
      methods: ["GET"],
      middlewares: [
        authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }),
        ensureOwnedStoreOrder,
        sanitizeGuestOrderResponse,
      ],
    },
    // La autenticación nativa de `/admin` ya se ejecutó; aquí solo se autoriza.
    // Reautenticar por duplicado rompía las lecturas del shell del Admin.
    {
      matcher: '/admin/*',
      middlewares: [authorizeJovyAdmin, normalizeMediaUrls, notifyContentChange],
    },
    {
      method: ["POST"],
      matcher: "/admin/jovy/marketing/media",
      middlewares: [
        // Multer is the official Medusa mechanism for multipart API routes.
        jovyImageUpload.array("files", 1),
      ],
    },
    {
      method: ["POST"],
      matcher: "/admin/jovy/brand/logos/media",
      middlewares: [jovyLogoImageMedia],
    },
    {
      method: ["POST"],
      matcher: "/admin/jovy/product-card-visual/media",
      middlewares: [jovyProductVisualMedia],
    },
    {
      method: ["POST"],
      matcher: "/admin/jovy/events/media/video",
      middlewares: [jovyEventVideoMedia],
    },
    {
      method: ['POST'],
      matcher: '/store/search',
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: { filters: storeSearchRestrictions },
          },
        }),
      ],
    },
  ],
})
