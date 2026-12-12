# Preparación y congelación de demo — 2026-12-11

> **Nota histórica (2026-12-12):** este documento describe la demo antes de la
> remediación crítica. Los secretos `demo-only-*` fueron retirados y rotados. El
> estado vigente está en `docs/seguridad/REMEDIACION-CRITICA-2026-12-12.md`.

**Ámbito:** rama `dev`, entorno Docker LAN `jovycandy-share`  
**Modo:** preparación de demo, sin desarrollo nuevo y sin commit/push  
**Última validación:** 2026-12-11, posterior al rebuild de storefront y a la corrección de multimedia

## 1. Baseline de demostración

### 1.1 Identidad de la versión ejecutada

| Elemento | Valor |
|---|---|
| Rama | `dev` |
| HEAD | `57a19707d78dbbf92e306d9226b4fa998acba09d` |
| Gateway | `http://10.110.110.19:8080` |
| Storefront | `/es` |
| Medusa Admin | `/app` |
| Base de datos | PostgreSQL `jovycandy_demo` |
| Imagen backend | `jovycandy-demo-backend:local` (`693c37e1eb59`) |
| Imagen storefront | `jovycandy-demo-storefront:local` (`87adaa336031`) |
| Modo de despliegue | `DEPLOYMENT_ENV=development` |
| Checkout | Manual de laboratorio, sin captura ni cobro |
| Producción | **NO-GO**, independiente de la demo |

La versión ejecutada no es igual al último commit: incluye los cambios locales de demo.
Esos cambios están capturados en la baseline.

**Diferencias respecto a HEAD:**

- **Admin:** filtro de familias DEMO/vacías en alta, detalle y logos; ruta `welcome`
  delgada y lógica movida a `features/welcome`.
- **Storefront:** switch ES/EN conserva token; `layout` ya no consulta Novedades; el
  fetch de eventos se limita al home; cookie de carrito no `Secure` en demo.
- **Configuración:** `compose.yaml` con `DEPLOYMENT_ENV=development`,
  `JOVY_MANUAL_CHECKOUT_FOR_E2E` y `JOVY_COMMERCE_SECRET` compartido.
- **Datos:** 38 `product.metadata` reescritos al gateway; no forma parte del código y sí
  del respaldo final de PostgreSQL.
- **Documentación y scripts:** `docs/115`, `docs/116`, `scripts/demo/`.
- **Ajeno preservado:** `docs/.obsidian/workspace.json` no se incluye en la baseline.

### 1.2 Artefactos recuperables

