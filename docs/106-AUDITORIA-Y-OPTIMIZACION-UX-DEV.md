# Auditoría y optimización UX DEV

**Estado:** EN IMPLEMENTACIÓN; auditoría integral no cerrada. **Ejecución:** 2026-11-30. Ambiente exclusivamente local y efímero: run `90b55660-c29c-40f8-9908-de57043ac015`, storefront `http://localhost:3100`, backend `http://127.0.0.1:9100`, PostgreSQL dinámico 53591. Datos sintéticos de campaña; Stripe desactivado y checkout manual habilitado. Servicios y base propios del laboratorio fueron detenidos y eliminados tras capturar evidencia.

## Evidencia visual baseline

Capturas tomadas con Playwright Chromium contra el navegador real, idioma `es-MX`, viewport explícito y espera fija. Artefactos ignorados por Git:

- `.test-results/ux-audit/dev-next/before/` (copia de revisión en raíz).
- `apps/storefront/.test-results/ux-audit/dev-next/before/` (salida original del CLI ejecutado en el paquete).

Cobertura capturada:

| Pantalla | 375×812 | 768×1024 | 1440×900 | Observación |
| --- | --- | --- | --- | --- |
| Home `/es` | Sí | Sí | Sí | Hero de producto visible, pero el seed no aporta contenido editorial suficiente; no juzgar jerarquía/completez de CMS con esta base. |
| Catálogo `/es/catalogo` | Sí | Sí | Sí | 29 productos sintéticos. En móvil, búsqueda y orden quedan apilados y las tarjetas en dos columnas; no se detectó desbordamiento horizontal en la captura. |
| Cuenta `/es/cuenta` | Sí | Sí | Sí | Login/registro presentado en el área de cuenta. |
| Ficha `/es/productos/jovy-ositos-surtidos` | Sí | No | No | Packshot, stock disponible, breadcrumb, título y presentaciones aparecen en primer viewport. |
| Carrito `/es/carrito` | Sí | No | No | Estado vacío, CTA de seguir comprando y footer visibles. |

Se probó adicionalmente `/es/cuenta/login`, que devolvió 404. No se registra como defecto: no es la ruta de acceso implementada; la página correcta `/es/cuenta` carga el login. No se hicieron capturas del checkout interactivo ni de drawer, confirmación o rutas autenticadas.

## Hallazgos y acciones

| Pantalla | Problema / impacto | Evidencia | Severidad | Solución / resultado | Validación |
| --- | --- | --- | --- | --- | --- |
| Home con seed de campaña | El hero muestra el asset sin texto editorial visible; no es posible distinguir fallo de render de ausencia de contenido CMS en esta base sintética. Riesgo: emitir diagnóstico visual falso. | `before/home-375x812.png`, `home-768x1024.png`, `home-1440x900.png` | P3 / inconcluso | Sin cambio. Repetir con contenido editorial de laboratorio preparado desde Admin/CMS. | No aplicable hasta preparar contenido comparable. |
| Catálogo móvil | Controles y tarjetas son legibles en la captura; no se ha probado teclado, lector de pantalla, scroll largo ni interacción real de filtros. | `before/catalogo-375x812.png`, `catalogo-768x1024.png`, `catalogo-1440x900.png` | Sin hallazgo confirmado | Sin cambio. No inferir aprobación UX por captura estática. | Pendiente prueba interactiva/manual. |
| Cuenta | Ruta `/es/cuenta/login` no existe; `/es/cuenta` es la ruta que presenta el acceso. Riesgo limitado a usar URL equivocada como entrada de prueba. | `before/login-375x812.png`, `login-768x1024.png`, `login-1440x900.png` | P3, test harness | No se cambió navegación ni rutas comerciales. | Acceso visual confirmado en `/es/cuenta`; revisar enlaces de navegación en auditoría posterior. |

No se implementaron cambios de interfaz. La carpeta `after/` ahora contiene pantallas reales del flujo Admin→comprador (producto, carrito, checkout, pedido); no son una comparación antes/después de una corrección visual. La auditoría sigue incompleta y no se declara conformidad.

## Alcance pendiente

