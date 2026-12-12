import { Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"

import { adminRequest } from "@admin/shared/lib/admin-api"

type NavItem = {
  id: string
  label: string
  path: string
  children?: NavItem[]
}

type NavGroup = {
  id: string
  label: string
  kind: "native" | "jovy" | "settings"
  items: NavItem[]
}

function ModuleList({ items, depth = 0 }: { items: NavItem[]; depth?: number }) {
  return (
    <ul className={depth ? "mt-1 ml-3 grid gap-1 border-l border-ui-border-base pl-3" : "mt-2 grid gap-1"}>
      {items.map((item) => (
        <li key={`${depth}:${item.id}`}>
          <a
            href={item.path}
            className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover text-sm underline-offset-4 hover:underline"
          >
            {item.label}
          </a>
          {item.children?.length ? <ModuleList items={item.children} depth={depth + 1} /> : null}
        </li>
      ))}
    </ul>
  )
}

/**
 * Punto de entrada amable cuando no hay una última ruta válida. No se muestra
 * en el sidebar: solo se llega desde la redirección del widget de navegación.
 *
 * Vive en `features/` para que la página de ruta siga siendo un contenedor
 * delgado, como exige la prueba de arquitectura del Admin.
 */
export const WelcomePage = () => {
  const [groups, setGroups] = useState<NavGroup[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    adminRequest<{ groups: NavGroup[] }>("/admin/jovy/authz/navigation")
      .then((result) => {
        if (active) setGroups(result.groups)
      })
      .catch(() => {
        if (active) setError("No se pudieron cargar tus módulos.")
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="flex flex-col gap-y-4">
      <Container className="p-6">
        <p className="text-ui-fg-subtle text-[10px] font-bold tracking-[0.3em] uppercase">
          JovyCandy · Admin
        </p>
        <Heading level="h1" className="mt-2">
          Bienvenido
        </Heading>
        <Text size="small" className="text-ui-fg-subtle mt-1">
          Elige un módulo para empezar. Solo verás las áreas que tu rol permite.
        </Text>
      </Container>

      <Container className="p-0">
        <div className="border-ui-border-base border-b p-4 sm:p-6">
          <Heading level="h2" className="text-base">
            Tus módulos
          </Heading>
          <Text size="small" className="text-ui-fg-subtle mt-1">
            Los accesos se administran desde Configuraciones → Accesos y permisos.
          </Text>
        </div>
        {error ? (
          <Text role="alert" size="small" className="text-ui-fg-error p-4 sm:p-6">
            {error}
          </Text>
        ) : groups.length === 0 ? (
          <Text role="status" size="small" className="text-ui-fg-subtle p-4 sm:p-6">
            Cargando módulos…
          </Text>
        ) : (
          <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-6">
            {groups.map((group) => (
              <section key={group.id}>
                <Text size="xsmall" weight="plus" className="text-ui-fg-subtle uppercase tracking-wide">
                  {group.label}
                </Text>
                <ModuleList items={group.items} />
              </section>
            ))}
          </div>
        )}
      </Container>
    </div>
  )
}