Directorio: `C:\Users\opdatos\AppData\Local\Temp\opencode\jovy-baseline-2026-12-11\`

| Archivo | Contenido | SHA-256 |
|---|---|---|
| `changes.patch` | Cambios locales sobre HEAD, sin `docs/.obsidian/workspace.json` | `F673167857F7ED75828B9C1BFD63E98831CB853A2019F99212905DCD4C2C713A` |
| `untracked.tar.gz` | Archivos nuevos propios: welcome, filtro de familias, docs 115/116 y scripts demo | `8117957B2C95895B56538E100293FDA278245A309DE067885D323BFB3E25A8A8` |
| `untracked-files.txt` | Lista exacta del contenido del tar | — |
| `compose.yaml` | Configuración actual de la demo | — |
| `compose.share.yaml` | Overlay LAN | — |
| `Caddyfile` | Gateway | — |
| `share-demo.ps1` | Arranque y configuración LAN | — |
| `metadata.txt` | HEAD, estado Git, contenedores e imágenes | — |
| `README.md` | Procedimiento de restauración | — |

La baseline **no contiene** `.env`, cookies, tokens de pedido ni credenciales completas.
Los valores `demo-only-*` que aparecen en `compose.yaml` son valores por defecto ya
versionados en el repositorio, no secretos de producción.

### 1.3 Restauración de código

```powershell
# Desde la raíz del repo, sin cambios locales pendientes
git checkout 57a19707d78dbbf92e306d9226b4fa998acba09d
git apply C:\Users\opdatos\AppData\Local\Temp\opencode\jovy-baseline-2026-12-11\changes.patch
tar -xzf C:\Users\opdatos\AppData\Local\Temp\opencode\jovy-baseline-2026-12-11\untracked.tar.gz -C .
pnpm install
```

Después, restaurar datos y multimedia solo con aprobación. La restauración de base es
destructiva para el volumen actual; no ejecutarla durante la demo.

### 1.4 Límites de la baseline

- No se hizo commit, push, merge ni despliegue remoto.
- `docs/.obsidian/workspace.json` es un cambio ajeno y se preservó fuera de Git.
- La baseline de código no incluye la base de datos ni el volumen de multimedia; ambos
  tienen respaldos separados.
- El pedido #39 vive en la base respaldada; no está en el código.

## 2. Matriz de decisiones de negocio

### 2.1 Taxonomía actual (39 familias)

No se aplicó ningún cambio de clasificación. La tabla conserva la foto real para la
reunión.

| # | Familia actual | Productos activos | Logo | Propuesta |
|---|---|---:|---|---|
| 1 | Gomitas de grenetina | 9 | No | Categoría amplia |
| 2 | Dulces y paletas | 8 | No | Categoría amplia |
| 3 | Rings | 7 | No | Categoría amplia / decidir si es línea |
| 4 | Piñatero | 3 | No | Categoría amplia |
| 5 | Sazonador | 3 | No | Categoría amplia |
| 6 | Chamoy | 1 | No | Categoría amplia |
| 7 | Gomitas de almidón | 1 | No | Categoría amplia / duplicado |
| 8 | Blue Sharks | 3 | No | Línea |
| 9 | Enchilokas | 3 | Sí | Línea |
| 10 | Revolcados Mix | 2 | No | Línea (revisar duplicado) |
| 11 | BABY GUMMY MIX | 1 | No | Línea |
| 12 | CONILOKOS GUMMIES | 1 | No | Línea |
| 13 | Chamoy Bears | 1 | Sí | Línea |
| 14 | Chamoy Manguito | 1 | No | Línea |
| 15 | Chamoy Rings Durazno | 1 | Sí | Línea |
| 16 | Chamoy Rings Sandía | 1 | Sí | Línea |
| 17 | Chamoy Worms | 1 | No | Línea |
| 18 | FANTASY GUMMY MIX | 1 | No | Línea |
| 19 | FRUTÁSTIKA GUMMIES | 1 | No | Línea |
| 20 | GUMMI BEARS | 1 | Sí | Línea |
| 21 | GUMMI BEARS NEON | 1 | No | Línea |
| 22 | Gummy Happy Mix | 1 | No | Fusionar con Happy Mix |
| 23 | Happy Mix | 1 | Sí | Línea |
| 24 | MINI GUMMI BEARS | 1 | No | Línea |
| 25 | PREMIUM PIÑATERO | 1 | No | Línea |
| 26 | SWEET HEART | 1 | No | Línea |
| 27 | Tropi Mix | 1 | No | Línea |
| 28 | WORMS GUMMIES | 1 | No | Línea |
| 29 | WORMS GUMMIES NEON | 1 | No | Línea |
| 30 | Watermelon Slices | 1 | No | Línea |
| 31 | Merch | 0 | No | Archivar |
| 32 | Shirts | 0 | No | Archivar |
| 33 | Pants | 0 | No | Archivar |
| 34 | Sweatshirts | 0 | No | Archivar |
| 35 | DEMO Comercial 1794587854395 | 0 | No | Archivar |
| 36 | DEMO Comercial 1794590609522 | 0 | No | Archivar |
| 37 | DEMO Comercial 1794590636935 | 0 | No | Archivar |
| 38 | DEMO Familia editorial 1794663125317 | 0 | No | Archivar |
| 39 | DEMO Familia editorial 1794663303039 | 0 | No | Archivar |

**Lectura:** 30 familias tienen productos activos; 9 están vacías. Solo 6 de las 30
tienen logo. La demo oculta las 9 vacías en los selectores, sin borrarlas ni cambiar la
taxonomía.

**Propuesta base:** convertir las 7 categorías amplias en categorías comerciales,
conservar las 23 líneas reales, fusionar `Gummy Happy Mix` con `Happy Mix` y archivar
las 9 familias vacías. Resultado: ~22 familias comerciales.

### 2.2 Duplicados y ambigüedades

| Caso | Situación | Decisión requerida |
|---|---|---|
| Enchilokas Mango | 2 productos: `jovy-mx-enchilokas-enchilokas-mango` (Enchilokas) y `jovy-enchilokas-mango` (Gomitas de almidón) | Cuál se conserva y cuál se archiva |
| Durazno | `Aros Chamoy Durazno`, `Aros Sabor Durazno`, `Chamoy Rings Durazno`, `Rings Durazno` | Cuál es la línea oficial y qué productos son legado |
| Sandía | `Aros Sabor Sandía`, `Chamoy Rings Sandía`, `Rings Sandía` | Cuál es la línea oficial |
| Happy Mix | `Gummy Happy Mix` y `Happy Mix` | Fusionar o diferenciar |
| Revolcados | `Revolcado Mix` y `Revolcados Mix` | Fusionar o diferenciar |
| Rings | 7 productos bajo una familia genérica | Una línea “Rings” o una línea por sabor |

### 2.3 Matriz de decisiones

| ID | Decisión | Opciones | Recomendación | Dueño | Estado |
|---|---|---|---|---|---|
| D1 | Taxonomía oficial | Categorías amplias vs líneas | Aprobar propuesta base y archivar vacías | Negocio | Pendiente de reunión |
| D2 | Duplicados de producto | Conservar, fusionar o archivar | Resolver Durazno, Sandía, Enchilokas, Happy Mix y Revolcados | Negocio | Pendiente de reunión |
| D3 | Logos faltantes | 24 líneas sin logo | Definir cuáles deben llevar logo en la siguiente fase | Negocio | Pendiente de reunión |
| D4 | Familias DEMO y vacías | Mostrar, ocultar o archivar | Ya ocultas en selectores; archivar formalmente después | Negocio + Dev | Ocultas en demo |
| D5 | Familia obligatoria en logo | Obligatoria u opcional | Hacerla obligatoria | Negocio + Dev | Implementado |
| D6 | 8 variantes por pieza sin peso | Gramos por pieza o dejar `null` | Definir peso por pieza o aceptar `null` | Negocio | Pendiente de reunión |
| D7 | Novedades vacías | Corregir fetch o aceptar | Fetch limitado al home; estado vacío intencional | Dev | Resuelto |
| D8 | Estado de pedido en inglés | Conservar token o no | Conservar token en el switch | Dev | Resuelto y validado |
| D9 | Pedido de prueba #39 | Conservar o cancelar | Conservar como evidencia o cancelar después | Negocio | Pendiente de reunión |
| D10 | Checkout de demo | Manual o Stripe sandbox | Manual para demo; Stripe/HTTPS para producción | Negocio + Dev | Manual en demo |
| D11 | CRUD de familias | Construir o no | Fuera de alcance de la demo | Negocio + Dev | Fuera de alcance |
| D12 | Prueba desde dispositivo físico | Ejecutar o no | Ejecutar smoke test final en un equipo de la LAN | Dev | **BLOQUEADO** |

### 2.4 Qué se decide en la reunión y qué queda para después del MVP

| Tema | Decisión de la reunión | Fase |
|---|---|---|
| Taxonomía | Categorías comerciales vs líneas; nombres definitivos | Catálogo final |
| Duplicados | Producto oficial por sabor y legado a archivar | Catálogo final |
| Logos | Líneas que requieren logo y prioridad | Catálogo final |
| Familias vacías | Archivar formalmente DEMO/Merch/Shirts/Pants/Sweatshirts | Catálogo final |
| Presentaciones por pieza | Peso por pieza y unidad logística | Catálogo final / Operaciones |
| Información obligatoria | Campos mínimos de producto y ficha editorial | Catálogo final |
| Experiencia de compra | Claridad de catálogo, carrito, checkout y estado de pedido | MVP |
| Reglas comerciales | Envío, impuestos, devoluciones, medios de pago | Posterior al MVP |
| Producción | Seguridad, TLS, cookies, Stripe real y cierre técnico | Posterior al MVP |

## 3. Estado de los datos de presentación

| Métrica | Valor | Nota |
|---|---:|---|
| Productos publicados | 60 | Visibles en Admin y catálogo |
| Variantes activas | 120 | Sin cambios de catálogo |
| Variantes con peso | 112 | 61 por metadata oficial + 51 por título |
| Variantes sin peso | 8 | Presentaciones por piezas; no bloquean venta |
| Familias totales | 39 | Sin cambios de taxonomía |
| Familias con productos | 30 | Visibles en selectores |
| Familias vacías | 9 | 5 DEMO + Merch/Shirts/Pants/Sweatshirts, ocultas |
| Logos | 6 | Chamoy Bears, Rings Durazno, Rings Sandía, Enchilokas, Happy Mix, Gummi Bears |
| Vínculos huérfanos | 0 | Verificado en fichas y familias |
| URLs `localhost:9000` | 0 | Columnas y metadata de producto |
| Pedido de referencia | #39 | $609.00 MXN, autorizado sin captura |

Comprobaciones visuales:

- Las 54 imágenes de la portada cargaron; 0 rotas.
- El catálogo mostró 49 resultados en la categoría mostrada (46 comprables + 3 solo
  catálogo) y 14 tarjetas por página; 0 imágenes rotas.
- El detalle de producto mostró 3 presentaciones y precios correctos.
- El Admin mostró 60 productos (“20 of 60 results”, 3 páginas) sin familias DEMO.
- El Admin mostró 6 logos y 30 familias seleccionables.
- El pedido #39 conserva `Authorized`, `Not fulfilled`, `$609.00 MXN` y
  `System (DEFAULT)`.

No se inventó información comercial faltante ni se fusionaron familias o productos.

## 4. Correcciones aplicadas

### 4.1 Respaldos

| Respaldo | Archivo | Tamaño |
|---|---|---:|
| PostgreSQL inicial | `jovy-backups\jovycandy_demo-20261211-071821.sql.gz` | 921,414 bytes |
| PostgreSQL final | `jovy-backups\jovycandy_demo-final-20261211-093425.sql.gz` | 893,313 bytes |
| Multimedia | `jovy-backups\media-20261211-084012.tar.gz` | 258,180,933 bytes |

El respaldo final se tomó después de la corrección de multimedia y es el recomendado
para recuperar el estado exacto de la demo. `gzip -t` pasó correctamente. La multimedia
contiene 2,574 entradas.

### 4.2 Datos huérfanos

- 3 fichas editoriales de productos Medusa eliminados: soft-delete aplicado.
- 4 vínculos de familia de productos eliminados: ya estaban soft-deleted; verificados.
- Resultado final: 0 vínculos huérfanos y 0 fichas huérfanas.

### 4.3 Referencias multimedia

Se reescribió `http://localhost:9000` al gateway `http://10.110.110.19:8080` en columnas:

