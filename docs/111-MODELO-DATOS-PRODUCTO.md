# Modelo de datos del producto

**Estado:** PROPUESTO · **Ámbito:** Medusa Product Module + capa Jovy · **Última revisión:** 2026-12-10

## Regla de oro

El producto **no se duplica** en una tabla Jovy. Medusa ya es dueño de identidad,
variantes, precios, inventario, imágenes y canales. La capa Jovy solo agrega lo que
Medusa no modela:

| Responsabilidad | Dueño |
|---|---|
| Título, handle, descripción, estado, imágenes | Medusa Product Module |
| Variantes, presentaciones, SKU, peso | Medusa Product Module |
| Precio por variante, moneda, ofertas | Medusa Pricing Module |
| Stock y reservas | Medusa Inventory Module |
| Visible en tienda | Medusa Sales Channel |
| Familia / línea canónica | `jovy-catalogue` + Module Link |
| Ficha editorial (gramaje, certificaciones, novedad) | `jovy-product-editorial` |
| Logo por familia | `jovy-brand` |

Crear una tabla `jovy_product` con nombre, precio o stock propios sería una segunda
fuente de verdad y rompería carrito, checkout, precios e inventario.

## Diagrama conceptual

```mermaid
erDiagram
  PRODUCTO ||--|{ VARIANTE : "tiene una o más"
  PRODUCTO ||--o| FICHA_EDITORIAL : "extiende"
  PRODUCTO }o--o{ FAMILIA : "se clasifica en"
  FAMILIA ||--o{ LOGO_FAMILIA : "tiene logo"
  VARIANTE ||--|| PRECIO : "precio por presentación"
  VARIANTE ||--o{ INVENTARIO : "stock por bodega"
  PRODUCTO ||--o{ IMAGEN : "galería"
  PRODUCTO }o--o{ CATEGORIA : "categoría amplia"

  VARIANTE {
    string presentacion "100 g, 250 g, 1 kg"
    string sku
    number gramos
  }
  PRECIO {
    number monto
    string moneda "MXN"
  }
  FAMILIA {
    string slug
    string nombre
  }
  FICHA_EDITORIAL {
    string gramaje
    string certificaciones
    boolean novedad
  }
```

Lectura rápida:

- El precio **no vive en el producto**, vive en cada variante.
- La **familia** es la línea comercial (Chamoy Bears, Rings Durazno, Enchilokas).
- La **categoría** es más amplia (Chamoy, Rings, Gomitas) y no debe usarse como familia.
- La ficha editorial es opcional: un producto puede existir sin ella.

## Diagrama ER físico: núcleo Medusa

