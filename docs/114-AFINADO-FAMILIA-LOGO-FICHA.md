# Afinado de Familia, Logo y Ficha editorial

**Estado:** PROPUESTO · **Ámbito:** Admin Jovy + capa de datos · **Fecha:** 2026-12-10

## Diagnóstico actual

| Pieza | Lo que ya existe | Lo que falta |
|---|---|---|
| Familia / línea | Modelo, API `GET/POST/PUT/DELETE`, reorder y schema Zod | Formulario Admin para crear/editar; asignación explícita producto → familia |
| Logo por familia | Formulario completo, recorte, selector de familias, activo, reorder | Reglas: familia obligatoria, un logo activo por familia, preview y filtro por familia |
| Ficha editorial | Gramaje, certificaciones, novedad, orden, modo comercial, publicación | Campos legales/comerciales: alérgenos, ingredientes, nutrimental, piezas, contenido neto |
| Vínculo producto → familia | Module Link y sync por script | Endpoint Admin para escribir el link desde el formulario |

Conclusión: no hay que inventar tres módulos nuevos. Hay que **completar la UI que falta** y **agregar campos** a lo que ya está.

---

## 1. Familia / línea

### Dónde va

Dentro de la pantalla existente `JovyCandy CMS → Catálogo`, con dos pestañas:

```text
Catálogo
  ├── Categorías   (tarjetas actuales)
  └── Familias     (nuevo)
```

No crear una pantalla separada. La familia pertenece al mismo dominio que la tarjeta de catálogo.

### Campos del formulario

| Campo | Tipo | Obligatorio | Nota |
|---|---|---|---|
| Nombre | texto 2-180 | Sí | Ej. Chamoy Bears |
| Slug | texto `a-z0-9-` | Sí | Ej. `mx-chamoy-bears` |
| Descripción | texto 2000 | No | Texto interno/editorial |
| Categoría comercial Medusa | select | No | Categoría amplia de la que se derivan productos |
| Preset de tarjeta | select | No | `jovy-default`, `jovy-gummies`, `jovy-swap`, `jovy-none` |
| Orden | entero ≥ 0 | Sí | Orden del carrusel |
| Activa | switch | Sí | Si no, no aparece en Store |
| Logo actual | lectura | No | Muestra logo vinculado y enlace a Logos |
| Productos vinculados | lectura | No | Conteo y enlace a productos filtrados |

### Acciones

- Crear familia.
- Editar nombre, descripción, categoría, preset, orden y activo.
- Reordenar con flechas.
- Archivar.
- Eliminar solo si no tiene productos ni logos vinculados. Si tiene, ofrecer archivar.

### Reglas

1. `slug` único. Una vez que la familia tiene productos o logo, el slug queda bloqueado; cambiarlo rompe enlaces y assets de respaldo.
2. `active = false` oculta la familia del carrusel, pero no borra sus productos.
3. Si se elimina una familia con productos, se debe reasignar primero.
4. La categoría comercial es opcional; sirve para derivar productos cuando no hay link explícito.

### El faltante real: asignar familia a un producto

Hoy el Module Link solo lo escribe el script de sincronización. Para que el Admin pueda añadir el dato:

- Nuevo endpoint: `PUT /admin/jovy/catalogue/products/:productId/family`
- Body: `{ "family_id": "jpf_..." }`
- Workflow:
  1. validar que la familia exista y esté activa,
  2. descartar el link anterior del producto,
  3. crear el link nuevo,
  4. emitir revalidación de `jovy-content`.
- Regla de negocio: **una familia activa por producto**.
- Un producto sin familia explícita sigue usando la categoría como fallback, pero el Admin debe mostrar una advertencia.

### Implementado (2026-12-10)

