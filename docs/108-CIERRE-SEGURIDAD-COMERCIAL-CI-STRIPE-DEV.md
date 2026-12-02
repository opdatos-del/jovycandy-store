# Seguridad comercial, CI y Stripe DEV

**Estado: EN IMPLEMENTACIÓN. No es un cierre ni una autorización de despliegue.**

## Estado inicial

- Rama `dev`, HEAD y referencia local `origin/dev`: `696b983580eadc13660634397af3bda3f25d2005`. Árbol limpio al inicio; no se actualizó la referencia remota con fetch.
- CI `46880252057`, sobre ese commit: falla auditoría de dependencias; integración HTTP, módulos, tipos, lint y builds aprobaron en esa ejecución.
- Puerto PostgreSQL 5432 ocupado; no se conectó ni escribió en esa instancia. `ux-lab status`: sin laboratorio registrado.

## Visibilidad comercial

**P0 abierto:** la prueba HTTP demuestra que `/store/products` expone un producto con categoría marcada próximamente. `/store/jovy/products` sí lo excluye. No se declara privacidad ni checkout seguros.

**Incremento local experimental, aún no aprobado:** middleware sobre `GET /store/products` y `GET /store/products/:id` obtiene los productos de categorías restringidas y aplica exclusión a los filtros de Medusa antes de paginación. En PostgreSQL efímero `691c856e-2362-44a8-8f47-0b271053334c` se comprobó handle, detalle 404, selección por ID mixto con límite y conteo, categoría secundaria activa, reactivación y los controles de carrito; suite HTTP 7/7. El clúster se eliminó.

**Límites importantes:** el middleware se aplica a todas las claves Store, no solo al canal Jovy; falta acordar y probar el alcance por canal. No cubre `/store/search` ni otras relaciones y endpoints; falta comprobar filtros, paginación extensa, caché y fallos. La enumeración paginada no prueba consistencia frente a cambios concurrentes, ni escalabilidad con muchos productos. No desplegar ni declarar cerrada la privacidad comercial con este experimento.

La regla actual considera restringida cualquier categoría editorial inactiva o próximamente vinculada por `medusa_category_id`. En productos multicategoría prevalece la restricción. Un vínculo ausente no identifica productos y no puede hacerse cumplir; tampoco se debe inferir por nombre.

### Alternativas investigadas

1. **Canales de venta:** Medusa filtra productos publicados por canales asociados a la publishable key. Requiere sincronizar con las decisiones editoriales, preservar asociaciones de otros canales y resolver cambios simultáneos, fallos y recuperación. Un cambio masivo en DEV no está autorizado.
2. **Filtro Store:** middleware/extensión compatible requiere demostrar cobertura de listado, detalle, búsqueda, relaciones, paginación y todas las formas de consulta, con política de fallo cerrado. Filtrar después de paginar podría filtrar incorrectamente el total o exponer datos en otras rutas.

Documentación Medusa 2.22.3 consultada: el índice de búsqueda Store filtra por estado publicado y canales; esto por sí solo no implementa la restricción editorial. No se selecciona ni declara segura una alternativa sin pruebas en base efímera.

### Cambio acotado

La resolución servidor de variantes ahora rechaza un conjunto parcialmente resuelto cuando alguna variante carece de `product_id`, incluso si otras sí resuelven. Prueba de regresión reprodujo fallo antes de corregirlo; unitarias focalizadas 27/27 y typecheck backend correctos. No resuelve las brechas anteriores.

### Preparación de pago: validación parcial

Middleware Store consulta el carrito persistido y reutiliza `assertVariantsSellable` antes de crear una colección, crear una sesión o actualizar una sesión. Para sesiones resuelve la relación `cart_payment_collection`; si no puede identificar exactamente un carrito, rechaza. No cancela ni altera autorizaciones existentes. Esto cambia la respuesta de operaciones que antes aceptaban una colección sin carrito vinculado; su compatibilidad con otros flujos Store debe evaluarse.