| Tabla | Filas |
|---|---:|
| `product.thumbnail` | 37 |
| `image.url` | 92 |
| `cart_line_item.thumbnail` | 39 |
| `order_line_item.thumbnail` | 14 |

Durante la congelación se detectó una superficie adicional: 38 productos conservaban
URLs `localhost:9000` dentro de `metadata` (visuales de tarjeta, hover y gummy). Se
reescribieron en la misma transacción. Resultado final: 0 referencias en columnas y 0 en
metadata de producto.

### 4.4 Peso de variantes

- 120 variantes activas.
- 112 con peso: 61 por metadata oficial + título coincidente; 51 por título explícito
  `g`/`kg`.
- 8 sin peso: presentaciones por piezas (`10 piezas`, `11 piezas`, `20 piezas`,
  `48 piezas`).
- 0 conflictos entre metadata y título.
- Scripts reproducibles:
  - `scripts/demo/backfill-variant-weights.sql`
  - `scripts/demo/clean-demo-data.sql`

### 4.5 Fallo unitario

- `routes/welcome/page.tsx` hacía fetch/estado dentro de una ruta.
- La lógica se movió a `admin/features/welcome/components/welcome-page.tsx`.
- `src/admin/__tests__/architecture.test.ts`: 7/7 PASS.