```mermaid
erDiagram
  PRODUCT {
    string id PK
    string title
    string handle UK
    string subtitle
    string description
    string status "draft o published"
    string thumbnail
    real weight
    string collection_id FK
    string type_id FK
    boolean discountable
    jsonb metadata
    datetime deleted_at
  }

  PRODUCT_VARIANT {
    string id PK
    string product_id FK
    string title
    string sku UK
    string barcode
    real weight
    string thumbnail
    boolean manage_inventory
    boolean allow_backorder
    int variant_rank
    jsonb metadata
  }

  PRODUCT_OPTION {
    string id PK
    string title "Presentación"
  }

  PRODUCT_OPTION_VALUE {
    string id PK
    string option_id FK
    string value "100 g"
    int rank
  }

  PRODUCT_VARIANT_OPTION {
    string variant_id FK
    string option_value_id FK
  }

  PRODUCT_VARIANT_PRICE_SET {
    string id PK
    string variant_id FK
    string price_set_id FK
  }

  PRICE_SET {
    string id PK
  }

  PRICE {
    string id PK
    string price_set_id FK
    string price_list_id FK
    string currency_code
    numeric amount
    numeric min_quantity
    numeric max_quantity
  }

  PRICE_LIST {
    string id PK
    string title
    string type "sale o override"
    string status
  }

  PRICE_LIST_RULE {
    string id PK
    string price_list_id FK
  }

  PRODUCT_VARIANT_INVENTORY_ITEM {
    string id PK
    string variant_id FK
    string inventory_item_id FK
    numeric required_quantity
  }

  INVENTORY_ITEM {
    string id PK
    string sku
    boolean requires_shipping
  }

  INVENTORY_LEVEL {
    string id PK
    string inventory_item_id FK
    string location_id FK
    numeric stocked_quantity
    numeric reserved_quantity
    numeric incoming_quantity
  }

  STOCK_LOCATION {
    string id PK
    string name
  }

  IMAGE {
    string id PK
    string product_id FK
    string url
    int rank
  }

  PRODUCT_VARIANT_PRODUCT_IMAGE {
    string id PK
    string variant_id FK
    string image_id FK
  }

  PRODUCT_CATEGORY {
    string id PK
    string name
    string handle UK
    string parent_category_id FK
    boolean is_active
  }

  PRODUCT_CATEGORY_PRODUCT {
    string product_id FK
    string product_category_id FK
  }

  PRODUCT_TAG {
    string id PK
    string value
  }

  PRODUCT_TAGS {
    string product_id FK
    string product_tag_id FK
  }

  SALES_CHANNEL {
    string id PK
    string name
    boolean is_disabled
  }

  PRODUCT_SALES_CHANNEL {
    string id PK
    string product_id FK
    string sales_channel_id FK
  }

  PRODUCT_SHIPPING_PROFILE {
    string id PK
    string product_id FK
    string shipping_profile_id FK
  }

  SHIPPING_PROFILE {
    string id PK
    string name
    string type
  }

  PRODUCT_COLLECTION {
    string id PK
    string title
    string handle UK
  }

  PRODUCT_TYPE {
    string id PK
    string value
  }

  PRODUCT ||--o{ PRODUCT_VARIANT : "variantes"
  PRODUCT ||--o{ PRODUCT_OPTION : "opciones"
  PRODUCT_OPTION ||--o{ PRODUCT_OPTION_VALUE : "valores"
  PRODUCT_VARIANT ||--o{ PRODUCT_VARIANT_OPTION : "valores"
  PRODUCT_OPTION_VALUE ||--o{ PRODUCT_VARIANT_OPTION : "usado en"

  PRODUCT_VARIANT ||--o| PRODUCT_VARIANT_PRICE_SET : "precio"
  PRICE_SET ||--o{ PRODUCT_VARIANT_PRICE_SET : "asignado a"
  PRICE_SET ||--o{ PRICE : "contiene"
  PRICE_LIST ||--o{ PRICE : "sobrescribe"
  PRICE_LIST ||--o{ PRICE_LIST_RULE : "reglas"

  PRODUCT_VARIANT ||--o{ PRODUCT_VARIANT_INVENTORY_ITEM : "inventario"
  INVENTORY_ITEM ||--o{ PRODUCT_VARIANT_INVENTORY_ITEM : "asignado a"
  INVENTORY_ITEM ||--o{ INVENTORY_LEVEL : "niveles"
  STOCK_LOCATION ||--o{ INVENTORY_LEVEL : "bodega"

  PRODUCT ||--o{ IMAGE : "imágenes"
  PRODUCT_VARIANT ||--o{ PRODUCT_VARIANT_PRODUCT_IMAGE : "imagen propia"
  IMAGE ||--o{ PRODUCT_VARIANT_PRODUCT_IMAGE : "asignada a"

  PRODUCT ||--o{ PRODUCT_CATEGORY_PRODUCT : "categorías"
  PRODUCT_CATEGORY ||--o{ PRODUCT_CATEGORY_PRODUCT : "contiene"
  PRODUCT_CATEGORY ||--o{ PRODUCT_CATEGORY : "subcategorías"

  PRODUCT ||--o{ PRODUCT_TAGS : "etiquetas"
  PRODUCT_TAG ||--o{ PRODUCT_TAGS : "asignada a"

  PRODUCT ||--o{ PRODUCT_SALES_CHANNEL : "canales"
  SALES_CHANNEL ||--o{ PRODUCT_SALES_CHANNEL : "publica"

  PRODUCT ||--o| PRODUCT_SHIPPING_PROFILE : "perfil"
  SHIPPING_PROFILE ||--o{ PRODUCT_SHIPPING_PROFILE : "asignado a"

  PRODUCT }o--o| PRODUCT_COLLECTION : "colección"
  PRODUCT }o--o| PRODUCT_TYPE : "tipo"
```