- Completar las resoluciones 390×844, 1280×800 y 1920×1080 cuando aplique; galería, drawer, checkout, confirmación, menú móvil y rutas autenticadas.
- Repetir la home con datos editoriales y contrastar producto creado/publicado desde Admin.
- Probar interacciones, estados loading/error/empty/uncertain, foco, teclado, zoom 200 %, contraste, movimiento reducido y objetivos táctiles.
- Ejecutar axe-core y revisión manual; axe no demuestra por sí solo WCAG 2.2 AA.
- Obtener baseline y after comparables antes de cambiar UI; mantener artifacts locales fuera de Git si son pesados.
- Medir LCP, INP, CLS, TTFB, navegación, JS, imágenes y latencia CMS/BFF/Medusa en build representativo, con múltiples corridas y metodología documentada. No hay métricas nuevas ni muestra p75 en esta ejecución.
- No refactorizar layout/CMS, imágenes ni caché hasta contar con medición comparable.

## Continuación — 2026-12-01

Ambiente: UX lab efímero `3a697234-ac6f-4afa-82ad-4e19297cca08`, viewport móvil 390×844 y escritorio 1280×900. Storefront y Admin se usaron en Chromium; Stripe permaneció desactivado y el checkout fue manual. PostgreSQL y servicios del run ya están detenidos/eliminados.

| Pantalla / flujo | Hallazgo observado | Evidencia | Severidad / estado |
| --- | --- | --- | --- |
| Ficha de producto desde Admin | El producto se creó con un handle acentuado y su ruta devolvió 404; tras poner handle ASCII, el detalle devolvió 200. No se aisló si la causa es normalización Unicode, caché o generación de URL. No marcar como corregido por cambiar solo datos de prueba. | `after/product-admin-created-390x844.png`; ejecución real descrita en `docs/104` | P2, causa pendiente |
| Compra desde ficha | Admin mostraba el perfil de envío predeterminado, pero el primer intento de completar pedido rechazó la combinación de perfiles. Guardar explícitamente `Default Shipping Profile` en el diálogo Admin permitió completar pedido y reservar inventario. | `after/checkout-payment-1280x900.png`; `after/admin-order-1280x900.png` | P1 funcional; éxito posterior solo en este fixture |
| Admin, diálogo Shipping Configuration | El botón `Save` no recibía puntero porque el editor/workspace sticky de producto interceptaba el evento. El envío con teclado `Enter` funcionó. Es un problema de capas/interacción y requiere corrección y regresión con navegador. | Reproducción en `/app/products/<id>`; captura del detalle en `after/admin-product-published-1280x900.png` | P2 confirmado; sin fix |
| Carrito y checkout | Se completó guest checkout manual por MXN 144; pedido #1 visible en Admin. Pago `System (DEFAULT)` quedó autorizado, pendiente de captura; no se capturó ni cobró. Stock: 25 iniciales, 1 reservado, 24 disponibles. | `after/cart-admin-created-390x844.png`, `after/checkout-details-1280x900.png`, `after/checkout-shipping-1280x900.png`, `after/checkout-payment-1280x900.png`, `after/admin-order-1280x900.png` | PASS funcional en fixture efímero; pago real no probado |
| Acciones Admin | Crear/publicar producto, guardar ficha editorial SELLABLE, editar shipping profile y abrir pedido se ejecutó en Admin real. No cubre matrices de catálogo/colecciones ni comprador autenticado. | `after/admin-product-published-1280x900.png`, `after/admin-editorial-sellable-published-1280x900.png`, `after/admin-order-1280x900.png` | PARCIAL |
| Carrito, CTA a checkout | Hallazgo de revisión estática: cuando hay sincronización/bloqueo se conserva un enlace con `aria-disabled`, en vez de un control deshabilitado. Puede anunciar semántica inconsistente a tecnología de asistencia; no se validaron lector/teclado en estos estados. | `apps/storefront/src/features/commerce/cart-page.tsx` | P2, requiere reproducción accesible y corrección |
| Catálogo cuando falla Medusa | Hallazgo de revisión estática: el fallo de consulta se normaliza a lista vacía y las tarjetas CMS pueden seguir mostrándose sin indicar si son informativas o si falló comercio. La corrida actual tuvo backend disponible y no cubrió fallo inducido. | `apps/storefront/src/app/[locale]/catalogo/page.tsx` | P2, requiere prueba de error de servicio |
| Carrito vacío móvil | Revisión estática previa señala espacio vertical excesivo antes del CTA. La captura de esta corrida fue carrito con artículo, no reproduce el estado vacío. | `before/carrito-375x812.png` | P3, confirmar visualmente |