### 4.6 Pruebas focalizadas

43/43 PASS en workflow de familia, ficha editorial, endpoint editorial, permisos y
arquitectura del Admin.

### 4.7 Correcciones de entorno para la demo

| Problema | Corrección | Resultado |
|---|---|---|
| Carrito se perdía al navegar | `DEPLOYMENT_ENV=development` y cookie no `Secure` | Carrito persiste |
| Enlace de estado del pedido daba 404 | `JOVY_COMMERCE_SECRET` compartido con backend | Pedido #39 abre |
| Checkout sin pago disponible | `JOVY_MANUAL_CHECKOUT_FOR_E2E=true` | Pago manual, sin captura |
| DEMO/vacías en selectores | `visible-families.ts` en producto y logos | 30 familias, 0 DEMO/vacías |
| Switch EN perdía token | `prefetch={false}` + conservar `search/hash` | ES↔EN sin 404 y con token |
| Warning `[cms]` de Novedades | Solo el home consulta eventos | Sin warning de ejecución |
| Imágenes de tarjeta en Admin | 38 `product.metadata` reescritos al gateway | 0 imágenes rotas |

### 4.8 Pedido de prueba

- Pedido **#39**, `demo@jovy.test`, 2 × Chamoy Rings Durazno 1kg.
- Subtotal $510.00 + envío $99.00 = **$609.00 MXN**.
- Pago `System (DEFAULT)` **autorizado, no capturado**.
- Total cobrado: $0.00.
- Visible en Admin como `Authorized / Not fulfilled`.
- No se creó un pedido nuevo durante la congelación; se reutiliza #39 como evidencia.