- `PUT /admin/jovy/catalogue/products/:productId/family` con workflow y compensación.
- Selector de familia en la sección `Catálogo` de la ficha editorial.
- Aviso `Sin familia` en el detalle y bloqueo de publicación hasta asignarla.
- Hook de `createProductsWorkflow` que acepta `additional_data.family_id`.
- Política de permisos `jovy_catalogue:update`.
- Campo `Familia / línea` en el paso `Detalles` del alta, con validación obligatoria.
  Vive en `src/admin/custom-fields/product-family.tsx` y usa la API experimental de
  custom fields que el plugin de Vite detecta por el nombre del helper.
- El alta HTTP exige `additional_data.family_id`: `POST /admin/products` sin familia
  devuelve `400`. Los scripts internos usan workflows y no pasan por esa guarda.

El SDK instalado no exporta `unstable_defineCustomFieldsConfig`; el archivo declara
un helper local con ese nombre para que el plugin lo reconozca estáticamente. El
valor viaja en `additional_data.family_id` y el hook crea el Module Link.

El campo quedó en `Detalles`, no en `Organizar`, porque la validación global del
formulario bloquea el avance y el error debe ser visible antes de `Continuar`.

### Dónde se elige en el producto

Dos opciones, elegir una:

| Opción | Ventaja | Desventaja |
|---|---|---|
| En la ficha editorial, sección Catálogo | Ya existe la sección y muestra la familia | Mezcla presentación con clasificación |
| En la barra de trabajo del producto | Visible desde el detalle | Hay que agregar un bloque nuevo |

Recomendación: **sección Catálogo de la ficha editorial**, porque el usuario ya ve ahí “Sin familia” y es el lugar natural para corregirlo.

---

## 2. Logo por familia

### Dónde va

Se queda en `JovyCandy CMS → Logos`, en el formulario actual.

### Campos actuales

| Campo | Estado |
|---|---|
| Slug | Ya existe |
| Nombre | Ya existe |
| Texto alternativo | Ya existe, pero es opcional |
| Archivo | Ya existe, PNG/JPEG/WebP/GIF, 20 MB |
| Encuadre | Ya existe |
| Familias canónicas | Ya existe |
| Activo en Store | Ya existe |
| Orden | Ya existe por flechas |

### Afinado propuesto

1. **Familia obligatoria.** Un logo sin familia nunca aparece en el carrusel. Bloquear guardado sin al menos una familia.
2. **Un logo activo por familia.** Si una familia ya tiene logo activo, mostrar advertencia y pedir confirmación para reemplazarlo. Evita que el carrusel elija uno al azar.
3. **Preview contextual.** Mostrar el logo como se verá en el carrusel: recorte, nombre de la familia y cantidad de productos.
4. **Texto alternativo obligatorio.** Accesibilidad y SEO. Si se deja vacío, autogenerar desde el nombre.
5. **Filtro por familia.** Hoy hay búsqueda, categoría y estado. Agregar select de familia.
6. **Guarda de borrado.** Si el logo es el único de su familia, advertir antes de eliminar.
7. **Formato recomendado.** Indicar “PNG/WebP con fondo transparente, preferentemente cuadrado”.

### Reglas

- `slug` único.
- `family_ids` mínimo 1.
- `enabled = false` oculta el logo, pero conserva la relación.
- Un logo puede aplicar a varias familias, pero cada familia debe tener un solo logo activo.
- El logo no guarda productos: el vínculo es familia → productos.

### Cambios de datos

No requiere columnas nuevas para v1. La validación “un logo activo por familia” se hace en API/workflow. Si más adelante se necesitan variantes (horizontal, monocromo), agregar `variant`.

---

## 3. Ficha editorial

### Dónde va

Se queda en el detalle del producto, en el widget editorial actual.

### Campos actuales

| Campo | Estado |
|---|---|
| Gramaje | Ya existe |
| Certificaciones | Ya existe (`SGS`, `OU Kosher`, `Halal`) |
| Orden | Ya existe |
| Novedad | Ya existe |
| Modo comercial | Ya existe (`catalog_only` / `sellable`) |
| Estado editorial | Ya existe |
| Familia / categorías | Solo lectura |

