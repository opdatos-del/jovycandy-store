# Design system del catálogo JovyCandy

## 1. Principio

El catálogo oficial y la ficha de producto usan el tema **Recetario Jovy** (propuesta 08 de la
auditoría de prototipos v3): un cuaderno de cocina con papel crema, renglones, cinta washi,
tipografía serif y acentos teal/berry de la marca.

Los estilos base viven en `src/styles/catalog/catalog.css`; el tema Recetario se declara en
`src/styles/catalog/recetario.css`, se importa después en `/catalogo` y `/productos/[handle]` y
se limita con los prefijos `.catalog.recetario` (tienda) y `.catalog.receta-producto` (ficha),
por lo que no afecta la Home ni el resto del sitio.

El fondo de página de toda la tienda es blanco (`#ffffff`); el papel crema y la
mantequilla se conservan como acentos en tarjetas, marcos y etiquetas. El header
y footer corporativos existentes se conservan sin cambios.

El área de cuenta (`login`, registro, verificación, restablecer contraseña y
perfil) reutiliza los mismos tokens y gramática visual del recetario desde
`src/styles/account/account.css`, scopeados en `.jovy-account`. No comparte el
selector `.catalog`, por lo que no altera catálogo, ficha, carrito ni checkout.

## 2. Tokens del tema

| Rol | Token | Valor |
|---|---|---|
| Tinta principal | `--rec-ink` | `#0d3b6e` |
| Tinta secundaria | `--rec-ink-soft` | `#5b6f82` |
| Fondo del cuaderno | `--rec-cream` | `#fffaf0` |
| Papel / superficie | `--rec-paper` | `#fffdf7` |
| Mantequilla (resaltado) | `--rec-butter` | `#fff1bf` |
| Acento de marca / hover | `--rec-teal` | `#00afaa` |
| Teal profundo | `--rec-teal-deep` | `#007f7b` |
| Teal suave | `--rec-teal-soft` | `#eafaf6` |
| Fresa (precio, CTA, selección) | `--rec-berry` | `#b4234a` |
| Rubor | `--rec-blush` | `#fff0ec` |
| Borde de papel | `--rec-edge` | `#e6d8bd` |
| Renglón de cuaderno | `--rec-rule` | `rgb(13 59 110 / 0.065)` |

- Tipografía: `Archivo Narrow` para UI y precios, `Playfair Display` para titulares, familia y
  anotaciones en cursiva.
- Focus visible: contorno teal de 2 px con offset de 3 px.
- Movimiento: transiciones cortas (150–220 ms); todo se anula con `prefers-reduced-motion`.
- Radios: tarjetas y panel de filtros de 16 px, controles de 10–12 px, chips y botones de icono
  circulares en móvil.

## 3. Gramática visual

- **Tienda**: hero editorial con kicker, titular serif con énfasis en berry, buscador dentro de
  caja de papel y foto polaroid con cintas washi; quick-picks de antojo; índice de recetas con
  filtros en sidebar sticky a la izquierda y rejilla de 3 columnas; notas del recetario al pie.
- **Tarjetas de producto**: borde de papel, cinta washi translúcida que sujeta la tarjeta por
  fuera del borde superior (sin ocupar espacio interno), ligera inclinación alternada en la
  cuadrícula y sombra de foto pegada, fondo de cuaderno con renglones y tinte alternado, familia
  en serif cursiva, título serif, gramaje/presentaciones, precio destacado, certificaciones y
  botón de añadir al carrito. El sello oficial `nuevo.webp` se integra en el encabezado del
  body, arriba a la derecha junto a la familia, a tamaño legible y sin cubrir el producto; en la
  card de una columna queda en la esquina superior derecha del cuerpo. El sello respira con una
  animación ligera de escala, giro y sombra, desfasada por tarjeta y desactivada con
  `prefers-reduced-motion`. Los títulos y familias largos se parten con `overflow-wrap: anywhere`
  para no invadir el sello, y el título usa `text-wrap: pretty` para equilibrar la última línea. El
  mismo sticker se conserva en la ficha de producto.
- **Ficha**: foto polaroid ampliable con etiqueta de categoría y estampa de presentación elegida;
  }hasta cuatro miniaturas en columna lateral (fila en móvil) y, si hay más, la última muestra un
  «+N» que abre el modal con navegación completa entre todas las imágenes y scroll del fondo
  bloqueado; tarjeta “En esta receta”; bloque de compra sin caja (precio total,
  presentaciones en tarjetas de 2 columnas, cantidad y CTA berry); recomendados con las mismas
  tarjetas verticales del catálogo en un carrusel horizontal; historia y ficha técnica al final.