### 4.9 Alcance respetado

- No se aplicaron cambios de clasificación de familias.
- No se eliminaron volúmenes ni registros históricos.
- No se ejecutaron cobros live.
- No se hizo commit ni push.
- `docs/.obsidian/workspace.json` se preservó fuera de Git.

## 5. Validación final con OpenCode Browse MCP

Browse se conectó al navegador real y se usaron clics, formularios, DOM, consola y red
sobre `http://10.110.110.19:8080`. No se sustituyó por HTTP, Vitest ni Playwright.

| # | Recorrido | Resultado | Evidencia | Notas |
|---:|---|---|---|---|
| 1 | Inicio y navegación principal | PASS | `24-freeze-home.png` | 54 imágenes, 0 rotas, 0 errores de consola |
| 2 | Carrusel de familias | PASS | `25-freeze-familia.png` | Familias reales; clic lleva al catálogo; sin DEMO |
| 3 | Catálogo y filtros | PASS | `26-freeze-catalogo.png` | 49 resultados, 46 comprables, 14 tarjetas, filtros y paginación |
| 4 | Ficha de producto | PASS | `27-freeze-variante.png` | Precio, presentaciones, familia y peso visibles |
| 5 | Selección de variante | PASS | DOM + `27` | 250 g seleccionado; se agregó la presentación correcta |
| 6 | Carrito persistente | PASS | `28-freeze-carrito-dialog.png`, `29-freeze-carrito.png` | 2 líneas (170 g y 250 g); persiste al navegar y recargar |
| 7 | Checkout manual | PASS | `30-freeze-checkout.png` | Contacto, dirección y resumen; pago manual de laboratorio |
| 8 | Confirmación del pedido | PASS (reutilizado) | `19-checkout-confirmacion.png` | Pedido #39 vigente; no se creó otro pedido |
| 9 | Consulta del pedido invitado | PASS | `31-freeze-pedido-en.png` | #39 abre con token; ES→EN→recarga→ES conserva token |
| 10 | Admin login y módulos | PASS | `32-freeze-admin-productos.png` | 60 productos, 6 logos, sin DEMO; sesión autorizada |
| 11 | Consulta del pedido #39 | PASS | `33-freeze-admin-pedido.png` | Authorized, Not fulfilled, $609.00 MXN |
| 12 | Visualización responsive | PASS | `34`, `35b`, `36` | 390×844: sin overflow, menú móvil abre y navega |

### Consola y red

- Storefront: 400 peticiones capturadas, **0 fallos**, **0 errores de consola**.
- Admin final: **0 errores de consola**, **0 imágenes rotas**.
- En la primera pasada del Admin apareció un `ERR_CONNECTION_REFUSED` por una imagen
  `localhost:9000`; se corrigieron 38 metadata y se volvió a validar con Browse.
- Switch de idioma: ES→EN→recarga→ES sin 404 y con token conservado.
- Novedades: sin warning `[cms]` en los logs posteriores al rebuild; el evento
  “DEMO Lanzamiento Verano” se muestra en el home.

### Incidencia detectada y corregida en esta fase

