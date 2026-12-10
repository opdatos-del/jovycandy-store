# Brief para definir el modelo de producto

**Objetivo:** acordar las reglas de negocio del producto antes de tocar el esquema.
**No es:** una junta para diseñar tablas.
**Participantes:** dirección comercial, operación/catálogo, desarrollo.
**Duración sugerida:** 45 minutos.

## 1. Resumen ejecutivo

Medusa ya resuelve producto, variante, precio, stock, carrito, pedido y checkout.
La capa Jovy solo agrega presentación: familia, logo, ficha editorial y contenido.

Lo que falta definir no es la base de datos. Son **reglas de negocio**:

1. Qué es una línea/familia y cuál es la lista oficial.
2. Qué presentaciones existen y cómo se nombran.
3. Cómo se fija el precio por presentación.
4. Qué significa que un producto esté activo.
5. Qué información legal lleva la ficha.
6. Quién crea, aprueba y publica.

Con esas respuestas, desarrollo traduce a tablas, validaciones y pantallas.

## 2. Qué ya está resuelto

| Necesidad | Ya lo resuelve | No se redefine |
|---|---|---|
| Nombre, descripción, imagen principal | Medusa Product | Sí |
| Tamaños o presentaciones | Medusa Variant + Option | Sí |
| Precio por presentación | Medusa Pricing | Sí |
| Ofertas y listas de precio | Medusa Price List | Sí |
| Stock por bodega | Medusa Inventory | Sí |
| Carrito y checkout | Medusa Cart | Sí |
| Pedido y snapshot de precio | Medusa Order | Sí |
| Visible en tienda | Medusa Sales Channel | Sí |
| Familia / línea | Capa Jovy | Se afina |
| Logo por familia | Capa Jovy | Se afina |
| Ficha editorial | Capa Jovy | Se afina |

## 3. Flujo actual

```text
Admin
  ├── crea producto
  ├── define presentaciones (variantes)
  ├── asigna precio por presentación
  ├── carga stock
  ├── asigna familia
  └── publica ficha editorial

Storefront
  ├── lee producto + variantes + precio + stock
  ├── agrupa por familia
  ├── muestra logo de la familia
  ├── filtra por presentación
  └── envía variante al carrito

Pedido
  └── Medusa guarda variante, precio y total
```

La familia y la ficha editorial **no participan** en el cálculo del pedido. Solo
afectan cómo se presenta el producto. Por eso se pueden afinar sin romper carrito
ni checkout.

## 4. Decisiones que necesitamos del negocio

| # | Decisión | Opciones | Recomendación |
|---|---|---|---|
| 1 | Unidad vendible | Producto o presentación | Una variante por presentación |
| 2 | Pertenencia a familia | Una o varias familias | Una familia activa por producto |
| 3 | Lista oficial de familias | Nombre libre o catálogo cerrado | Catálogo cerrado con slug |
| 4 | Presentaciones | Libres o catálogo cerrado | Catálogo cerrado en gramos |
| 5 | Precio | Por producto o por presentación | Por presentación, MXN |
| 6 | IVA | Incluido o desglosado | Definir qué ve el cliente |
| 7 | Mayoreo / volumen | Sí o no | Sí, vía price list |
| 8 | Activo | Varios significados | `published` + canal + ficha |
| 9 | Agotado | Ocultar o mostrar deshabilitado | Mostrar deshabilitado |
| 10 | Ficha legal | Qué campos son obligatorios | Alérgenos e ingredientes |
| 11 | Imágenes | Cuántas y cuál es la principal | 1 principal + galería |
| 12 | Gobernanza | Quién crea y quién publica | Creador y aprobador separados |

## 5. Preguntas para la sesión

1. ¿Cuál es la lista oficial de líneas y cómo se llaman?
2. ¿Un producto puede pertenecer a más de una línea?
3. ¿Qué presentaciones existen y cuál es el peso neto exacto?
4. ¿El precio cambia por presentación? ¿El IVA va incluido?
5. ¿Hay precio de mayoreo, promoción o descuento por volumen?
6. ¿Cuándo consideramos que un producto está activo?
7. Si no hay stock, ¿se oculta o se muestra agotado?
8. ¿Qué información legal debe llevar la ficha?
9. ¿Quién crea el producto y quién autoriza publicarlo?
10. Si el Excel del catálogo y el Admin no coinciden, ¿cuál manda?

## 6. Prioridad de campos

### v1: necesario para vender

- Nombre
- Familia
- Presentación y gramos
- Precio por presentación
- SKU
- Stock
- Imagen principal
- Activo / publicado
- Descripción

### v1.5: necesario para operar bien

- Alérgenos
- Ingredientes
- Información nutrimental
- Certificaciones
- Piezas por empaque
- Peso y dimensiones logísticas
- Galería de imágenes

### v2: deseable

- SEO
- Productos relacionados
- Badges comerciales
- Costo interno y margen
- Precio de mayoreo
- Ficha en inglés

## 7. Cómo llevar la reunión

1. **No preguntar “¿cómo quieres la tabla?”.** Llevar una propuesta borrador.
2. Mostrar el flujo actual en 5 minutos.
3. Pedir validación decisión por decisión, no una lluvia de ideas.
4. Separar “esto ya funciona” de “esto falta definirlo”.
5. Cerrar cada decisión con responsable y fecha.
6. Acordar qué entra en v1 y qué se pospone.

## 8. Entregable de la sesión

- Lista oficial de familias.
- Lista oficial de presentaciones.
- Regla de precio.
- Definición de activo/agotado.
- Campos obligatorios de la ficha.
- Responsable de crear y publicar.
- Fuente de verdad del catálogo.

## 9. Glosario

| Término | Significado |
|---|---|
| Producto | Artículo comercial. Ej. Rings Durazno |
| Variante | Presentación vendible. Ej. 100 g, 1 kg |
| Familia | Línea comercial. Ej. Chamoy Bears |
| Categoría | Agrupación amplia. Ej. Chamoy, Rings |
| Ficha editorial | Contenido extra: gramaje, certificaciones, novedades |
| Precio base | Precio de la variante sin oferta |
| Lista de precios | Precio alternativo: oferta o mayoreo |
| Activo | Visible y comprable según estado, canal y stock |
