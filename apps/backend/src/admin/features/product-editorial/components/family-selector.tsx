import { Badge, Button, Text, toast } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { errorMessage } from "@admin/shared/lib/admin-api"
import {
  listProductFamilyOptions,
  setProductFamily,
  type ProductFamilyOption,
} from "../api"
import { labelClass, selectClass } from "./editorial-styles"

type FamilySummary = { id: string; slug: string; name: string } | null

type FamilySelectorProps = {
  productId: string
  family: FamilySummary
  familyLinked: boolean
  canUpdate: boolean
  onChanged: () => void | Promise<void>
}

/**
 * Selector de la familia canónica del producto. Escribe el Module Link sin
 * tocar el producto comercial; la ficha editorial solo refleja el resultado.
 */
export const FamilySelector = ({
  productId,
  family,
  familyLinked,
  canUpdate,
  onChanged,
}: FamilySelectorProps) => {
  const [options, setOptions] = useState<ProductFamilyOption[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [value, setValue] = useState(family?.id ?? "")

  useEffect(() => {
    setValue(family?.id ?? "")
  }, [family?.id])

  useEffect(() => {
    let active = true
    setLoading(true)
    void listProductFamilyOptions()
      .then((families) => {
        if (active) setOptions(families)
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

  const selectableOptions = useMemo(() => {
    if (!family || options.some((option) => option.id === family.id)) return options
    return [{ ...family, active: false }, ...options]
  }, [family, options])

  const changeFamily = async (nextId: string) => {
    const previous = value
    setValue(nextId)
    setSaving(true)
    setError(null)
    try {
      await setProductFamily(productId, nextId || null)
      toast.success(nextId ? "Familia actualizada." : "Producto sin familia.")
      await onChanged()
    } catch (changeError) {
      setValue(previous)
      const message = errorMessage(changeError, "No se pudo asignar la familia.")
      setError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-y-1">
      <label htmlFor="editorial-family" className={labelClass}>
        Familia / línea
      </label>
      <select
        id="editorial-family"
        aria-label="Familia del producto"
        className={`${selectClass} w-full`}
        value={value}
        disabled={!canUpdate || loading || saving}
        onChange={(event) => void changeFamily(event.target.value)}
        data-testid="editorial-family-select"
      >
        <option value="">{loading ? "Cargando familias…" : "Sin familia"}</option>
        {selectableOptions.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
            {option.active ? "" : " (inactiva)"}
          </option>
        ))}
      </select>

      {!canUpdate ? (
        <Text size="xsmall" className="text-ui-fg-subtle">
          No tienes permiso para cambiar la familia.
        </Text>
      ) : value && !familyLinked ? (
        <div className="flex flex-wrap items-center gap-1.5" role="status">
          <Badge size="2xsmall" color="orange">
            Derivada de categoría
          </Badge>
          <Text size="xsmall" className="text-ui-fg-subtle">
            Fíjala para que cuente como vínculo explícito.
          </Text>
          <Button
            type="button"
            size="small"
            variant="secondary"
            isLoading={saving}
            onClick={() => void changeFamily(value)}
          >
            Fijar familia
          </Button>
        </div>
      ) : value ? (
        <Text size="xsmall" className="text-ui-fg-subtle">
          Define el logo y el carrusel donde aparece el producto.
        </Text>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5" role="status">
          <Badge size="2xsmall" color="orange">
            Sin familia
          </Badge>
          <Text size="xsmall" className="text-ui-fg-subtle">
            No aparecerá en el carrusel hasta asignarla.
          </Text>
        </div>
      )}

      {error && (
        <Text size="xsmall" className="text-ui-fg-error" role="alert">
          {error}
        </Text>
      )}
    </div>
  )
}
