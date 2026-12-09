import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useEffect } from "react"

import { adminRequest } from "@admin/shared/lib/admin-api"
import { useJovyPermissions } from "@admin/shared/hooks/use-jovy-permissions"

type NavItem = {
  path: string
  children?: NavItem[]
}

type NavGroup = {
  items: NavItem[]
}

const LAST_PATH_KEY = "jovy:admin:last-path"
const WELCOME_PATH = "/app/welcome"
const STYLE_ID = "jovy-sidebar-permissions"
// Solo la primera aplicación por carga decide si redirige. Las navegaciones
// posteriores del SPA ya son intención explícita del usuario.
let initialNavigationHandled = false

/**
 * Filtra el sidebar y decide la primera ruta segura.
 *
 * Se genera CSS en lugar de tocar atributos del DOM porque React puede
 * reemplazar los nodos del menú en cada navegación. Es una mejora de UX: el
 * backend sigue autorizando cada petición.
 */
const SidebarPermissions = () => {
  const permissions = useJovyPermissions()

  useEffect(() => {
    if (permissions.loading) return
    let cancelled = false
    let allowed: Set<string> | null = null
    let observer: MutationObserver | null = null
    let scheduled = false

    const removeStyle = () => document.getElementById(STYLE_ID)?.remove()

    const apply = () => {
      if (!allowed) return
      allowed.add(WELCOME_PATH)
      const aside = document.querySelector("aside")
      if (!aside) return

      const permitted = (path: string) =>
        allowed!.has(path) || [...allowed!].some((entry) => entry.startsWith(`${path}/`))
      const current = location.pathname.replace(/\/$/, "") || "/app"

      if (!initialNavigationHandled) {
        initialNavigationHandled = true
        const last = localStorage.getItem(LAST_PATH_KEY)
        const lastAllowed = last && last !== WELCOME_PATH && permitted(last) ? last : null
        const isDefault = current === "/app" || current === "/app/orders"
        const target =
          lastAllowed && (isDefault || !permitted(current))
            ? lastAllowed
            : !permitted(current)
              ? WELCOME_PATH
              : null
        if (target && target !== current) {
          window.location.replace(target)
          return
        }
      }
      if (permitted(current) && current !== WELCOME_PATH) {
        localStorage.setItem(LAST_PATH_KEY, current)
      }

      const rules: string[] = []
      for (const link of aside.querySelectorAll<HTMLAnchorElement>('a[href^="/app"]')) {
        const href = (link.getAttribute("href") ?? "").split("?")[0].replace(/\/$/, "") || "/app"
        if (permitted(href)) continue
        const selector = href.replace(/"/g, '\\"')
        rules.push(`aside a[href="${selector}"]{display:none!important}`)
        rules.push(`aside div.w-full:has(> a[href="${selector}"]){display:none!important}`)
      }

      let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null
      if (!style) {
        style = document.createElement("style")
        style.id = STYLE_ID
        document.head.appendChild(style)
      }
      style.textContent = rules.join("\n")
    }

    const schedule = () => {
      if (scheduled) return
      scheduled = true
      // Sin requestAnimationFrame: en pestañas de fondo puede no ejecutarse.
      queueMicrotask(() => {
        scheduled = false
        apply()
      })
    }

    if (permissions.wildcard) {
      removeStyle()
      localStorage.removeItem(LAST_PATH_KEY)
      return
    }

    adminRequest<{ groups: NavGroup[] }>("/admin/jovy/authz/navigation")
      .then(({ groups }) => {
        if (cancelled) return
        allowed = new Set<string>()
        const walk = (item: NavItem, ancestors: string[]) => {
          allowed!.add(item.path)
          for (const ancestor of ancestors) allowed!.add(ancestor)
          for (const child of item.children ?? []) walk(child, [...ancestors, item.path])
        }
        for (const group of groups) for (const item of group.items) walk(item, [])
        observer = new MutationObserver(schedule)
        observer.observe(document.body, { childList: true, subtree: true })
        schedule()
      })
      .catch(() => {
        // Sin datos de navegación se deja el menú como está; no se rompe la UI.
      })

    return () => {
      cancelled = true
      observer?.disconnect()
    }
  }, [permissions.loading, permissions.wildcard])

  return <span data-jovy-sidebar-widget hidden />
}

export const config = defineWidgetConfig({
  zone: "topbar",
  id: "jovy-sidebar-permissions",
})

export default SidebarPermissions