| Incidencia | Causa | Corrección | Verificación |
|---|---|---|---|
| Imagen de tarjeta no cargaba en Admin | URLs `localhost:9000` en `product.metadata` | Reescritura al gateway en 38 productos | Browse sin errores y sin imágenes rotas |

## 6. Smoke test desde dispositivo físico

**Estado: BLOQUEADO.** No hubo un dispositivo físico adicional disponible durante esta
ejecución. No se inventaron resultados y **WSL no se usa como equivalente** al equipo de
presentación. El GO pleno queda pendiente de este paso.

### Procedimiento exacto

1. Conectar el dispositivo a la misma red LAN del host (evitar red de invitados o
   aislamiento de clientes).
2. Abrir `http://10.110.110.19:8080/health/ready` y confirmar `200`.
3. Abrir `http://10.110.110.19:8080/es` y confirmar que cargan las imágenes.
4. Recorrer catálogo, una ficha de producto y una variante.
5. Agregar un producto al carrito, navegar a otra pantalla y confirmar persistencia.
6. Abrir `http://10.110.110.19:8080/app` e iniciar sesión con el usuario demo autorizado
   definido en el entorno (`DEMO_ADMIN_EMAIL`); no registrar la contraseña.
7. Confirmar que el Admin carga productos y el pedido #39.
8. Recargar el Admin y comprobar persistencia básica de sesión.
9. Registrar IP del dispositivo, navegador, hora y capturas.

### Checklist

| Paso | Esperado | Resultado |
|---|---|---|
| Gateway responde | `200` en `/health/ready` | PENDIENTE |
| Portada carga | Imágenes y navegación | PENDIENTE |
| Catálogo y producto | Filtros, ficha y variante | PENDIENTE |
| Carrito | Persiste entre pantallas | PENDIENTE |
| Admin | Login autorizado y módulos | PENDIENTE |
| Pedido #39 | Visible desde Admin | PENDIENTE |
| Sesión | Persiste al recargar | PENDIENTE |

Si el dispositivo no alcanza el gateway, revisar firewall del host y que el puerto
`8080` esté publicado en `0.0.0.0`; no abrir la demo a Internet.

## 7. Guion de presentación (25–30 minutos)

**Objetivo:** validar con Comercial, Marketing, Operaciones y Dirección que la
experiencia y el catálogo son presentables, y registrar decisiones de negocio.

| Tiempo | Bloque | Acción | Mensaje |
|---|---|---|---|
| 0:00–0:03 | Apertura | Contexto y alcance | “Mostramos la tienda y el Admin con datos reales; no es producción” |
| 0:03–0:06 | Inicio | Portada, certificaciones y propuesta de marca | Experiencia de marca y contenido |
| 0:06–0:10 | Familias | Carrusel de familias | Cómo se agrupa el catálogo |
| 0:10–0:13 | Catálogo | Filtros, orden y paginación | Encontrar producto rápido |
| 0:13–0:17 | Producto | Ficha, presentaciones y carrito | Precio, peso y compra clara |
| 0:17–0:22 | Checkout | Datos, envío, pago manual y confirmación #39 | Flujo completo sin cobro real |
| 0:22–0:24 | Pedido | Estado del pedido y switch ES/EN | Autoservicio del cliente |
| 0:24–0:29 | Admin | Productos, familia, ficha editorial, logos y pedidos | Operación y contenido |
| 0:29–0:30 | Cierre | Decisiones y siguientes pasos | Qué se aprueba hoy |

### Recorrido comercial

1. Inicio: marca, certificaciones y accesos principales.
2. Carrusel de familias: explicar categorías amplias vs líneas reales.
3. Catálogo: filtros por familia, presentación, certificación y disponibilidad.
4. Producto: elegir una presentación (por ejemplo 250 g) y mostrar precio.
5. Carrito: agregar, cambiar cantidad y comprobar persistencia.
6. Checkout: datos de contacto, dirección, envío y pago manual.
7. Confirmación: pedido #39, total $609.00 MXN, pago autorizado sin captura.
8. Estado del pedido: abrir desde el enlace, cambiar a English y volver a Español.

### Recorrido administrativo