No se aplicaron cambios UI porque el requisito de ejecutar `modern-web-guidance` depende de autorización de red/descarga aún no recibida. Tampoco se ejecutaron axe, revisión manual WCAG completa, zoom 200 %, métricas de rendimiento ni una comparación before/after de una corrección. La próxima intervención debe corregir primero el bloqueo del diálogo Admin y aislar la falla de handle; después repetir el mismo recorrido con capturas comparables.

## Cierre de incremento — 2026-12-01

Ambiente: UX lab efímero `fd1892ea-193e-438b-991b-ebe3ffe7f9c7` (PostgreSQL 60440, backend 9100, storefront 3100), Chromium real, Stripe desactivado y checkout manual.

### Hallazgos y correcciones

| Pantalla | Hallazgo | Corrección / evidencia | Severidad |
| --- | --- | --- | --- |
| Catálogo / filtros | Todos los conteos de categoría mostraban 0 y la categoría seleccionada no filtraba, aunque los productos tenían categoría en Medusa | `PRODUCT_FIELDS` ahora usa `*categories`; verificado 30 total y 10 en Gomitas de grenetina, URL 200 | P1 corregido |
| Admin → producto | Producto publicado no se podía comprar: sin ficha editorial se trataba como CATALOG_ONLY | Subscriber `product.created` crea ficha `sellable` por defecto; verificado con producto nuevo | P1 corregido |
| Carrito / checkout | “Default variant” se mostraba al comprador en productos de una variante | Helper `visibleVariantTitle` aplicado a carrito, drawer, checkout y alternativas | P3 corregido |
| Admin UI | Comboboxes de Collection/Categories/Shipping no se automatizaron con estabilidad | Se completó por Admin API; el producto y precio se crearon por UI | P2 abierto |
| Inventario Admin | Nivel 25 en Admin, pero Store API reporta `inventory_quantity=0`; pedido previo reservó 0 | Requiere investigar shipping profile/fulfillment set; no declarar stock validado | P1 abierto |
| Total cero | Campaña E2E falló al completar el pedido de total cero | Reproducir con envío gratis; no declarar PASS | P1 abierto |
| Admin shipping | El botón Save del diálogo podía ser interceptado por el editor sticky | Se guardó con Enter; sigue pendiente de corrección | P2 abierto |
| Accesibilidad | axe, teclado, zoom 200 %, contraste y lector no ejecutados en esta pasada | Pendiente | P2/P3 |

### Capturas

- `after/admin-create-details.png`, `admin-create-variants-filled.png`, `admin-create-published.png`.
- `after/storefront-collection-1440.png`, `storefront-product-1440.png`, `storefront-product-mobile-390.png`.
- `after/storefront-category-correct-1440.png`, `storefront-search-interactive-1440.png`.
- `after/checkout-cart-1440.png`, `checkout-review-1440.png`, `checkout-confirmation-1440.png`.
- Baseline previa: `before/` (home, catálogo, cuenta, ficha, carrito). No hay before idéntico para el producto nuevo; la comparación de filtros se sustenta en conteos 0 → reales y en la URL 404 → 200.

### Rendimiento dev

3 muestras por ruta, Chromium 1440×900, Next dev (no build de producción): catálogo TTFB 370–434 ms, FCP 680–1004 ms, load 1,2–2,9 s; producto TTFB 545–900 ms, FCP 780–1004 ms, load 0,9–1,1 s; carrito TTFB 145–228 ms, FCP 244–344 ms. LCP no instrumentado; no se declara cumplimiento p75.

### Conclusión UX

Se corrigieron dos fricciones funcionales de alto impacto (filtros y compra de producto Admin) y una etiqueta interna. Quedan abiertos inventario gestionado, total cero, automatización completa de Admin y accesibilidad; no se declara la auditoría UX cerrada.

