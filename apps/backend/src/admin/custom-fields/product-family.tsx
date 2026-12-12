import { Text } from "@medusajs/ui"
import { z } from "@medusajs/framework/zod"
import { useEffect, useState, type ChangeEvent, type Ref } from "react"
import { adminRequest, errorMessage } from "@admin/shared/lib/admin-api"
import { isVisibleDemoFamily } from "@admin/shared/lib/visible-families"

type FamilyOption = {
  id: string
  slug: string
  name: string
  active: boolean
  product_ids?: string[]
}

type FamilyFieldProps = {
  value?: string | null
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void
  onBlur?: () => void
  name?: string
  ref?: Ref<HTMLSelectElement>
  placeholder?: string
}

/**
 * Campo de familia para el alta nativa. El valor viaja en
 * `additional_data.family_id`; el backend crea el Module Link al confirmar el
 * producto. La validación del formulario impide crear sin familia.
 */
const FamilyField = ({
  value,
  onChange,
  onBlur,
  name,
  ref,
  placeholder,
}: FamilyFieldProps) => {
  const [families, setFamilies] = useState<FamilyOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void adminRequest<{ families: FamilyOption[] }>("/admin/jovy/catalogue/families")
      .then((result) => {
        if (active) {
          setFamilies(
            result.families.filter((family) => family.active && isVisibleDemoFamily(family)),
          )
        }
      })
      .catch((loadError) => {
        if (!active) return
        setError(errorMessage(loadError, "No se pudieron cargar las familias."))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="flex flex-col gap-y-1">
      <select
        ref={ref}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        onBlur={onBlur}
        disabled={loading}
        aria-label="Familia del producto"
        className="border-ui-border-base bg-ui-bg-field text-ui-fg-base focus-visible:ring-ui-border-interactive h-8 w-full rounded-md border px-2 text-sm focus-visible:ring-2"
      >
        <option value="" disabled>
          {loading ? "Cargando familias…" : (placeholder ?? "Selecciona una familia")}
        </option>
        {families.map((family) => (
          <option key={family.id} value={family.id}>
            {family.name}
          </option>
        ))}
      </select>
      {error && (
        <Text size="xsmall" className="text-ui-fg-error" role="alert">
          {error}
        </Text>
      )}
    </div>
  )
}

/**
 * Helper local equivalente a `unstable_defineCustomFieldsConfig`. El plugin de
 * Vite lo detecta estáticamente por el nombre de la llamada; el SDK instalado
 * todavía no exporta el helper.
 */
const unstable_defineCustomFieldsConfig = <T,>(config: T): T => config

export default unstable_defineCustomFieldsConfig({
  model: "product",
  link: "product.$link",
  forms: [
    {
      zone: "create",
      tab: "general",
      fields: {
        family_id: {
          component: FamilyField,
          defaultValue: "",
          validation: z.string().trim().min(1, "Selecciona una familia"),
          label: "Familia / línea",
          description:
            "Define el logo y el carrusel donde aparecerá el producto. Es obligatoria para crearlo.",
          placeholder: "Selecciona una familia",
        },
      },
    },
  ],
})
