"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { Card, buttonClass } from "@/components/ui/primitives"

/**
 * 404 localizado dentro del layout del sitio. El proxy redirige las rutas sin
 * idioma y los enlaces de pedido inválidos llegan aquí o a `/pedido/no-disponible`.
 */
export default function LocaleNotFound() {
  const pathname = usePathname()
  const locale = pathname.split("/")[1] === "en" ? "en" : "es"
  const spanish = locale === "es"

  return (
    <main id="contenido" tabIndex={-1} className="bg-jovy-cream pb-20 pt-28 sm:pt-32">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        <Card className="p-8 text-center sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-jovy-berry">404</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-jovy-ink sm:text-4xl">
            {spanish ? "Esta página no existe" : "This page doesn't exist"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-jovy-ink-soft">
            {spanish
              ? "Puede que el enlace haya cambiado o esté incompleto. Tu pedido y tu carrito siguen a salvo."
              : "The link may have changed or be incomplete. Your order and cart are still safe."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/${locale}`} className={buttonClass("primary", "md")}>
              {spanish ? "Ir al inicio" : "Go home"}
            </Link>
            <Link href={`/${locale}/catalogo`} className={buttonClass("secondary", "md")}>
              {spanish ? "Ver catálogo" : "Browse catalog"}
            </Link>
          </div>
          <p className="mt-6 text-sm text-jovy-ink-soft">
            {spanish ? "¿Buscas un pedido? " : "Looking for an order? "}
            <Link href={`/${locale}/pedido/recuperar`} className="font-medium text-jovy-ink underline underline-offset-4">
              {spanish ? "Recupéralo por correo" : "Recover it by email"}
            </Link>
          </p>
        </Card>
      </div>
    </main>
  )
}
