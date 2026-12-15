# Modelo comercial del producto

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** implementado; modelo contrastado con código
**Alcance:** producto B2C, variantes, familia, ficha editorial y publicación.
**Referencias:** [D07](../13-refinamiento-v3/diagramas/datos/D07.svg), [D29](../13-refinamiento-v3/diagramas/datos/D29.svg), [D38](../13-refinamiento-v3/diagramas/datos/D38.svg), [calidad de datos](../08-pruebas-calidad/CALIDAD-DATOS-CATALOGO.md).
**Limitaciones:** no se duplica el modelo de Medusa; el ER completo vive en D07/D29.

## Autoridad de datos

| Dato | Autoridad | Relación |
|---|---|---|
| Producto, título, handle, estado | Product Module | Tabla `product`. |
| Variante / presentación | Product Module | `product_variant`; una o varias por producto. |
| SKU, precio, moneda | Product Module | Variante y price set; MXN en la región. |
| Inventario y stock locations | Inventory Module | Niveles por ubicación; no se copian a Jovy. |
| Categorías / colecciones | Product Module | Asociaciones nativas. |
| Sales channels | Medusa | El producto debe estar en el canal vendible. |
| Familia comercial | `jovy-catalogue` | `jovy_product_family` + Module Link. |
| Ficha editorial | `jovy-product-editorial` | Datos de presentación; no reemplaza precio/SKU. |
| Logos | `jovy-brand` | Logo y vínculo a familias; File Module para medios. |
| Imágenes | File Module / metadata | Thumbnail y recursos; el storefront solo recibe URL. |

## Producto, variante y presentación

El alta nativa crea producto y variantes. La presentación visible puede ser “250 g”, “1 kg” o “10 piezas”. `product_variant.weight` es el peso capturado; no todas las presentaciones por pieza tienen peso definido. El storefront muestra presentaciones y precios desde Medusa; no inventa stock ni precio.

## Familia y Module Link

La familia no es una FK física del producto. Se guarda en `jovy_product_family` y se une mediante el Module Link `jovy_product_family ↔ product`.

- **Alta HTTP:** `POST /admin/products` exige `additional_data.family_id`; el middleware `requireProductFamily` rechaza si falta y el hook `productsCreated` verifica que la familia exista/esté activa y crea el link.
- **Edición:** `PUT /admin/jovy/catalogue/products/:productId/family` usa `setProductFamilyWorkflow`; descarta el link anterior, crea el nuevo y compensa si falla.
- **Sincronización:** `planProductFamilyLinks` nunca reemplaza una familia existente; reporta conflicto.
- **Regla:** “un producto, como máximo una familia” se aplica en workflow/sync, **no** es una restricción física de PostgreSQL.

## Ficha editorial

La ficha contiene gramaje, certificaciones, `sort_order`, `is_new`, estado editorial, `published_at`, modo comercial y `publish_issues`. No duplica SKU, precio, stock ni variantes.

Estados: `draft`, `published`, `archived`. La publicación exige producto comercial, familia activa y imagen principal. Una ficha puede existir sin familia derivada, pero el panel advierte y bloquea la publicación hasta fijar el link. `family_linked=false` indica que la familia viene de categoría y no del link explícito.

## Ciclo de publicación

1. Producto creado en Medusa con familia obligatoria.
2. Ficha editorial creada/actualizada.
3. Gate: familia activa, imagen, producto `published`.
4. `editorial_status=published` y `published_at`.
5. Store API proyecta solo productos publicados/vendibles.
6. Revalidación de contenido actualiza el storefront.

Archivar retira de la vista pública sin borrar el producto. Eliminar la ficha es lógico y se puede restaurar.

## Logos y medios

`jovy_brand_logo` se vincula a familias con `jovy_brand_logo_family`. El logo puede aplicar a una familia o a todas si no tiene vínculos. El File Module conserva el archivo; el storefront recibe URL pública. La ausencia de logo no bloquea la publicación: se usa el nombre de la familia.

## Catálogo y filtros

`catalog-url.ts` persiste en la URL:

- `categoria`, `q`, `familia`, `gramaje`, `certificacion`;
- `modo` (`SELLABLE`, `CATALOG_ONLY`, `ALL`);
- `nuevos=1`;
- `orden` (`featured`, `name-asc`, `name-desc`, `newest`);
- `pagina` (máximo 9999).

La página usa `history.pushState` para filtros y búsqueda con debounce; recargar conserva la query. Los conteos se recalculan con los filtros activos. El carrusel de familias (`category-explorer.tsx`) agrupa por familia, ordena por peso y usa logo CMS o preset local; si no hay logo, muestra el nombre.

## Evidencia y límites

- Implementación: hooks `product-family.ts`, workflow `jovy-catalogue/product-family.ts`, ruta `.../family/route.ts`, `product-editorial` y `catalog-url.ts`.
- Estado de datos actual: 60 productos, 120 variantes, 39 familias, 60 links, 6 logos; 8 variantes sin peso.
- No se implementó CRUD nuevo de familias, campos nutrimentales ni reglas de logo en esta campaña.
- No se declara que la regla de una familia sea una restricción de base de datos.
- La publicación y la visibilidad dependen de la categoría/familia y del estado comercial; el detalle de calidad está en el documento de datos.
