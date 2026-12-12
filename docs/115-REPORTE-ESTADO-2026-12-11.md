# Reporte de estado — 2026-12-11

**Ámbito:** JovyCandy 3.0 · storefront + Admin + demo Docker · **Rama:** `dev`

## 1. Resumen ejecutivo

El proyecto está **operativo para demo local/LAN**. El flujo de producto ya permite asignar familia al crear y editar, la publicación exige vínculo explícito y el storefront agrupa por familia con logos.

El estado general es **verde en funcionalidad**, **amarillo en datos** y **amarillo en operación**:

- 60 productos activos, todos publicados y en el sales channel.
- 120 variantes, todas con precio y stock operativo.
- 60 fichas editoriales y 60 vínculos de familia, sin faltantes.
- 39 familias activas, de las cuales 5 son DEMO y están vacías.
- Solo 6 familias tienen logo.
- Las 120 variantes tienen `weight = NULL`.
- 36 de 60 miniaturas siguen guardadas con `localhost:9000`.

## 2. Estado técnico verificado

| Área | Estado |
|---|---|
| Git | `dev` en `57a1970`; limpio salvo `docs/.obsidian/workspace.json` |
| Gateway | `http://localhost:8080/health/ready` → 200 |
| Storefront | `http://localhost:8080/es` → 200 |
| Admin | `http://localhost:8080/app` → 200 |
| Backend | Contenedor healthy |
| Storefront | Contenedor healthy |
| PostgreSQL | Contenedor healthy |
| Build backend/Admin | 0 errores, 48 warnings de lint |
| Typecheck backend | OK |
| Pruebas dirigidas | Workflow de familia, permisos, ficha editorial y modo comercial OK |
| Suite unitaria completa | 1 fallo previo no relacionado en `routes/welcome/page.tsx` |
| E2E responsive | 14/14 en la matriz anterior |
| E2E carrusel | 2/2 en la matriz anterior |

## 3. Estado de datos del demo

Base: `jovycandy_demo` en `jovycandy-share-postgres-1`.

| Métrica | Valor |
|---|---|
| Productos activos | 60 |
| Productos publicados | 60 |
| Productos en sales channel | 60 |
| Variantes activas | 120 |
| Variantes con `weight` | 0 / 120 |
| Fichas editoriales activas | 60 |
| Vínculos producto → familia activos | 60 |
| Familias activas | 39 |
| Familias DEMO activas | 5 |
| Familias sin productos | 5 |
| Logos activos | 6 |
| Familias con logo | 6 de 34 reales |
| Imágenes activas | 114 |
| Productos sin thumbnail | 0 |
| Productos sin descripción | 0 |
| Miniaturas con `localhost:9000` | 36 |
| Miniaturas con CDN externo | 24 |
| Eventos | 3 (1 publicado y activo) |
| Banners | 2 (1 publicado y activo) |

### Datos huérfanos

- 4 vínculos producto → familia apuntan a productos demo de Medusa ya eliminados.
- 3 fichas editoriales apuntan a esos mismos productos eliminados.

No afectan la tienda, pero ensucian Admin y reportes.

## 4. Lo que ya funciona

### Producto y familia

- Selector obligatorio de familia en el alta.
- Guarda backend: `POST /admin/products` sin `additional_data.family_id` devuelve 400.
- Hook que crea el Module Link al confirmar el producto.
- Endpoint `PUT /admin/jovy/catalogue/products/:productId/family` para editar.
- Workflow con compensación y regla de una familia por producto.
- Selector en el detalle con distinción entre familia explícita y derivada por categoría.
- Publicación bloqueada si no hay vínculo explícito.

### Storefront

- Carrusel por familia con logos.
- Filtrado de productos por línea.
- Navegación vertical en escritorio y horizontal en móvil.
- Imágenes normalizadas al gateway.
- Catálogo, ficha, carrito y checkout funcionando.

### Admin

- CMS de catálogo, logos, contenido, marketing y eventos.
- Widget editorial con estado de publicación.
- Matriz responsive validada.
- Permisos por recurso y operación.

### Operación

- Un solo gateway Caddy en `8080`.
- Backend, storefront y Postgres internos.
- URLs públicas consistentes.
- Demo LAN accesible en `http://10.110.110.19:8080`.

## 5. Lo que falta

### Prioridad 0 — antes de una demo “seria”

1. **Limpiar la taxonomía de familias.**
   Hay 39 familias para 60 productos. Muchas son categorías amplias (`Rings`, `Gomitas de grenetina`, `Dulces y paletas`) mezcladas con líneas (`Chamoy Bears`, `Chamoy Rings Durazno`). Además hay 5 familias DEMO activas y vacías.
   Acción: taller con negocio, lista oficial de líneas, archivar DEMO y consolidar.

2. **Normalizar `variant.weight`.**
   Las 120 variantes tienen peso nulo. El storefront compensa leyendo título o metadata, pero Medusa usa `weight` para envío. Es deuda funcional, no solo estética.
   Acción: backfill desde `metadata.jovy_official_grams` o desde el valor de `Presentación`.

3. **CRUD de familias en Admin.**
   El API existe, pero no hay formulario para crear, renombrar, archivar o reordenar familias. Hoy se asignan, pero no se administran desde la UI.
   Acción: pestaña `Familias` dentro de Catálogo.

4. **Reglas de logo.**
   Falta exigir familia, evitar dos logos activos por familia, hacer `alt` obligatorio, mostrar preview contextual y filtrar por familia.
   Acción: endurecer el formulario actual de Logos.