### Afinado propuesto

Reorganizar en cuatro bloques:

```text
1. Presentación editorial
   gramaje, contenido neto, piezas por empaque, orden, novedad

2. Información del producto
   ingredientes, alérgenos, información nutrimental

3. Certificaciones
   SGS, OU Kosher, Halal

4. Catálogo y publicación
   familia (editable), categorías, modo comercial, estado
```

### Campos nuevos

| Campo | Tipo | Obligatorio | Uso |
|---|---|---|---|
| `net_content` | texto 50 | Sí para vendible | “100 g”, “1 kg” |
| `pieces_per_package` | entero ≥ 1 | No | Piezas por empaque |
| `ingredients` | texto 2000 | Sí para vendible | Declaración de ingredientes |
| `allergens` | jsonb string[] | Sí para vendible | Lista cerrada |
| `nutrition` | jsonb | No | Información nutrimental |
| `storage` | texto 500 | No | Conservación |
| `shelf_life` | texto 100 | No | Vida de anaquel |

### Catálogo de alérgenos propuesto

```text
gluten, leche, huevo, soya, cacahuate, nuez, almendra,
avellana, pistacho, mariscos, pescado, sésamo, sulfitos
```

Lista cerrada, igual que las certificaciones. Agregar uno exige ampliar la constante y migrar.

### Reglas

1. Un producto `sellable` debe tener precio, stock o backorder, ingredientes y alérgenos.
2. Un producto `catalog_only` puede omitir ingredientes y alérgenos.
3. `gramaje` editorial no reemplaza `variant.weight`. Para vendibles manda el peso de la variante; `gramaje` queda para fichas informativas.
4. Los alérgenos no se escriben a mano: se seleccionan de la lista.
5. La familia se edita aquí y escribe el Module Link.

### Migración

Agregar columnas nullable a `jovy_product_editorial`:

```sql
alter table jovy_product_editorial
  add column net_content text,
  add column pieces_per_package integer,
  add column ingredients text,
  add column allergens jsonb not null default '[]'::jsonb,
  add column nutrition jsonb,
  add column storage text,
  add column shelf_life text;
```

Migración append-only. No tocar migraciones aplicadas.

### Storefront

La ficha del producto debe mostrar:

- contenido neto,
- piezas por empaque,
- ingredientes,
- alérgenos,
- información nutrimental si existe,
- conservación y vida de anaquel.

Si el producto es `catalog_only`, mostrar la información disponible sin botón de compra.

---

## 4. Permisos y revalidación

- Familia: `jovy_catalogue:create/update/delete`.
- Logo: `jovy_brand:create/update/delete`.
- Ficha: `jovy_product_editorial:update/publish/archive`.
- Revalidación: los endpoints nuevos deben vivir bajo `/admin/jovy/catalogue/`, `/admin/jovy/brand/` o `/admin/jovy/products/` para heredar el middleware de `jovy-content`.

## 5. Orden de implementación

1. **Familia CRUD en Catálogo.**
2. **Endpoint y selector producto → familia.**
3. **Reglas de logo:** familia obligatoria, un activo por familia, preview.
4. **Campos nuevos de ficha editorial:** migración, schema, formulario.
5. **Storefront:** mostrar ingredientes, alérgenos y contenido neto.
6. **Pruebas:** API, formularios y E2E de carrusel/ficha.

## 6. Decisiones pendientes

1. ¿Un producto puede tener más de una familia? Recomendación: una.
2. ¿Un logo puede tener varias variantes por familia? Recomendación v1: una.
3. ¿Ingredientes y alérgenos son obligatorios para vender? Recomendación: sí.
4. ¿Información nutrimental entra en v1 o v1.5? Recomendación: v1.5.
5. ¿La familia se edita en la ficha editorial o en un bloque aparte? Recomendación: ficha editorial.