Pruebas HTTP focalizadas 7/7 en PostgreSQL efímero `cd97d811-58f5-47da-b9d2-48e33810adbc`, con limpieza verificada: categoría próxima y `CATALOG_ONLY` rechazan nueva colección y sesión; se comprobó rechazo de ruta de actualización, alta, cantidad y finalización, y recuperación tras reactivar. La sesión anterior se creó con el proveedor manual de prueba; no se autorizó pago Stripe. No se demuestra atomicidad ante cambio concurrente entre validación y creación ni cobertura de invocaciones de workflow fuera de las rutas Store.

## Dependencias y CI

Auditoría local `pnpm audit --audit-level high --json`:

| Paquete | Instalado | Avisos | Versión corregida reportada |
| --- | --- | --- | --- |
| `cross-spawn` | 7.0.6 | GHSA-ghv9-86vm-4v8m, crítica, dependencias de desarrollo | >=7.1.0 |
| `react-router` | 7.18.2 | GHSA-2rq8-3rm6-2w8f, GHSA-qhgm-jj2j-75wj, GHSA-x8j4-g9rr-8j87, altas | >=7.18.5 cubre las tres |
| `minimatch` | 11.0.5 | GHSA-cf2h-pxjq-68xw, alta | >=11.0.7 |
| `zod` | 4.2.0 | GHSA-mrhx-c7xc-m3w5, alta, dependencias de desarrollo | >=4.6.6 |

Resultado: una crítica, cinco altas, once moderadas. `@medusajs/dashboard@2.22.6` fija `react-router-dom@7.18.2`; una actualización normal filtrada de la dependencia directa no cambió ni el lockfile ni el árbol. La política del proyecto prohíbe modificar `pnpm-workspace.yaml`; no se aplicó override ni se ocultó la auditoría. Remediación compatible y validación Admin pendientes. CI remoto sigue fallido.

La ejecución `46884840085` sobre `189eb8b` terminó fallida en «Secretos y dependencias»; integración de módulos, integración HTTP, tipos y build Medusa, y tipos/lint/unitarias terminaron correctamente. No equivale a CI verde.

Nueva comprobación con `pnpm audit --audit-level high`: 1 crítica, 5 altas y 11 moderadas. Con `pnpm audit --prod --audit-level high`: 4 altas y 9 moderadas; este resultado no descarta riesgos de dependencias de desarrollo. Las versiones corregidas indicadas actualmente son `cross-spawn >=7.1.0`, `react-router >=7.18.5`, `minimatch >=11.0.7` y `zod >=4.6.6`. No se ha verificado compatibilidad ni aplicado una actualización.

## Stripe, CMS y regresión

- Stripe: evidencia previa de creación de sesión y firma local no equivale a pago conectado ni entrega real; 3DS, rechazo, reconciliación y pedido único pendientes. Sin cambios en `capture: false` ni compras de prueba en DEV.
- CMS: revalidación HMAC, logos de familia, Admin UI y accesibilidad multimedia pendientes de pruebas completas.
- Campaña comercial anterior: 6 aprobadas, una fallida y siete no ejecutadas; causa no confirmada. No se repitió en este incremento.
- Build storefront en CI pasó en Linux sobre el commit inicial; un `EPERM` local anterior no demuestra fallo en Linux. Sin build final para este incremento.

## Próximos pasos

1. Demostrar estrategia de exposición y control de pagos en PostgreSQL efímero, incluidas rutas nativas y carritos anteriores.
2. Resolver dependencias con actualizaciones compatibles sin modificar la política de scripts; si un override en `pnpm-workspace.yaml` es imprescindible, solicitar cambio de esa restricción.
3. Preparar sandbox aislado y demostrar pago, webhook genuino y reconciliación sin capturas automáticas.
4. Completar CMS, campañas y validaciones; mantener cada fase abierta hasta contar con evidencia.