5. **Limpiar huérfanos.**
   Eliminar los 4 vínculos y 3 fichas de los productos demo de Medusa ya borrados.

### Prioridad 1 — completar la ficha de producto

6. **Campos editoriales nuevos:**
   contenido neto, piezas por empaque, ingredientes, alérgenos, información nutrimental, conservación y vida de anaquel.
   Requiere migración append-only y sección nueva en la ficha.

7. **Logos para las líneas restantes.**
   Solo 6 de 34 familias reales tienen logo. El carrusel muestra texto para las demás.
   Acción: definir qué líneas deben tener logo y cargarlo.

8. **URLs de imagen canónicas al escribir.**
   36 miniaturas siguen guardadas con `localhost:9000`. El storefront las reescribe al leer, pero la base no debería guardar hosts internos.

9. **Seed versionado de logos y vínculos.**
   Los 6 logos viven solo en la base del contenedor. Un `down -v` los pierde.
   Acción: script idempotente de seed/restore.

10. **Pruebas E2E del alta con familia.**
    Se probó manualmente, pero falta un E2E automatizado: crear sin familia → error; crear con familia → link y carrusel correcto.

### Prioridad 2 — operación y polish

11. **Warning de Novedades en storefront.**
    El endpoint `/store/jovy/events` responde 200, pero el storefront registra `[cms] No se pudo consultar Novedades`. Es visualmente inocuo, pero indica un fallo de caché/normalización.

12. **Stripe deshabilitado en el demo.**
    `JOVY_STRIPE_SANDBOX_ENABLED=false`. Para probar pagos hace falta túnel HTTPS y credenciales sandbox.

13. **`docs/.obsidian/workspace.json` sigue trackeado.**
    Debe salir de Git y agregarse a `.gitignore` para que no vuelva a aparecer en cada status.

14. **Dependencia de la IP LAN.**
    Si cambia la IP del host/WSL, hay que volver a ejecutar `scripts/share-demo.ps1 -ConfigureLan`.

15. **Suite unitaria completa en verde.**
    Hay un fallo previo en `routes/welcome/page.tsx` que rompe la arquitectura declarada del Admin.

## 6. Qué podemos mejorar

### Datos y negocio

- Convertir la taxonomía en un catálogo cerrado y validado, no en texto libre.
- Separar categoría amplia, línea y campaña.
- Definir una regla única de precio por presentación y documentarla.
- Revisar si “Merch”, “Shirts”, “Pants” y “Sweatshirts” deben ser familias del catálogo de dulces.

### Admin

- Crear familia desde el mismo selector del producto.
- Preview del logo en el carrusel real.
- Mostrar “Sin logo” en familias que no lo tienen.
- Advertencia al archivar una familia con productos o logos.

### Backend

- Scripts de backfill reproducibles para peso y URLs.
- Validación de que la familia esté activa antes de publicar, ya existe; extenderla a logos.
- Limpieza programada de vínculos huérfanos.
- Logging más claro en el hook de creación.

### Storefront

- Fallback de peso desde título y metadata, ya existe; migrar a `variant.weight`.
- Resolver el warning de Novedades.
- Optimizar imágenes y cachear catálogo por familia.
- Revisar la carga inicial del carrusel cuando hay muchas familias sin logo.

### Operación

- Seed/restore del demo en un solo comando.
- Backup del volumen Postgres y de `static/`.
- Healthcheck del gateway y del backend en el script de arranque.
- Documentar el procedimiento de rotación de llaves demo.
- No exponer `8080` a Internet; el demo es solo LAN.

### Testing

- E2E de alta con/sin familia.
- Integración HTTP del endpoint de familia.
- Prueba de compensación del workflow.
- Prueba de que el carrusel no muestra familias DEMO.
- Prueba de publicación bloqueada sin vínculo explícito.

## 7. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Custom field experimental de Medusa | Puede romperse al actualizar | Probar en upgrade; migrar al API estable cuando exista |
| Base del demo no reproducible | `down -v` pierde logos y datos | Seed/restore versionado |
| 120 variantes sin peso | Envío y cálculos incorrectos | Backfill y validación |
| Taxonomía ambigua | Carrusel y logos inconsistentes | Lista oficial de líneas |
| Stripe deshabilitado | Checkout con pago no probado | Túnel HTTPS + sandbox |
| IP LAN fija | El demo deja de verse si cambia | Re-ejecutar `-ConfigureLan` |
| Fallo previo en suite unitaria | CI/calidad engañosa | Corregir `routes/welcome` |

## 8. Próximos pasos recomendados

1. **Limpiar datos del demo:** DEMO families, huérfanos, 4 vínculos y 3 fichas.
2. **Backfill de peso** en las 120 variantes.
3. **Taller de taxonomía** con negocio para dejar la lista oficial de líneas.
4. **CRUD de familias** en Admin.
5. **Reglas de logo** y logos faltantes.
6. **Campos editoriales** (alérgenos, ingredientes, contenido neto).
7. **Seed versionado** de logos y vínculos.
8. **E2E del alta con familia** y cierre de la suite unitaria.

## 9. Comandos de verificación

```powershell
# Salud del demo
Invoke-WebRequest http://localhost:8080/health/ready

# Tipos y build
pnpm --filter @dtc/backend typecheck
pnpm --filter @dtc/backend build

# Pruebas dirigidas
pnpm --dir apps/backend test:unit

# Contenedores
wsl -d Debian -- docker ps --filter name=jovycandy-share
```
