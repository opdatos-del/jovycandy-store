import { Badge, Button, Heading, Text } from "@medusajs/ui"
import type { CatalogueCategory, CatalogueFamily, MedusaCategory } from "../types"
import {
  CategoryCardActions,
  CategoryCardCommercialDetails,
  CategoryCardComingSoon,
  CategoryCardImage,
  CategoryStatus,
} from "./category-card-parts"

type Props = {
  category: CatalogueCategory
  position: number
  total: number
  families: CatalogueFamily[]
  medusaCategories: MedusaCategory[]
  reordering: boolean
  comingSoonPending: boolean
  onEdit: () => void
  onMove: (direction: -1 | 1) => void
  onToggleComingSoon: () => void
  canUpdate: boolean
}

type Accent = { card: string; marker: string; badge: "orange" | "red" | "blue" | "green" | "grey" }

const accentByKey: Record<string, Accent> = {
  sazonador: {
    card: "border-orange-200 bg-gradient-to-b from-orange-50 to-ui-bg-base",
    marker: "bg-orange-500",
    badge: "orange",
  },
  chamoy: {
    card: "border-rose-200 bg-gradient-to-b from-rose-50 to-ui-bg-base",
    marker: "bg-rose-500",
    badge: "red",
  },
  gomitas_almidon: {
    card: "border-yellow-200 bg-gradient-to-b from-yellow-50 to-ui-bg-base",
    marker: "bg-yellow-500",
    badge: "orange",
  },
  dulces_paletas: {
    card: "border-pink-200 bg-gradient-to-b from-pink-50 to-ui-bg-base",
    marker: "bg-pink-500",
    badge: "red",
  },
  pinatero: {
    card: "border-blue-200 bg-gradient-to-b from-blue-50 to-ui-bg-base",
    marker: "bg-blue-500",
    badge: "blue",
  },
  gomitas_grenetina: {
    card: "border-emerald-200 bg-gradient-to-b from-emerald-50 to-ui-bg-base",
    marker: "bg-emerald-500",
    badge: "green",
  },
}

const fallbackAccent: Accent = {
  card: "border-ui-border-base bg-gradient-to-b from-ui-bg-subtle to-ui-bg-base",
  marker: "bg-ui-tag-neutral-icon",
  badge: "grey",
}

export const CatalogueCategoryCard = ({
  category,
  position,
  total,
  families,
  medusaCategories,
  reordering,
  comingSoonPending,
  onEdit,
  onMove,
  onToggleComingSoon,
  canUpdate,
}: Props) => {
  const titleId = `catalogue-title-${category.key}`
  const accent = accentByKey[category.key] ?? fallbackAccent
  const linkedCategory = medusaCategories.find((item) => item.id === category.medusa_category_id)
  const productCount = families.reduce((count, family) => count + family.product_ids.length, 0)
  const access = category.coming_soon || category.interaction_locked ? "Bloqueado" : "Disponible"

  return (
    <article
      data-testid={`catalogue-card-${category.key}`}
      data-jovy-accent={category.key}
      aria-labelledby={titleId}
      className={`jovy-container flex min-w-0 flex-col overflow-hidden rounded-xl border shadow-elevation-card-rest ${accent.card}`}
    >
      <div data-jovy-accent-marker className={`h-1.5 w-full ${accent.marker}`} aria-hidden />
      <CategoryCardImage imageUrl={category.image_resolved_url} name={category.name} />

      <div className="flex flex-1 flex-col gap-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-1">
              <Badge color={accent.badge}>{`#${position + 1}`}</Badge>
              <CategoryStatus category={category} />
            </div>
            <Heading level="h2" id={titleId} className="text-base">
              {category.name}
            </Heading>
          </div>
          {canUpdate && (
            <Button size="small" variant="secondary" aria-label={`Editar ${category.name}`} onClick={onEdit}>
              Editar
            </Button>
          )}
        </div>

        <Text
          size="small"
          leading="compact"
          className={`min-h-10 ${
            category.description ? "text-ui-fg-subtle" : "jovy-empty-note text-ui-fg-subtle"
          }`}
        >
          {category.description || "Sin descripción."}
        </Text>

        {/* La clave sigue siendo identidad contractual de las seis tarjetas, pero
            pasa a una línea atenuada en lugar de un panel de dos columnas. */}
        <div
          role="group"
          aria-label={`Clave ${category.key}, acceso Store ${access}`}
          className="jovy-card-meta flex flex-wrap items-center gap-x-2"
        >
          <Text size="xsmall" weight="plus" className="font-mono">
            {category.key}
          </Text>
          <span aria-hidden className="text-ui-fg-subtle">
            ·
          </span>
          <Text size="xsmall" className="text-ui-fg-subtle">
            {access}
          </Text>
        </div>

        {/* Jerarquía del admin histórico: etiqueta + indicador + switch. */}
        <CategoryCardComingSoon
          category={category}
          titleId={titleId}
          comingSoonPending={comingSoonPending}
          canUpdate={canUpdate}
          onToggleComingSoon={onToggleComingSoon}
        />

        {/* Los datos comerciales quedan plegados para no competir con la clave y el
            switch: se consultan a demanda y no ocupan espacio en reposo. */}
        <CategoryCardCommercialDetails
          linkedCategory={linkedCategory}
          families={families}
          productCount={productCount}
        />

        <CategoryCardActions
          category={category}
          position={position}
          total={total}
          reordering={reordering}
          canUpdate={canUpdate}
          onMove={onMove}
        />
      </div>
    </article>
  )
}
