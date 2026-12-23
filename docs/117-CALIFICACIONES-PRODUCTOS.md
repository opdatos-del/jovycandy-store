# Calificaciones de productos con estrellas

**Fecha de aprobación:** 2026-12-23  
**Estado del contrato:** `APROBADO`  
**Estado de implementación:** `VALIDADO` (Fases 0–7 completadas en local; despliegue pendiente de autorización)  
**Alcance:** calificaciones de productos con estrellas 1–5 en Medusa y storefront, sin comentarios.

Relación con otros documentos: `docs/16-MODELO-DATOS-CMS.md` (convenciones de módulos),
`docs/30-MODELO-COMERCIAL-Y-PERMISOS.md` y `docs/37-MATRIZ-ROLES-PERMISOS.md` (autorización
del Admin), `docs/62-DESIGN-SYSTEM-CATALOGO.md` (lenguaje visual del catálogo) y
`docs/69-CUENTAS-CLIENTE-B2C.md` (cuenta de cliente).

## 1. Decisiones aprobadas

- Escala fija de **1 a 5 estrellas enteras**. No hay comentarios, reseñas escritas, fotos ni
  respuestas.
- Cualquier cliente autenticado con cuenta puede calificar cualquier producto publicado y
  visible en el storefront. **No se exige compra previa**.
- La calificación es **por producto de Medusa** (`product_id`), no por variante/presentación.
- Existe una sola calificación activa por cliente y producto. El cliente puede **cambiarla** o
  **quitarla**.
- El administrador puede **consultar y eliminar** calificaciones (borrado lógico), pero no
  crearlas ni editarlas.
- El promedio se expone con **1 decimal** y las estrellas visuales se rellenan por mitades.
- Se muestran promedio y total en las tarjetas del catálogo (incluidos recomendados) y en el
  detalle de producto.
- Un invitado ve el promedio y un botón para iniciar sesión; tras autenticarse regresa al
  producto.
- No se muestra el promedio en el carrusel de inicio en la primera entrega.
- Los datos públicos son solo agregados (promedio, conteo y distribución); nunca exponen datos del cliente.

## 2. Modelo de datos

Nuevo módulo `jovy_product_ratings` en `apps/backend/src/modules/jovy-product-ratings/`.

### Tabla `jovy_product_rating`

| Campo | Tipo | Notas |
|---|---|---|
| `id` | `text` PK | Prefijo `jpr_` |
| `product_id` | `text` not null | ID del Product Module de Medusa; sin FK entre módulos |
| `customer_id` | `text` not null | ID del Customer de Medusa; sin FK entre módulos |
| `rating` | entero not null | `CHECK (rating BETWEEN 1 AND 5)` |
| `created_at` | `timestamptz` | Gestionado por Medusa |
| `updated_at` | `timestamptz` | Cambia al actualizar la calificación |
| `deleted_at` | `timestamptz` null | Borrado lógico; una fila borrada no cuenta ni bloquea volver a calificar |

### Índices y restricciones

- Único parcial: `(product_id, customer_id) WHERE deleted_at IS NULL`.
- Lectura por producto: `(product_id) WHERE deleted_at IS NULL`.
- Lectura por cliente: `(customer_id)`.
- La restricción de unicidad se refuerza en aplicación con un lock por
  `jovy:product-rating:${customerId}:${productId}`.

La existencia y visibilidad de producto y cliente se validan en las rutas/workflows, no con FK
cruzadas. Las calificaciones de un producto eliminado no se muestran en Store; el Admin las
muestra como producto ausente.

## 3. Reglas de negocio

1. **Mutación:** alta o cambio mediante upsert de la fila activa; `updated_at` se actualiza. El
   borrado del cliente es lógico. Si vuelve a calificar después de borrar, se crea una nueva
   fila activa (el índice parcial lo permite).
2. **Visibilidad:** solo productos publicados en el canal de la publishable key y permitidos por
   las mismas reglas del catálogo (`/store/jovy/products`). Un producto no visible responde 404
   sin revelar si existe.
3. **Resumen:** `average = AVG(rating)` y `count = COUNT(*)` sobre filas activas del producto.
   `average` se redondea a 1 decimal en la respuesta; `count` es entero. Si no hay filas activas,
   `average` es `null` y `count` es `0`.
4. **Estrellas visuales:** se rellenan por mitades a partir de `average`; siempre se acompaña del
   valor numérico y del conteo, por ejemplo `4.5 (12)`.
5. **Escritura atómica:** el upsert se ejecuta bajo lock y con validación de esquema estricta. No
   se aceptan campos extra (`comment`, `review`, texto libre, etc.).
6. **Lectura eficiente:** los resúmenes de un lote de productos se obtienen en una sola consulta
   agregada por `product_id`; nunca una consulta por tarjeta.