1. Admin → Productos: 60 productos y estados.
2. Detalle: familia, contenido editorial y presentaciones.
3. Alta: campo “Familia / línea” con 30 opciones, sin DEMO ni vacías.
4. Logos: 6 logos y asociación a familias.
5. Pedidos: pedido #39 con `Authorized / Not fulfilled` y `System (DEFAULT)`.

### Preguntas para validar con negocio

- ¿La taxonomía debe leerse como categorías comerciales o como líneas de producto?
- ¿Qué producto se conserva en Durazno, Sandía, Enchilokas, Happy Mix y Revolcados?
- ¿Qué líneas deben llevar logo y en qué orden?
- ¿Se archivan formalmente las 9 familias vacías?
- ¿Cómo se define el peso de las 8 presentaciones por pieza?
- ¿Qué información es obligatoria antes de publicar un producto?
- ¿El flujo de compra y el estado del pedido son comprensibles para el cliente?
- ¿Qué reglas comerciales faltan para producción (envío, impuestos, devoluciones, pagos)?

No usar terminología técnica con Dirección; hablar de catálogo, contenido, operación y
experiencia de compra.

## 8. Acta de validación de negocio

**Fecha:** ____________________  
**Sede / videollamada:** ____________________  
**Asistentes:** ____________________  
**Versión demostrada:** HEAD `57a1970` + baseline de demo del 2026-12-11  
**Ambiente:** `http://10.110.110.19:8080`

### Clasificación

- **APROBADA**
- **APROBADA CON AJUSTES**
- **RECHAZADA**
- **PENDIENTE DE DECISIÓN**

### Registro

| Funcionalidad / tema | Observaciones | Decisión | Responsable | Prioridad | Fecha objetivo | Evidencia |
|---|---|---|---|---|---|---|
| Taxonomía de categorías y líneas | | PENDIENTE DE DECISIÓN | | | | `25-freeze-familia.png` |
| Duplicados Durazno/Sandía/Enchilokas/Happy Mix/Revolcados | | PENDIENTE DE DECISIÓN | | | | Matriz 2.2 |
| Logos faltantes | | PENDIENTE DE DECISIÓN | | | | `11/12-admin-logo-form.png` |
| Familias DEMO y vacías | | PENDIENTE DE DECISIÓN | | | | `32-freeze-admin-productos.png` |
| Presentaciones por pieza y peso | | PENDIENTE DE DECISIÓN | | | | Sección 4.4 |
| Información obligatoria de producto | | PENDIENTE DE DECISIÓN | | | | `09b-admin-producto-detalle.png` |
| Catálogo y filtros | | PENDIENTE DE DECISIÓN | | | | `26-freeze-catalogo.png` |
| Ficha de producto y variantes | | PENDIENTE DE DECISIÓN | | | | `27-freeze-variante.png` |
| Carrito y persistencia | | PENDIENTE DE DECISIÓN | | | | `28/29-freeze-carrito.png` |
| Checkout manual y confirmación | | PENDIENTE DE DECISIÓN | | | | `30`, `19` |
| Estado del pedido ES/EN | | PENDIENTE DE DECISIÓN | | | | `31-freeze-pedido-en.png` |
| Admin productos y contenido editorial | | PENDIENTE DE DECISIÓN | | | | `32`, `09b` |
| Admin logos | | PENDIENTE DE DECISIÓN | | | | `11/12` |
| Admin pedidos / pedido #39 | | PENDIENTE DE DECISIÓN | | | | `33-freeze-admin-pedido.png` |
| Reglas comerciales (envío, impuestos, devoluciones, pagos) | | PENDIENTE DE DECISIÓN | | | | Pendiente de negocio |
| Producción | | PENDIENTE DE DECISIÓN | | | | Dictamen NO-GO |

### Acuerdos y siguientes pasos

| Acuerdo | Responsable | Fecha | Estado |
|---|---|---|---|
| | | | PENDIENTE |
| | | | PENDIENTE |
| | | | PENDIENTE |

**Regla:** no registrar aprobaciones que no se hayan dado en la reunión. Las
observaciones deben poder convertirse después en fases y tareas del gestor de proyectos.

## 9. Operación y contingencia

### 9.1 Arranque

