import { Badge, Button, Switch, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type { CatalogueCategory, CatalogueFamily, MedusaCategory } from "../types"

const countLabel = (count: number) => `${count} ${count === 1 ? "producto" : "productos"}`

export function CategoryStatus({ category }: { category: CatalogueCategory }) {
  if (category.coming_soon) return <Badge color="orange">Próximamente</Badge>
  if (!category.active) return <Badge color="grey">Inactiva</Badge>
  return <Badge color="green">Activa</Badge>
}

export function CategoryCardImage({
  imageUrl,
  name,
}: {
  imageUrl: string | null
  name: string
}) {
  // Una URL rota no debe reservar un bloque gris: la imagen solo ocupa espacio
  // cuando existe y carga; al fallar se oculta sin dejar hueco.
  const [imageFailed, setImageFailed] = useState(false)
  useEffect(() => setImageFailed(false), [imageUrl])
  const showImage = Boolean(imageUrl) && !imageFailed
  if (!showImage || !imageUrl) return null

  return (
    <img
      src={imageUrl}
      alt={`Imagen de ${name}`}
      className="jovy-card-media"
      onError={() => setImageFailed(true)}
    />
  )
}

type CategoryCardComingSoonProps = {
  category: CatalogueCategory
  titleId: string
  comingSoonPending: boolean
  canUpdate: boolean
  onToggleComingSoon: () => void
}

export function CategoryCardComingSoon({
  category,
  titleId,
  comingSoonPending,
  canUpdate,
  onToggleComingSoon,
}: CategoryCardComingSoonProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-ui-border-base pt-3">
      <Text size="xsmall" className="text-ui-fg-subtle uppercase">
        {"Próximamente:"}
      </Text>
      <div className="flex items-center gap-4">
        <Badge color={category.coming_soon ? "orange" : "grey"}>
          {category.coming_soon ? "SÍ" : "NO"}
        </Badge>
        <span className="jovy-switch-hit">
          <Switch
            aria-label="Próximamente"
            aria-describedby={titleId}
            checked={category.coming_soon}
            disabled={comingSoonPending || !canUpdate}
            onCheckedChange={onToggleComingSoon}
          />
        </span>
      </div>
    </div>
  )
}

export function CategoryCardCommercialDetails({
  linkedCategory,
  families,
  productCount,
}: {
  linkedCategory: MedusaCategory | undefined
  families: CatalogueFamily[]
  productCount: number
}) {
  return (
    <details className="jovy-card-details">
      <summary>
        Detalles comerciales
        {(linkedCategory || productCount > 0) && (
          <span className="text-ui-fg-subtle">
            {` · ${families.length}/${countLabel(productCount)}`}
          </span>
        )}
      </summary>
      <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
        <div>
          <Text size="xsmall" className="text-ui-fg-subtle">
            Categoría comercial
          </Text>
          <Text size="small" className="truncate">
            {linkedCategory?.name ?? "Sin vincular"}
          </Text>
        </div>
        <div className="text-right">
          <Text size="xsmall" className="text-ui-fg-subtle">
            Familias / productos
          </Text>
          <Text size="small">
            {families.length} / {countLabel(productCount)}
          </Text>
        </div>
      </div>
    </details>
  )
}

type CategoryCardActionsProps = {
  category: CatalogueCategory
  position: number
  total: number
  reordering: boolean
  canUpdate: boolean
  onMove: (direction: -1 | 1) => void
}

export function CategoryCardActions({
  category,
  position,
  total,
  reordering,
  canUpdate,
  onMove,
}: CategoryCardActionsProps) {
  if (!canUpdate) return null

  return (
    <div className="jovy-actions mt-auto flex flex-wrap gap-2 border-t border-ui-border-base pt-3">
      <Button
        size="small"
        variant="secondary"
        aria-label={`Subir ${category.name}`}
        disabled={position === 0 || reordering}
        onClick={() => onMove(-1)}
      >
        Subir
      </Button>
      <Button
        size="small"
        variant="secondary"
        aria-label={`Bajar ${category.name}`}
        disabled={position === total - 1 || reordering}
        onClick={() => onMove(1)}
      >
        Bajar
      </Button>
    </div>
  )
}
