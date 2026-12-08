import { NextResponse, type NextRequest } from "next/server"

import { defaultLocale, locales } from "@/lib/i18n"

const PUBLIC_FILE = /\.[^/]+$/

/**
 * Con `cacheComponents` la página envía primero su shell con estado 200 y el
 * `notFound()` posterior solo cambia el HTML. Para que un enlace invitado
 * inválido responda 404 real, la comprobación se hace aquí, antes de que
 * empiece el streaming. Ver `loading.js#status-codes` en la documentación de
 * Next.js.
 */
const GUEST_ORDER_PATH = /^\/(es|en)\/pedido\/([^/]+)\/?$/
// Segmentos estáticos dentro de /pedido que no son pedidos.
const RESERVED_ORDER_SEGMENTS = new Set(["recuperar", "no-disponible"])
const ORDER_ID = /^order_[A-Za-z0-9]+$/
const LOOKUP_TIMEOUT_MS = 4_000

const BACKEND_URL = (
  process.env.MEDUSA_BACKEND_URL ??
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ??
  "http://127.0.0.1:9000"
).replace(/\/$/, "")

const PUBLISHABLE_KEY = process.env.MEDUSA_PUBLISHABLE_API_KEY ?? ""

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/assets") ||
    pathname.startsWith("/videos") ||
    pathname.startsWith("/brand") ||
    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next()
  }

  const guestOrder = GUEST_ORDER_PATH.exec(pathname)
  if (guestOrder && !RESERVED_ORDER_SEGMENTS.has(guestOrder[2])) {
    return validateGuestOrder(request, guestOrder[1], guestOrder[2])
  }

  const firstSegment = pathname.split("/")[1]
  if (locales.includes(firstSegment as (typeof locales)[number])) {
    return NextResponse.next()
  }

  const url = request.nextUrl.clone()
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`
  return NextResponse.redirect(url)
}

async function validateGuestOrder(request: NextRequest, locale: string, id: string) {
  const token = request.nextUrl.searchParams.get("token")
  if (!token || !ORDER_ID.test(id)) {
    return guestNotFound(request, locale)
  }

  try {
    const response = await fetch(
      `${BACKEND_URL}/store/orders/${encodeURIComponent(id)}?fields=id`,
      {
        headers: {
          accept: "application/json",
          "x-publishable-api-key": PUBLISHABLE_KEY,
          "x-order-access-token": token,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
      },
    )
    if (!response.ok) {
      return guestNotFound(request, locale)
    }
  } catch {
    // Si el backend no responde, la página conserva su propio manejo del error.
  }

  return NextResponse.next()
}

function guestNotFound(request: NextRequest, locale: string) {
  return NextResponse.rewrite(new URL(`/${locale}/pedido/no-disponible`, request.url), { status: 404 })
}

export const config = {
  matcher: ["/((?!api|_next|assets|videos|brand|.*\\..*).*)"],
}