- **Filtros**: panel de papel con grupos separados por líneas discontinuas; en ≤900 px se abre
  como drawer lateral en `<dialog>`.

## 4. Componentes y estados

| Componente | Estados |
|---|---|
| Product card | default, hover/focus, nuevo, solo catálogo, oferta, añadido, sin imagen |
| Quick picks | inactivo, activo (`aria-pressed`), reinicio de filtros |
| Filtros | activo, sin resultados, limpiar, chips activos, drawer móvil |
| Búsqueda | vacía, con debounce, sin resultados, conserva filtros en URL |
| Grilla | 3 columnas en escritorio; 1 columna tipo lista con botón de icono en ≤980 px; paginación de 12 |
| Ficha | `SELLABLE` con compra; `CATALOG_ONLY` con contacto; presentación agotada |
| Relacionados | carrusel horizontal con scroll-snap, 4/3/2/1 tarjetas visibles, controles según overflow y alta rápida al carrito |
| Estampa/leyenda | refleja la presentación seleccionada al cambiar de variante |

El alta rápida desde tarjetas usa el mismo `CommerceProvider` que la ficha: elige la primera
variante disponible, notifica con toast y muestra confirmación temporal. El nombre accesible del
botón incluye el producto (`Añadir {título}`) para no colisionar con el CTA principal de la ficha.

Los iconos de interacción (menú, cierre, carrito, cuenta, favoritos, acciones de cuenta, flechas
de CTA y alta rápida) usan `@animateicons/react` y animan al pasar el cursor. Los iconos de
confianza, sociales, de estado y decorativos permanecen en SVG estático. El tamaño lo define el
contenedor (`h-* w-*` o el CSS existente) y el SVG interno lo ocupa al 100 %. Los iconos
decorativos conservan `aria-hidden="true"` y la animación respeta `prefers-reduced-motion`.

En la ficha, favoritos y guardar en lista son botones de icono (corazón y marcador) ubicados
junto al CTA de compra; el selector de listas se despliega como panel flotante bajo esos
botones. Los botones exponen su nombre accesible en `aria-label` y `title`, y el marcador
indica cuando el producto ya está en alguna lista propia.

## 5. Responsive

| Ancho | Catálogo | Ficha |
|---|---|---|
| 1440+ | 3 columnas, sidebar sticky | Dos columnas, relacionados horizontales |
| 981–1440 | 3 columnas | Dos columnas |
| ≤980 | 1 columna tipo lista (imagen izquierda, datos derecha) | — |
| ≤940 | — | Una columna, galería y compra centradas |
| ≤900 | Sidebar oculta; botón filtros abre drawer | — |
| ≤760 / ≤560 / ≤380 | Tarjeta de lista compacta, botón de carrito circular | — |
| ≤560 | — | Presentaciones en una columna; tipografía escalada |
| ≤420 | — | Cantidad y CTA se apilan |

## 6. Accesibilidad

- landmarks, un solo `h1`, breadcrumbs etiquetados y labels explícitos;
- cada tarjeta conserva un enlace principal al producto y el botón de alta rápida como control
  hermano, nunca anidado dentro del enlace;
- `<dialog>` modal con cierre visible y cierre ligero nativo;
- foco visible y orden de tabulación natural; enlace de salto hacia `main`;
- imágenes de producto con `alt`; decorativas con `alt=""`;
- estados de añadido comunicados con `aria-busy`, `aria-label` y toast (`role="status"`);
- sin dependencia de hover para acciones esenciales.

## 7. Datos y reglas

- el catálogo solo lista productos publicados con `handle`;
- categoría por URL y resto de filtros en cliente;
- no se inventan precios, stock, descripciones ni certificaciones;
- `CATALOG_ONLY` nunca ofrece compra; la ficha muestra contacto y las tarjetas no muestran alta
  rápida;
- la modalidad comercial se resuelve en servidor cuando exista integración Medusa completa.

## 8. Documentos relacionados

- Catálogo: `docs/60-CATALOGO-PRODUCTOS.md`.
- Cuenta de cliente: `docs/69-CUENTAS-CLIENTE-B2C.md`.
- Integración comercial: `docs/64-PLAN-INTEGRACION-MEDUSA-TIENDA.md`.
- Propuesta de origen: `docs/prototipos/propuestas-v3-2026-12-21/tienda-08-recetario-dulces.html`
  y `pdp-08-receta-dulce.html`.