## Diagrama ER físico: capa Jovy

```mermaid
erDiagram
  PRODUCT {
    string id PK
    string title
    string handle UK
    string status
  }

  JOVY_PRODUCT_FAMILY {
    string id PK
    string slug UK
    string name
    string description
    string medusa_category_id "enlace lógico"
    string card_preset
    int sort_order
    boolean active
  }

  JOVY_PRODUCT_FAMILY_PRODUCT_LINK {
    string id PK
    string product_id FK
    string jovy_product_family_id FK
  }

  JOVY_PRODUCT_EDITORIAL {
    string id PK
    string product_id UK
    string gramaje
    jsonb certifications
    int sort_order
    boolean is_new
    string editorial_status "draft, published o archived"
    string commercial_mode "catalog_only o sellable"
    datetime published_at
  }

  JOVY_BRAND_LOGO {
    string id PK
    string slug UK
    string name
    string alt
    string media_file_id
    boolean enabled
    int sort_order
  }

  JOVY_BRAND_LOGO_FAMILY {
    string id PK
    string logo_id FK
    string family_id FK
  }

  JOVY_CATALOGUE_CATEGORY {
    string id PK
    string key UK
    string name
    string medusa_category_id "enlace lógico"
  }

  PRODUCT ||--o{ JOVY_PRODUCT_FAMILY_PRODUCT_LINK : "pertenece a"
  JOVY_PRODUCT_FAMILY ||--o{ JOVY_PRODUCT_FAMILY_PRODUCT_LINK : "agrupa"
  PRODUCT ||--o| JOVY_PRODUCT_EDITORIAL : "ficha editorial"
  JOVY_PRODUCT_FAMILY ||--o{ JOVY_BRAND_LOGO_FAMILY : "tiene logo"
  JOVY_BRAND_LOGO ||--o{ JOVY_BRAND_LOGO_FAMILY : "aplica a"
  JOVY_PRODUCT_FAMILY }o..o| PRODUCT_CATEGORY : "enlace lógico"
  JOVY_CATALOGUE_CATEGORY }o..o| PRODUCT_CATEGORY : "enlace lógico"
```

Nombre físico de la tabla de link (generado por Medusa):
`jovy_catalogue_jovy_product_family_product_product`. En el diagrama se abrevia como
`JOVY_PRODUCT_FAMILY_PRODUCT_LINK`.

## Relaciones y dueño

| Relación | Cardinalidad | Implementación | Notas |
|---|---|---|---|
| `product` → `product_variant` | 1 : N | FK real `product_id` | Toda venta ocurre sobre la variante |
| `product_variant` → `price_set` | 1 : 1 | Link `product_variant_price_set` | El set guarda precios por moneda |
| `price_set` → `price` | 1 : N | FK `price_set_id` | MXN, reglas por cantidad y price list |
| `product_variant` → `inventory_item` | 1 : N | Link `product_variant_inventory_item` | Normalmente 1:1 |
| `inventory_item` → `inventory_level` | 1 : N | FK `inventory_item_id` | Un nivel por bodega |
| `product` → `image` | 1 : N | FK `product_id` | Orden por `rank` |
| `product` → `product_category` | N : N | Link `product_category_product` | Categoría amplia, no familia |
| `product` → `sales_channel` | N : N | Link `product_sales_channel` | Sin canal no se ve en tienda |
| `product` → `jovy_product_family` | N : N | Module Link | Regla de negocio: 1 familia activa |
| `product` → `jovy_product_editorial` | 1 : 0..1 | `product_id` único | No copia precio ni stock |
| `jovy_product_family` → `jovy_brand_logo` | N : N | `jovy_brand_logo_family` | Fuente de verdad del logo |
| `jovy_product_family.medusa_category_id` | N : 1 lógica | Sin FK | Solo para derivar productos |
| `jovy_catalogue_category.medusa_category_id` | N : 1 lógica | Sin FK | Tarjeta de catálogo |

## Invariantes

1. **Precio solo por variante.** No existe `product.base_price`. El catálogo muestra el
   mínimo y lo etiqueta “Desde” cuando hay más de una presentación.
2. **Una variante = una presentación.** La opción canónica es `Presentación`
   (`100 g`, `141 g`, `250 g`, `500 g`, `1 kg`). `variant.weight` debe llevar los gramos.
