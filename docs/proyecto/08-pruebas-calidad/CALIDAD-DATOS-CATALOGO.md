# Calidad de datos del catálogo

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** consulta no destructiva sobre la demo autorizada
**Alcance:** base `jovycandy_demo` en el entorno Docker compartido, commit `cf44962`.
**Referencias:** [modelo comercial](../05-documentacion-funcional/MODELO-COMERCIAL-PRODUCTO.md), [reporte 11 dic](../../115-REPORTE-ESTADO-2026-12-11.md), [preparación demo](../../116-DEMO-VALIDACION-2026-12-11.md).
**Limitaciones:** los conteos son del entorno autorizado, no de producción; no se limpiaron datos.

## Conteos vigentes

| Métrica | Valor |
|---|---:|
| Productos no eliminados | 60 |
| Productos publicados | 60 |
| Productos en borrador | 0 |
| Variantes | 120 |
| Variantes con peso | 112 |
| Variantes sin peso | 8 |
| Familias | 39 |
| Familias activas | 39 |
| Familias DEMO | 5 |
| Familias vacías | 9 |
| Familias sin logo | 33 |
| Logos | 6 |
| Vínculos logo-familia | 6 |
| Fichas editoriales | 60 |
| Fichas publicadas | 60 |
| Fichas huérfanas | 0 |
| Vínculos producto-familia | 60 |
| Productos sin familia | 0 |
| Categorías de catálogo | 6 |
| Categorías mapeadas a Medusa | 6 |
| Handles duplicados | 0 |
| Slugs de familia duplicados | 0 |
| Productos sin thumbnail | 0 |

## Conciliación con el 11 de diciembre

El reporte inicial registraba 60 productos, 120 variantes, 39 familias, 6 logos y **120 variantes sin peso**. La preparación posterior informó **112 variantes con peso** y **8 presentaciones por pieza pendientes**. La consulta actual confirma ese estado:

- 112 con peso;
- 8 sin peso;
- 0 productos sin familia;
- 0 fichas huérfanas.

No se reutilizan los 120 sin peso como estado vigente.

## Variantes sin peso

| Producto | Presentación | SKU |
|---|---|---|
| Acirrico | 10 piezas | `JOVY-JOVY-ACIRRICO` |
| Acirrico Fire | 10 piezas | `JOVY-JOVY-ACIRRICO-FIRE` |
| Fruit Roll Jovy | 48 piezas | `JOVY-JOVY-FRUIT-ROLL` |
| Limonazo | 10 piezas | `JOVY-JOVY-LIMONAZO` |
| Paleta Elote Revolcado | 11 piezas | `JOVY-JOVY-PALETA-ELOTE-REVOLCADO` |
| Paleta Mango Revolcado | 10 piezas | `JOVY-JOVY-PALETA-MANGO-REVOLCADO` |
| Paleta Pika Slice Sandía | 11 piezas | `JOVY-JOVY-PIKA-SLICE-SANDIA` |
| Variedad de Fruit Roll | 20 piezas | `JOVY-JOVY-FRUIT-ROLL-VARIEDAD` |

Son presentaciones por pieza; el peso puede no ser el dato comercial correcto. La decisión corresponde a negocio: peso, piezas o ambos.

## Familias DEMO y vacías

Las 5 familias `DEMO Comercial ...` / `DEMO Familia editorial ...` están activas y sin productos. Las otras 4 familias vacías son `Merch`, `Pants`, `Shirts` y `Sweatshirts` (líneas de apparel sin catálogo cargado).

## Logos y medios

- 6 logos, 6 vínculos logo-familia.
- 33 familias sin logo; el storefront usa el nombre como fallback tipográfico.
- 0 productos sin thumbnail.
- Los thumbnails son rutas locales o URLs; no se detectaron productos sin imagen principal.

## Visible frente a administrativo

Los 60 productos están `published` y tienen familia; las 60 fichas están `published`. Eso no implica que los 60 sean comprables: la elegibilidad depende de canal, precio, stock, modo comercial y reglas de Store. La consulta no sustituye una prueba de compra por producto.

## Decisiones de negocio

1. Definir peso/piezas para las 8 presentaciones.
2. Decidir si las 5 familias DEMO se eliminan/archivan o se usan como fixtures.
3. Decidir si `Merch`, `Pants`, `Shirts` y `Sweatshirts` se publican o se retiran.
4. Asignar logos a las 33 familias o aceptar fallback tipográfico.
5. Ratificar la taxonomía de 6 categorías y la relación familia/categoría.
6. Definir si “producto visible” debe exigir stock o solo publicación.

## Límites

- No se ejecutó limpieza ni migración de datos.
- No se midió conversión, ventas ni inventario físico.
- Los conteos son de la demo compartida y pueden cambiar con nuevas campañas.
- No se declara que los 60 productos sean vendibles en producción.