```powershell
# Desde la raíz del repo
wsl -d Debian -- bash -lc "cd '/mnt/c/Users/opdatos/Documents/github/jovycandy-com-mx/prototipo' && env DEMO_BIND_ADDRESS=0.0.0.0 GATEWAY_PORT=8080 PUBLIC_BASE_URL=http://10.110.110.19:8080 PUBLIC_STOREFRONT_URL=http://10.110.110.19:8080 PUBLIC_MEDUSA_URL=http://10.110.110.19:8080 DEMO_DEPLOYMENT_ENV=development docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml up -d"
```

Verificar:

```powershell
Invoke-WebRequest http://10.110.110.19:8080/health/ready
wsl -d Debian -- docker ps --filter name=jovycandy-share
```

Abrir:

- Tienda: `http://10.110.110.19:8080`
- Admin: `http://10.110.110.19:8080/app`
- Usuario demo: `DEMO_ADMIN_EMAIL` definido en el entorno. La contraseña no se
  documenta ni se comparte en capturas.

### 9.2 Cierre seguro

```powershell
wsl -d Debian -- docker compose -p jovycandy-share -f compose.yaml -f compose.share.yaml stop
```

No usar `docker compose down -v`. Los volúmenes de base y multimedia deben conservarse.

### 9.3 Si cambia la IP LAN

```powershell
powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1 -ConfigureLan
```

Las URLs de multimedia son absolutas al gateway. Si cambia la IP, además de reconfigurar
el gateway hay que reescribir el host anterior en `product.thumbnail`, `image.url`,
`cart_line_item.thumbnail`, `order_line_item.thumbnail` y `product.metadata`. Hacer
respaldo antes y aplicar solo en el entorno demo.

### 9.4 Si el gateway no responde

```powershell
wsl -d Debian -- docker restart jovycandy-share-gateway-1
Invoke-WebRequest http://localhost:8080/health/ready
```

### 9.5 Si falla la base o la multimedia

- No usar `down -v`.
- PostgreSQL recomendado: `jovycandy_demo-final-20261211-093425.sql.gz`.
- PostgreSQL inicial: `jovycandy_demo-20261211-071821.sql.gz`.
- Multimedia: `media-20261211-084012.tar.gz`.
- Restaurar solo con aprobación; el procedimiento es destructivo para el volumen actual.

### 9.6 Si falla el checkout

- Mantener `JOVY_MANUAL_CHECKOUT_FOR_E2E=true` y `DEPLOYMENT_ENV=development`.
- No activar Stripe live.
- Usar el pedido #39 como evidencia si no se puede crear otro.

### 9.7 Reglas de la demo

- No habilitar Stripe live ni cobros reales.
- No exponer `http://10.110.110.19:8080` a Internet.
- No ejecutar migraciones, resets ni limpiezas durante la presentación.
- No fusionar familias ni productos sin aprobación de negocio.

## 10. Dictamen final

### Demo LAN: **GO CONDICIONADO**

La versión está congelada, respaldada y validada con Browse real. El flujo comercial y el
administrativo funcionan; los datos de presentación están completos y las familias
DEMO/vacías están ocultas.

La única condición para GO pleno es el **smoke test desde el dispositivo físico de
presentación**. Esta ejecución cubrió host + WSL, pero no equivale al equipo real.

### Producción: **NO-GO**

Se mantiene independiente por cookies de demo sin `Secure`, checkout manual, secretos
demo, HTTP sin TLS, taxonomía/duplicados pendientes, 8 variantes sin peso, custom field
experimental, Stripe real no probado y falta de cierre de seguridad, accesibilidad y
rendimiento.

### Estado por entregable

| Entregable | Estado |
|---|---|
| A. Baseline de demostración | LISTO — código, configuración y respaldos identificables |
| B. Matriz de Browse MCP | LISTO — 12 recorridos, evidencias y consola/red |
| C. Checklist de dispositivo físico | BLOQUEADO — procedimiento y checklist preparados |
| D. Guion de presentación | LISTO — 25–30 minutos, recorrido comercial y administrativo |
| E. Matriz de decisiones de negocio | LISTO — taxonomía, duplicados, logos y políticas |
| F. Acta de validación | LISTO — plantilla sin aprobaciones inventadas |
| G. Guía de operación | LISTO — arranque, verificación y contingencia |

**Fin de la preparación.** No se inicia una fase nueva hasta recibir los resultados de la
reunión de validación.