## Ronda de refinamiento — 2026-12-01 (tarde)

Laboratorio efímero `58dd703a-f584-402e-88cc-528056724f46`, storefront `http://localhost:3100`, backend `http://127.0.0.1:9100`, PostgreSQL dinámico. Stripe desactivado; checkout manual (`capture: false`). Datos del seed de campaña (29 productos visibles). Las capturas comparables están en `.test-results/ux-audit/dev-next/baseline/` y `.test-results/ux-audit/dev-next/after-final/`, con `metrics.json` y `axe.json` en cada carpeta.

### Método

- Playwright Chromium real, `es-MX`, viewports 1440×900, 390×844 y 720×900 (zoom 200 %), 1 muestra por ruta para capturas y 1 para métricas; se registran TTFB, LCP, CLS, long tasks, peticiones y peso transferido.
- Axe-core 4.10.2 (descargado a `.test-results/ux-audit/dev-next/tools/axe.min.js`, sin añadirlo a dependencias) con etiquetas WCAG 2.0/2.1/2.2 A y AA.
- Next dev, no build de producción: las cifras sirven para comparar antes/después en el mismo entorno, no como percentiles de producción.

### Hallazgos corregidos

| Pantalla | Problema | Evidencia | Severidad | Corrección | Resultado |
| --- | --- | --- | --- | --- | --- |
| Home | Título «Explora por categoría» con contraste 3,12:1 (`#9a9088` sobre blanco) | `axe.json` baseline `home-1440` / `home-390` | P2 accesibilidad | `category-explorer.tsx`: `text-jovy-ink-soft`, sin `opacity-90` | Axe: 0 violaciones en home |
| Checkout | CLS 0,4569 en escritorio y 0,5841 en móvil: el estado de carga usaba `max-w-3xl` y el layout final `max-w-6xl` | `baseline/metrics.json`; fuentes de layout-shift | P2 rendimiento percibido | `checkout-page.tsx`: skeleton con la geometría final; `checkout/loading.tsx` y estado vacío con `min-h` de viewport | CLS 0,0082 escritorio y 0 móvil |
| Carrito vacío | CLS 0,1836 por salto de `max-w-2xl` a `max-w-6xl` y pie visible | `baseline/metrics.json` | P2 | `cart-page.tsx`: mismo contenedor y `min-h-[60vh]` | CLS 0,0049 |
| Cuenta móvil | CLS 0,2545: skeleton genérico de dos bloques y footer visible durante la carga | `baseline/metrics.json`, fuentes de layout-shift | P2 | Skeleton con forma de cuenta, `cuenta/loading.tsx` alineado y `min-h` de viewport en `cuenta/layout.tsx` | CLS 0,0601 |
| Catálogo | El texto «los números indican resultados con el resto de filtros» no era cierto para categorías: se calculaban en servidor sin los filtros activos | `catalogo/page.tsx`, `catalog-page.tsx` | P2 confianza | Conteos recalculados en cliente con `allProducts` y los filtros activos | Los conteos cambian al filtrar; sin discrepancias |
| Catálogo | Tarjetas sin imagen quedaban en blanco | Captura `baseline/catalogo-1440.png` (productos sin asset) | P3 | Placeholder con marca JOVY y trama; `product-card-visual.tsx` + CSS | Tarjeta reconocible como «sin imagen» |
| Cuenta móvil | Navegación en pills con huérfano «Notificaciones» en una fila | `baseline/cuenta-390.png` | P3 | Rejilla 2 columnas en móvil, columna en escritorio; texto truncado y objetivo de 44 px | `after-final/cuenta-390.png` |
| Global | Banda crema bajo el pie en páginas cortas | `baseline/carrito-vacio-1440.png` | P3 | `layout.tsx`: `body` flex, contenido `flex-1` | Pie al final del viewport |
| Ficha | Etiquetas de especificaciones con tracking alto y cortes raros en columnas estrechas | `after/storefront-product-1440.png` | P3 | `catalog.css`: menos tracking, `min-width: 0`, `overflow-wrap` | Sin cortes en 1440/390/zoom |
| Checkout | Al confirmar, un fallo de transporte mostraba error genérico sin distinguir si el pedido existía | Revisión de `checkout-page.tsx`; misión P1 | P1 UX | Fases «Confirmando/Consultando», panel incierto con «Consultar pedido» y aviso de no volver a pagar | Estado incierto explícito; recuperación sin duplicar |
| Ficha de producto | Producto recién publicado desde Admin devolvía 404 aunque el handle era ASCII | `admin-e2e-final.log`; causa: caché `use cache` de minutos | P1 Admin→comprador | Relectura sin caché en `productos/[handle]` y unión CMS+Medusa en catálogo | Ficha 200 y catálogo 30 productos sin esperar TTL |