7. **Degradación:** si el endpoint de resúmenes falla o excede el timeout, el catálogo y el
   detalle siguen cargando sin estrellas; no se bloquea la navegación.

## 4. Contratos de API

### 4.1 Store API (Medusa)

| Método y ruta | Autenticación | Contrato |
|---|---|---|
| `GET /store/jovy/product-ratings?product_ids=prod_a,prod_b` | Publishable key | Lista de resúmenes públicos con distribución 1–5. Máximo 50 IDs por petición. |
| `GET /store/jovy/product-ratings/me?product_id=prod_a` | Customer bearer | Calificación propia del cliente. |
| `POST /store/jovy/product-ratings` | Customer bearer | Acción `rate` o `clear`; devuelve calificación propia y resumen actualizado. |

Respuestas:

```json
// GET /store/jovy/product-ratings?product_ids=prod_a,prod_b
{
  "summaries": [
    {
      "product_id": "prod_a",
      "average": 4.5,
      "count": 12,
      "distribution": { "1": 1, "2": 0, "3": 1, "4": 2, "5": 8 }
    },
    {
      "product_id": "prod_b",
      "average": null,
      "count": 0,
      "distribution": { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 }
    }
  ]
}

// GET /store/jovy/product-ratings/me?product_id=prod_a
{ "product_id": "prod_a", "rating": 5 }

// POST /store/jovy/product-ratings
// rate:  { "action": "rate",  "product_id": "prod_a", "rating": 5 }
// clear: { "action": "clear", "product_id": "prod_a" }
{
  "rating": { "product_id": "prod_a", "value": 5 },
  "summary": { "product_id": "prod_a", "average": 4.5, "count": 12 }
}
```

- `distribution` es un agregado público por estrella (1–5), sin datos del cliente, necesario
  para la distribución del detalle de producto. El resumen de `POST` conserva solo
  `product_id`, `average` y `count`.
- `rate` acepta únicamente entero `1..5`; `clear` devuelve `rating: null` y el resumen
  actualizado.
- Todos los cuerpos se validan con Zod estricto. Se rechazan campos desconocidos y valores
  fuera de rango con `400`.
- Sin sesión o con sesión inválida en `me`/`POST`: `401`.
- Producto no visible/no publicado/no perteneciente al canal: `404`.

### 4.2 BFF del storefront

| Método y ruta | Contrato |
|---|---|
| `GET /api/account/ratings?product_id=prod_a` | Proxy autenticado de la calificación propia; `401` si no hay sesión. |
| `POST /api/account/ratings` | Reenvía `rate`/`clear` al Store API usando el token de la cookie HttpOnly. |

El BFF exige mismo origen (`assertSameOrigin`), responde con `privateJson` y no cachea las
respuestas privadas.

### 4.3 Admin API (Medusa)

| Método y ruta | Permiso | Contrato |
|---|---|---|
| `GET /admin/jovy/product-ratings` | `jovy_ratings:read` | Listado paginado y resumen agregado. |
| `DELETE /admin/jovy/product-ratings/:id` | `jovy_ratings:delete` | Borrado lógico de una calificación. |

`GET` admite paginación (`limit` 10/20/50, `offset`) y filtros acotados (`product_id`, `rating`,
rango de fechas y búsqueda de producto/cliente). Respuesta:

```json
{
  "ratings": [
    {
      "id": "jpr_...",
      "product_id": "prod_a",
      "product": { "id": "prod_a", "title": "Aros Neón", "handle": "jovy-aros-neon", "thumbnail": null },
      "customer": { "id": "cus_...", "email": "cliente@ejemplo.mx", "first_name": "Ana", "last_name": "Pérez" },
      "rating": 5,
      "created_at": "2026-12-23T18:00:00.000Z",
      "updated_at": "2026-12-23T18:00:00.000Z"
    }
  ],
  "count": 1,
  "limit": 20,
  "offset": 0,
  "summary": {
    "average": 4.5,
    "count": 12,
    "distribution": { "1": 1, "2": 0, "3": 1, "4": 2, "5": 8 }
  }
}
```

`DELETE` devuelve `{ "id": "jpr_...", "deleted": true }`; si no existe o ya estaba borrado
responde `404`.

El `summary` incluye además `products_count` (productos distintos con calificaciones activas)
para el KPI de productos calificados. Cuando `GET` filtra por `product_id`, la respuesta agrega
`product_summary` con el promedio, total y distribución completa de ese producto para el widget.

## 5. Permisos y Medusa Admin

### Recurso nuevo

- **Clave:** `jovy_ratings` (grupo `commerce`).
- **Operaciones:** `read`, `delete`.
- **Asignación prevista en plantillas:**
  - `superadmin`: wildcard existente.
  - `cms_admin`: `read`, `delete`.
  - `cms_editor`, `cms_viewer`, `product_manager`, `product_viewer`: `read`.
