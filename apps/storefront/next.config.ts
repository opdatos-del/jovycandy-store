import type { NextConfig } from "next";

const distDir = process.env.JOVY_NEXT_DIST_DIR?.trim()

const nextConfig: NextConfig = {
  output: "standalone",
  ...(distDir ? { distDir } : {}),
  devIndicators: false,
  // AUD-04: no exponer la tecnología del servidor en cada respuesta.
  poweredByHeader: false,
  // Desarrollo local por HTTP en Windows: el navegador puede abrir el sitio
  // como localhost o 127.0.0.1 y ambos hosts deben compartir HMR.
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  logging: {
    // Estas URLs pueden llevar tokens de pedido, Stripe o verificación.
    incomingRequests: {
      ignore: [
        /\/checkout\/retorno(?:[/?]|$)/,
        /\/pedido\/(?!recuperar|no-disponible)(?:[/?]|$)/,
        /\/checkout\/confirmacion(?:[/?]|$)/,
      ],
    },
  },
  headers() {
    const noReferrer = [{ key: "Referrer-Policy", value: "no-referrer" }]
    return [
      { source: "/:locale/checkout/retorno", headers: noReferrer },
      { source: "/:locale/checkout/confirmacion", headers: noReferrer },
      { source: "/:locale/pedido/:path*", headers: noReferrer },
    ]
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