3. **Una familia activa por producto vendible.** La tabla de link permite N:N, pero la
   regla comercial es una sola línea. La validación debe vivir en la escritura, no en el
   esquema.
4. **Familia explícita manda.** Si existe link, se usa. La categoría solo es fallback
   temporal y puede ser ambigua porque varias familias comparten `medusa_category_id`.
5. **Visibilidad en tienda = published + sales channel.** El estado editorial es otra
   dimensión: una ficha `draft` no debe publicarse aunque el producto esté `published`.
6. **`commercial_mode` separa catálogo de venta.** `catalog_only` se muestra sin compra;
   `sellable` exige precio y stock (o backorder).
7. **Las URLs de imagen se guardan canónicas.** Ruta relativa o URL pública del gateway;
   nunca `localhost` ni el host interno del contenedor.
8. **No hay FK entre módulos.** Las referencias lógicas (`product_id`,
   `medusa_category_id`, `family_id`) se validan al escribir.

## Diccionario mínimo de campos

### `product`

| Campo | Uso |
|---|---|
| `title` | Nombre comercial |
| `handle` | URL única |
| `subtitle` | Claim corto |
| `description` | Descripción larga |
| `status` | `draft` / `published` |
| `thumbnail` | Imagen principal |
| `weight` | Peso logístico del producto |
| `metadata` | `card_hover_mode`, `card_visual_managed_by`, SEO |
| `external_id` | Id del catálogo legado |

### `product_variant`

| Campo | Uso |
|---|---|
| `title` | Texto de la presentación (`100 g`) |
| `sku` | Identificador de venta |
| `barcode` / `ean` / `upc` | Códigos comerciales |
| `weight` | Gramos de la presentación |
| `manage_inventory` | Si descuenta stock |
| `allow_backorder` | Si vende sin stock |
| `thumbnail` | Imagen específica de la presentación |

### `jovy_product_family`

| Campo | Uso |
|---|---|
| `slug` | Identificador público (`mx-chamoy-bears`) |
| `name` | Nombre visible (`Chamoy Bears`) |
| `medusa_category_id` | Categoría amplia de la que se derivan productos |
| `card_preset` | Estilo de tarjeta |
| `active` | Si aparece en el carrusel |

### `jovy_product_editorial`

| Campo | Uso |
|---|---|
| `gramaje` | Presentación editorial para fichas no vendibles |
| `certifications` | `SGS`, `OU Kosher`, `Halal` |
| `is_new` | Badge de novedad |
| `editorial_status` | Ciclo de la ficha |
| `commercial_mode` | `catalog_only` / `sellable` |

## Estado actual de los datos (2026-12-10)

| Métrica | Valor |
|---|---|
| Productos totales | 147 |
| Publicados | 132 |
| Draft | 15 |
| En sales channel (reales) | 64 |
| Productos `DEMO` publicados fuera de canal | 68 |
| Variantes | 141 |
| Variantes con precio | 141 |
| Productos reales con familia explícita | 64 / 64 |
| Familias activas | 39 (5 son `DEMO`) |
| Variantes con `weight` | 0 / 141 |

Deuda detectada:

- Los gramos viven en `variant.metadata.jovy_official_grams`; `variant.weight` está vacío.
  El storefront lo compensa leyendo el título (`100g`, `1kg`).
- Títulos de opción inconsistentes: `Presentación`, `Presentaci�n`, `Size`, `Color`.
- Miniaturas guardadas con `http://localhost:9000/...`; el storefront las reescribe al leer.
- Los 68 productos DEMO siguen `published`, aunque fuera del sales channel. Ensucian el Admin.

## Trabajo pendiente

1. Selector explícito de familia en el formulario de producto. La asignación ya existe
   en el detalle (`PUT /admin/jovy/catalogue/products/:productId/family`); falta el
   campo dentro del wizard de alta.
2. Normalizar `Presentación` y escribir `variant.weight`.
3. Archivar productos, familias y drafts DEMO.
4. Evaluar campos editoriales nuevos: alérgenos, ingredientes, información nutrimental,
   piezas por empaque y contenido neto.
5. Guardar URLs de imagen canónicas al escribir.