- `ensureSystemRoles` no sobrescribe roles existentes: tras implementar, los roles ya creados
  deberán recibir el permiso desde `Settings → Accesos y permisos` o mediante una asignación
  explícita documentada.

### Inventario y navegación

- Añadir `GET /admin/jovy/product-ratings` y `DELETE /admin/jovy/product-ratings/:id` a
  `JOVY_ENDPOINT_INVENTORY` (`apps/backend/src/lib/jovy/authz/route-policy.ts`). Una ruta Admin
  no declarada se deniega por defecto.
- Añadir una entrada **Calificaciones** en `NAVIGATION_CATALOG`
  (`apps/backend/src/lib/jovy/authz/navigation.ts`) dentro de **JovyCandy CMS**, con ruta
  `/app/jovy/product-ratings` y permiso `jovy_ratings:read`.
- La página de ruta se declara con `defineRouteConfig` y `permissions: "jovy_ratings:read"`.

### Superficies del Admin

- **Página `/app/jovy/product-ratings`:** KPIs (total, promedio, productos calificados), filtros,
  tabla paginada, eliminación con confirmación y estados de carga/vacío/error.
- **Widget de producto:** zona `product.details.after`, identificador `jovy:product-ratings`;
  muestra promedio, total, distribución 1–5 y últimas calificaciones del producto, con enlace a
  la página filtrada. Solo lectura; la eliminación se hace en la página principal.

## 6. Experiencia en storefront

- **Tarjetas (`CatalogCard`, incluidos recomendados):** resumen compacto con estrellas y texto
  accesible (por ejemplo `4.5 (12)`) solo si `count > 0`. No altera la rejilla de 4 columnas ni
  el botón de carrito.
- **Detalle (`ProductDetail`):** bloque de calificación con promedio, conteo y distribución,
  ubicado debajo de la sección «En esta receta» en escritorio (bajo la galería) y después de
  la compra en móvil.
- **Cliente autenticado:** selector de 5 estrellas con radios accesibles, estado pendiente,
  confirmación y acción para quitar su calificación. Al guardar se actualiza el resumen local.
- **Invitado:** ve el promedio y el botón **Inicia sesión para calificar**, que lleva a
  `/cuenta?next=<ruta interna validada>`; después del login vuelve al producto. El retorno
  solo acepta rutas internas del locale actual, elimina `next` anidados y rechaza URLs
  externas, esquemas, barras invertidas y caracteres de control.
- **Accesibilidad:** estrellas de solo lectura con etiqueta textual equivalente; selector con
  teclado, foco visible y mensajes de estado con `aria-live`.
- **Responsive:** debe funcionar en la tarjeta de 1 columna en móvil y en el detalle en una
  columna, sin desbordes horizontales.

## 7. Seguridad, privacidad y rendimiento

- Las mutaciones obtienen `customer_id` exclusivamente de `req.auth_context.actor_id`; nunca del
  cuerpo.
- La API pública de resúmenes no devuelve IDs de clientes ni correos.
- El Admin accede a datos de cliente solo con `jovy_ratings:read`; los campos devueltos se
  limitan a los necesarios para la moderación.
- Validación de entrada estricta en todas las capas, IDs acotados, sin texto libre.
- Sin caché compartida para respuestas privadas; los resúmenes públicos pueden consultarse sin
  caché en el servidor del storefront para reflejar cambios recientes.
- Para el volumen inicial (~25 productos) no se crea tabla de agregados; si el volumen crece, se
  podrá añadir una vista/tabla de resumen manteniendo el contrato de API.

## 8. Criterios de aceptación de la implementación

- [x] Invitado ve promedio y conteo en catálogo/detalle; no puede mutar calificaciones.
- [x] Cliente autenticado puede calificar cualquier producto visible sin haber comprado, cambiar
      su calificación y quitarla.
- [x] Un cliente no puede leer ni modificar la calificación de otro; no se aceptan campos de
      comentario.
- [x] Cada producto muestra promedio con 1 decimal, conteo y relleno de estrellas por mitades.
- [x] La tarjeta y el detalle se actualizan tras calificar y al volver a cargar.
- [x] Admin lista, filtra y elimina calificaciones con `jovy_ratings:read/delete`; sin permiso
      recibe `403`.
- [x] Widget de producto muestra resumen y últimas calificaciones.
- [x] Migración aditiva aplicada y reversible; pruebas backend/storefront verdes.
- [x] Sin regresiones observadas en las validaciones ejecutadas (ver sección 11).

La evidencia de comandos, resultados y límites de la validación vive en la sección 11.

## 9. Fases de implementación

