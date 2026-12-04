# Sistema de diseño, pantallas y evidencia visual

Ver [representaciones V2 de storefront](../12-revision-visual/galeria.html#storefront), [Medusa Admin](../12-revision-visual/galeria.html#medusa) y [evidencia real](../12-revision-visual/galeria.html#evidencias). La galería original de 30 láminas se conserva como material anterior; la colección V2 aporta **10 láminas** con representaciones desktop y móvil, wireframes de controles y separación explícita entre AS-IS y TO-BE.

**Versión:** 1.1 · **Fecha:** 2026-12-03 · **Estado:** inventario y representaciones para revisión
**Alcance:** storefront, Admin y Product Card Visual Manager.
**Referencias:** [wireframes y mockups](mockups.html), [capturas inventariadas](../10-evidencias/INDICE-EVIDENCIAS.md), [guía visual histórica](../../74-PRODUCT-CARD-VISUAL-MANAGER.md).
**Limitaciones:** los bocetos condensan páginas y estados; no certifican paridad de píxel ni funcionamiento.
**Historial:** 1.0 — tokens, pantallas, banco de medios y representaciones.

### Identidad y accesibilidad

- `globals.css`: tinta comercial `#0d3b6e`, tinta suave `#5b6f82`, línea `#dbe3ec`, crema `#fffaf0`, blanco arena `#fffdf7`, turquesa `#00afaa`, turquesa fuerte `#007f7b`, peligro `#b4234a`; fondo corporativo marfil `#fff5d4`.
- Familias globales Arial Narrow/Arial y Playfair Display; `styles/legacy/typography.css` ajusta base aproximadamente de 15.5 a 17 px según viewport, con interlineado 1.7 para `body`. Radios 14/20 px y sombras de tarjeta/flotante. El espaciado varía por bloque: utilidades Tailwind y `clamp()` en estilos históricos; no hay un único espaciado.
- Breakpoints verificados en `app-shell.css`: 640, 768, 900–1199, 1024, 1536, 1920 y 2560 px; el catálogo añade umbrales propios (incluido 480 px).
- Componentes: barra y navegación corporativa, catálogo y cards, drawer y página de carrito, formularios de checkout/cuenta, formularios y tablas Admin (`@medusajs/ui` e iconos de Medusa). El storefront usa SVG en controles y medios de marca versionados. Admin conserva superficie clara, jerarquía de tablas, paneles y widgets del sistema Medusa.
- Estados objetivo a revisar: teclado y foco, skip link, hover frente a táctil, error, vacío, carga, disabled, sin stock y movimiento reducido. `prefers-reduced-motion` ajusta duración/scroll; no acredita conformidad WCAG.

### Inventario

| Superficie | Pantallas |
|---|---|
| Storefront público | Portada, catálogo, colecciones/agrupación familiar, ficha y variantes, carrito lateral, carrito página, checkout, retorno, confirmación. Rutas públicas con prefijo de idioma; ver inventario de código. |
| Cuenta | Acceso/registro en la superficie de cuenta, resumen, direcciones, listas y detalle, avisos, perfil/preferencias, historial y detalle de pedidos. Recuperación de contraseña: propuesta en este expediente. |
| Admin nativo | Productos, variantes/categorías, inventario, pedidos, usuarios y configuración. |
| Extensiones Jovy | Dashboard, contenido editorial, hero/banners, novedades/eventos, galería/logos, bandejas de contacto, catálogo/familias, lanzamientos, acceso RBAC, Product Card Visual Manager. |

**Clasificación:** CAPTURA REAL = PNG de una aplicación ejecutada; MOCKUP AS-IS = representación interpretativa de interfaz existente; MOCKUP TO-BE = propuesta, incluida recuperación; WIREFRAME = esquema estructural. En Admin móvil el mockup sólo ilustra reorganización de lectura y no acredita soporte operativo.

### Banco de imágenes sin cambios por producto

| Rol | Preparación y uso |
|---|---|
| Bolsa/base | Fotografía autorizada y recortada, WebP, encuadre estable; thumbnail/imagen de producto; texto alternativo funcional. |
| Imagen alternativa | Mismo encuadre y proporción, WebP/PNG, propósito `swap`; probar carga fallida. |
| Capa decorativa | Transparencia y área segura, WebP/PNG, propósito `layered`; sin texto/acceso semántico redundante. |
| Composición/partícula | Opcional para previa o reutilización; registrar rol y procedencia, no duplicar en la tarjeta si no corresponde. |

Guardar ficha con titularidad/licencia, identificador comercial, rol, tamaño/dimensiones, hash, versión y fecha. Basarse en `apps/backend/src/data/card-visuals/rings/manifest.json` y los cuatro WebP asociados. Cargar por el carril visual autorizado, que documenta PNG/WebP hasta 5 MB; revisar encuadre, zoom, swap, layered, none, herencia de familia, fallback, foco, movimiento reducido y móvil. Antes de sustituir medio, verificar referencias y retención; no borrar huérfanos automáticamente.