### Antes / después medido (dev, misma base y datos)

| Ruta | CLS antes | CLS después | LCP antes | LCP después |
| --- | ---: | ---: | ---: | ---: |
| Checkout con artículo 1440 | 0,4569 | 0,0082 | 268 ms | 184 ms |
| Checkout con artículo 390 | 0,5841 | 0 | 264 ms | 160 ms |
| Checkout vacío 1440 | 0,0316 | 0,0131 | 388 ms | 164 ms |
| Carrito vacío 1440 | 0,1836 | 0,019 | 2256 ms | 336 ms |
| Cuenta 1440 | 0,0489 | 0,0046 | 196 ms | 212 ms |
| Cuenta 390 | 0,2545 | 0,0601 | 200 ms | 156 ms |
| Catálogo 1440 | 0,0038 | 0,0935 | 768 ms | 612 ms |

El catálogo queda por debajo de 0,1 pero empeora por un cambio de nodo del pie durante la hidratación (fuente `FOOTER.app-footer`), no por las tarjetas: no hay cambio de geometría de producto. Se documenta como riesgo residual, no como mejora. LCP/TTFB de dev varían por compilación en caliente y no se usan para declarar cumplimiento.

### Accesibilidad

- Axe: baseline 1 violación seria (`color-contrast`); después 0 violaciones en las 16 rutas/estados capturados.
- Axe deja `color-contrast` como *incomplete* en pie y elementos con gradientes: requiere revisión manual; no se declara conformidad WCAG 2.2 AA.
- Teclado, foco, zoom 200 %, lector de pantalla y movimiento reducido no se ejecutaron de forma sistemática en esta ronda. El zoom 200 % se capturó (720×900) sin desbordamiento horizontal; el catálogo a ese ancho presenta CLS 0,0433.

### Límites

- Las capturas `after-final` se tomaron en el mismo laboratorio y con los mismos 29 productos que la baseline; no incluyen Admin.
- No se modificó la home ni el CMS: el hero es un componente sticky de 150svh y su evaluación completa requiere scroll, fuera de esta ronda.
- No se cambiaron componentes que ya funcionaban (galería, hover de tarjetas, Rings, carrito optimista) sin evidencia de defecto.

### Build de producción local

`next build` completó (74 rutas) y se sirvió con `next start` en el puerto 3200 contra el backend del laboratorio, Chromium 1440×900, 3 muestras por ruta. Sin throttling de red, CPU local: los valores no son percentiles representativos ni incluyen latencia de usuarios reales.

| Ruta | TTFB mediana | FCP mediana | LCP mediana | CLS mediana |
| --- | ---: | ---: | ---: | ---: |
| Home | 10 ms | 76 ms | 140 ms | 0 |
| Catálogo | 9 ms | 84 ms | 380 ms | 0,0935 |
| Producto | 7 ms | 228 ms | 228 ms | 0 |
| Carrito vacío | 14 ms | 60 ms | 60 ms | 0,0049 |
| Checkout vacío | 10 ms | 64 ms | 76 ms | 0,0102 |
| Cuenta | 11 ms | 64 ms | 64 ms | 0,0046 |

`next start` avisó que la configuración usa `output: "standalone"`; el servidor respondió correctamente. La medición de INP no se instrumentó con interacciones; no se declara cumplimiento p75. `jsKB` resultó 0 en la lectura de `transferSize` (recursos comprimidos/cacheados) y no se usa como métrica.