| Fase | Alcance | Estado |
|---|---|---|
| 0 | Acuerdos y contrato (este documento, referencias RBAC) | `CERRADO` |
| 1 | Módulo `jovy_product_ratings`, modelo, migración y agregados | `VALIDADO` |
| 2 | API Store, workflow de mutación y BFF `/api/account/ratings` | `VALIDADO` |
| 3 | API Admin, permisos, inventario de rutas y navegación | `VALIDADO` |
| 4 | Página Admin de calificaciones y widget de producto | `VALIDADO` |
| 5 | Storefront: lectura, `StarRating` y resúmenes en tarjetas/detalle | `VALIDADO` |
| 6 | Storefront: selector interactivo, login con retorno y estados | `VALIDADO` |
| 7 | Pruebas integrales, documentación de cierre y despliegue | `VALIDADO` |

## 10. Fuera de alcance inicial

- Comentarios, reseñas escritas, respuestas, fotos o moderación previa.
- Calificación por variante/presentación.
- Exportación CSV/XLSX de calificaciones.
- Sección “Mis calificaciones” en la cuenta del cliente.
- Promedio en el carrusel de inicio y tabla materializada de agregados.

## 11. Validación final, despliegue y operación

### 11.1 Evidencia local

| Verificación | Resultado |
|---|---|
| `pnpm --dir apps/backend typecheck` | Correcto |
| `pnpm --dir apps/backend test:unit` | 82 suites, 700 pruebas correctas |
| Integración de módulo con PostgreSQL efímero | 11 pruebas correctas |
| Integración HTTP `product-ratings.spec.ts` con PostgreSQL efímero | 8 pruebas correctas: resúmenes, aislamiento, validaciones, visibilidad, Admin, borrado y `403` sin permiso |
| Reversibilidad de migración en PostgreSQL efímero | `db:rollback --modules=jovy_product_ratings` eliminó tabla y fila de migración; `db:migrate` la recreó correctamente |
| `pnpm --dir apps/storefront typecheck` | Correcto |
| `pnpm --dir apps/storefront lint` | 0 errores; 40 advertencias preexistentes |
| `pnpm --dir apps/storefront build` | Correcto con `JOVY_NEXT_DIST_DIR` aislado |
| `pnpm --dir apps/storefront test:scripts` | 38 pruebas correctas |
| E2E `apps/storefront/e2e/ratings.spec.ts` en laboratorio efímero (390×844) | 1 prueba correcta: invitado, login con retorno, alta, cambio, recarga, tarjeta, eliminación y ausencia de desbordes horizontales |

No se ejecutaron en esta fase: suite E2E completa de catálogo/responsive, prueba de navegador del widget Admin ni auditoría de rendimiento nueva. El widget Admin y la página se validaron por typecheck/build y por el contrato de API cubierto en integración HTTP. La migración no se aplicó a `jovycandy_demo` ni a producción.

### 11.2 Runbook de despliegue

No ejecutar sobre una base compartida o productiva sin respaldo verificado y autorización explícita.

1. **Respaldo:** crear y verificar un respaldo de la base de datos antes de migrar.
2. **Migración aditiva:** ejecutar `pnpm --dir apps/backend exec medusa db:migrate`. La migración solo crea `jovy_product_rating`, sus índices y la fila en `mikro_orm_migrations`; no modifica tablas existentes.
3. **Verificación de esquema:** confirmar `to_regclass('jovy_product_rating')` y que la migración `Migration20261223120000` aparece aplicada.
4. **Despliegue:** publicar backend/Admin y storefront. El storefront degrada a mostrar el catálogo sin estrellas si la Store API de resúmenes falla o excede el timeout; no bloquea la navegación.
5. **Permisos:** `ensureSystemRoles` no sobrescribe roles existentes. Asignar `jovy_ratings:read` y `jovy_ratings:delete` a `cms_admin` y solo `jovy_ratings:read` a `cms_editor`, `cms_viewer`, `product_manager` y `product_viewer` desde `Settings → Accesos y permisos`; `superadmin` conserva el wildcard.
6. **Smoke test:** invitado consulta resúmenes y ve el botón de login; cliente califica, cambia y quita; Admin lista, filtra y elimina; la tarjeta del catálogo y el detalle muestran el promedio con 1 decimal y conteo; el widget del producto muestra el resumen.

### 11.3 Rollback y operación

- **Código:** revertir el despliegue de backend/storefront; la tabla aditiva puede permanecer sin afectar versiones anteriores.
- **Migración:** `pnpm --dir apps/backend exec medusa db:rollback --modules=jovy_product_ratings` elimina la tabla y todas sus calificaciones. Es irreversible para los datos; úsalo solo si se acepta esa pérdida. Reaplicar con `db:migrate`.
- **Operación:** el endpoint público depende de la publishable key y del canal de venta; un producto oculto no expone resúmenes ni permite mutaciones (`404`). Revisar errores del endpoint de resúmenes en logs del backend; el storefront los degrada sin bloquear.
