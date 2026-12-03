# Seguridad comercial, CI y Stripe DEV

**Estado: EN IMPLEMENTACIÓN. No es un cierre ni una autorización de despliegue.**

## Reconciliación del 2026-12-02

En `1190f5ed0db3376da52fb78bfce1ef9774ea29a1`, el job HTTP de
[CI 46901474725](https://github.com/opdatos-del/jovycandy-store/actions/runs/46901474725)
registró 115 pruebas aprobadas, 3 omitidas y 1 fallida: el detalle desde el
canal independiente devolvió 404 en lugar de 200. Los otros cuatro jobs pasaron.
Esta consulta no constituye una nueva ejecución local.

El filtro nativo y `assertVariantsSellable` aplican restricciones editoriales
sin resolver el canal; `validateCartPayment` consulta variantes del carrito
persistido, pero no su canal. El índice de búsqueda contiene canales y estado,
no la restricción editorial, y el middleware del filtro solo cubre listado y
detalle nativos. `seed-commerce-lab` puede seleccionar el canal por variable,
canal predeterminado o primer canal; ninguna de esas alternativas demuestra por
sí misma la identidad autoritativa de Jovy.

La documentación de Medusa 2.22.3 indica que una publishable key puede abarcar
varios canales y advierte que añadir una variante al carrito no verifica por sí
solo su disponibilidad en el canal. Esto requiere verificación específica en
la versión instalada 2.22.6 y pruebas con canal y vínculos persistidos. Una key
es pública y no garantiza confidencialidad global de productos publicados en
otros canales.

La asociación autoritativa, la semántica de claves multicanal y la transición
de carritos existentes siguen sin decidir ni probar en laboratorio. No se ha
aplicado una relajación del filtro ni cambiado datos persistentes. Entrega A
permanece bloqueada; no hay mediciones comparativas nuevas ni validación
interactiva del Admin.

Validación adicional del 2026-12-02 sobre `1190f5e` más cambios locales de
prueba y documentación: la prueba unitaria de fallo al consultar categorías
aprobó dentro de su suite (28/28). La suite HTTP comercial volvió a fallar
7/8 por el canal independiente (200 esperado, 404 recibido). El launcher informó
en su evidencia que detuvo PostgreSQL y retuvo el directorio efímero por el
fallo (`a123625e-e1b6-4ef8-9123-03700670bd21`); no se eliminó ese diagnóstico.
El resultado no demuestra una solución multicanal.

Incremento local posterior, 2026-12-02, base `1190f5e`: el filtro limita la
consulta de productos restringidos cuando `filterableFields.id` contiene IDs
explícitos; sin filtro por ID conserva la enumeración anterior. Unitarias del
middleware 4/4 y typecheck backend pasaron. La suite HTTP comercial volvió a
terminar 7/8 por el mismo fallo de canal independiente. No se midió el ahorro
ni se verificó que todas las rutas de detalle proporcionen ese filtro; esto no
resuelve el costo de listados generales ni la política multicanal.

**Cambio de canal, incremento local del 2026-12-02:** sobre `1190f5e` más
cambios locales, `updateCartWorkflow.hooks.validate` rechaza todo cambio
efectivo del canal de un carrito existente. Es una limitación conservadora:
no cancela pagos, no elimina artículos y exige otro carrito para cambiar de
canal; aún no existe flujo de conciliación. Tres unitarias pasaron. Una prueba
HTTP focalizada obtuvo 400 con el mensaje del hook y confirmó por Query Graph
que el canal persistido no cambió; PostgreSQL efímero se detuvo y eliminó.
La suite HTTP completa de ese archivo terminó 8/9: el canal independiente
sigue fallando. Las conexiones terminaron con avisos y Jest usó `--forceExit`;
esto no demuestra limpieza de conexiones ni cobertura de invocación directa
del workflow, carritos con pago o flujos normales completos del storefront.
Build backend/Admin pasó con 45 advertencias; typecheck backend pasó.
La identidad Jovy y la política compartida siguen pendientes.

**Prototipo local de identidad, 2026-12-02, base `c32f9d8`:**
`commercial-channel.ts` ensaya leer `jovy_sales_channel_id` de metadata de
Store, exigir una tienda y verificar que el canal exista y no esté deshabilitado.
Rechaza contextos vacíos y trata claves multicanal que incluyen Jovy como
restringidas. Sus unitarias pasaron 8/8, typecheck y build backend pasaron
(45 advertencias). Es código experimental **sin conectar** a Store, carrito,
pagos ni bootstrap; no se ha verificado su asociación en PostgreSQL, control
de escritura administrativa o idempotencia. No acredita identidad autoritativa
ni corrige el aislamiento HTTP.

**Prueba de persistencia posterior, 2026-12-02:** en PostgreSQL efímero
`38840529-3f68-4bed-ba58-6faf24e8d2d9`, la prueba focalizada actualizó
temporalmente metadata de Store mediante el módulo nativo, resolvió el canal
existente con Query Graph y rechazó un canal inexistente. El launcher informó
PostgreSQL detenido y directorio eliminado. Jest utilizó `--forceExit` y hubo
avisos de conexión cerrada: la prueba no acredita cierre limpio de conexiones.
Faltan control de escritura de metadata, bootstrap idempotente e integración
de la política; el resolver sigue sin conectar y no resuelve el fallo 8/9.

**Control parcial de pagos, 2026-12-02, base `c32f9d8` con cambios locales:**
el middleware recupera `sales_channel_id` persistido del carrito y exige que
pertenezca al contexto validado de la publishable key antes de preparar pagos.
Una prueba HTTP con key de otro canal fue rechazada; otra permitió crear una
colección y sesión manual para un carrito elegible y comprobó el rechazo tras
restringir su categoría. Ambas pasaron en clusters efímeros detenidos y
eliminados. La key es pública: esta comprobación de alcance no autentica al
comprador ni demuestra propiedad del carrito. Quedan pendientes las pruebas
de concurrencia, rutas alternativas e integración de identidad multicanal;
Jest usó `--forceExit` y hubo avisos de conexiones cerradas.

**Protección administrativa local, 2026-12-02, base `c32f9d8`:** el middleware
de autorización reserva a administradores globales las escrituras HTTP de
metadata de Store, incluida su sustitución o eliminación; usuarios con
`medusa_settings:manage_settings` conservan actualizaciones sin metadata.
Una prueba HTTP focalizada en PostgreSQL efímero comprobó cambio ordinario
permitido, metadata denegada al usuario restringido y permitida al global.
El launcher informó clúster detenido y directorio eliminado; Jest empleó
`--forceExit` y hubo avisos de conexiones cerradas. La comprobación cubre la
ruta HTTP probada, no invocaciones internas de servicios ni todos los caminos
administrativos. Resolver y política multicanal siguen sin integrar.

## Estado inicial

- Rama `dev`, HEAD y referencia local `origin/dev`: `696b983580eadc13660634397af3bda3f25d2005`. Árbol limpio al inicio; no se actualizó la referencia remota con fetch.
- CI `46880252057`, sobre ese commit: falla auditoría de dependencias; integración HTTP, módulos, tipos, lint y builds aprobaron en esa ejecución.
- Puerto PostgreSQL 5432 ocupado; no se conectó ni escribió en esa instancia. `ux-lab status`: sin laboratorio registrado.

## Visibilidad comercial

**P0 abierto:** la prueba HTTP demuestra que `/store/products` expone un producto con categoría marcada próximamente. `/store/jovy/products` sí lo excluye. No se declara privacidad ni checkout seguros.

**Incremento local experimental, aún no aprobado:** middleware sobre `GET /store/products` y `GET /store/products/:id` obtiene los productos de categorías restringidas y aplica exclusión a los filtros de Medusa antes de paginación. En PostgreSQL efímero `691c856e-2362-44a8-8f47-0b271053334c` se comprobó handle, detalle 404, selección por ID mixto con límite y conteo, categoría secundaria activa, reactivación y los controles de carrito; suite HTTP 7/7. El clúster se eliminó.

**Límites importantes:** el middleware se aplica a todas las claves Store, no solo al canal Jovy; falta acordar y probar el alcance por canal. No cubre `/store/search` ni otras relaciones y endpoints; falta comprobar filtros, paginación extensa, caché y fallos. La enumeración paginada no prueba consistencia frente a cambios concurrentes, ni escalabilidad con muchos productos. No desplegar ni declarar cerrada la privacidad comercial con este experimento.

**Entrega A, reproducción de aislamiento:** en PostgreSQL efímero, una clave vinculada a un segundo canal consultó por ID un producto compartido: HTTP 200 antes de marcar la categoría vinculada como próximamente, HTTP 404 después, pese a que el segundo canal debía conservar acceso. La prueba de regresión `conserva visibilidad de producto restringido en otro canal autorizado` queda fallando deliberadamente; demuestra el defecto, no su solución. La asociación editorial por sí sola no identifica el canal al que debe aplicarse la política. No se ha elegido una arquitectura final.

**Incremento posterior:** el middleware experimental usa `JOVY_SALES_CHANNEL_ID` y el contexto de canales de la clave validado por Medusa para omitir el filtro solo cuando la clave tiene canales y ninguno coincide. Si falta la configuración o el contexto se mantiene el filtro restrictivo; una clave de varios canales que incluya Jovy queda restringida. En PostgreSQL efímero `117fccfa-7c13-4645-b9a6-413e65c24109`, la suite HTTP pasó 8/8, incluido el segundo canal y los controles previos de carrito y preparación de pago. El launcher confirmó limpieza. Esta mejora no cubre búsqueda ni relaciones y sigue enumerando productos: no constituye solución definitiva. Un ID configurado incorrectamente podría tratar una clave Jovy como otro canal; falta validación autoritativa de configuración antes de usarlo como control de seguridad.

**Comprobación adicional:** se reprodujo HTTP 200 para un producto restringido cuando el ID configurado no existía. Ahora se consulta el Sales Channel Module antes de omitir el filtro; un ID inexistente conserva el filtrado y un fallo de consulta devuelve error cerrado. La prueba focalizada pasó en el clúster efímero `d1b6640b-d8d0-4fc7-adf9-3e354b1bdeae`, con limpieza confirmada. Esto **no identifica un ID equivocado que sí exista**: el riesgo de configuración sigue abierto. La suite del módulo de catálogo pasó 6/6 en `e84dfe79-544e-456e-8f2f-422bb36761f4`, también con limpieza confirmada. Typecheck y build backend pasaron; build reportó 46 advertencias.

**Decisión posterior de seguridad:** se retiró el bypass experimental por variable de entorno: comprobar que un ID existe no demuestra que identifique el canal Jovy. El filtro vuelve a aplicarse a todas las claves Store, de modo conservador; por tanto el aislamiento por canal no está resuelto y la prueba de segundo canal vuelve a fallar. Ni el canal predeterminado ni el nombre de una clave demuestran por sí mismos pertenencia a Jovy. Hace falta una fuente autoritativa y verificable de la política por canal; no se modificaron asociaciones persistentes. Búsqueda y relaciones permanecen sin protección demostrada.

La documentación oficial Medusa 2.22.3 indica que `/store/search` restringe el índice por publicación y canales de la clave, pero no por estados editoriales Jovy. Sincronizar asociaciones nativas de canal podría evitar enumeración por GET y preservar el otro canal, pero requiere resolver actualización consistente, reactivación, fallos de sincronización, cambios de producto y retraso del índice antes de considerarla segura. El filtro actual consulta productos bloqueados y no cubre búsqueda. Ninguna alternativa está validada para relaciones, concurrencia ni carga.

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

**Actualización posterior para la release DEV:** una actualización transitiva selectiva generada por pnpm corrigió `cross-spawn`, `minimatch` y `zod` en el lockfile local. Auditoría completa: 3 altas y 10 moderadas; auditoría de producción: 3 altas y 7 moderadas. Las altas restantes corresponden a `react-router` de Dashboard. No se ha aprobado excepción ni cambiado `pnpm-workspace.yaml`. Evidencia y gates actuales en [documento 109](109-CIERRE-RELEASE-ECOMMERCE-CORE-DEV.md).

**Entrega A:** el registro indica que Dashboard 2.22.7 aún fija `react-router-dom` 7.18.2; Dashboard 2.23.0 y 2.23.1 fijan 7.18.5. Dashboard 2.23.1 también declara React 19 y paquetes Medusa 2.23.1, mientras 2.22.6 declara React 18 y `admin-shared` 2.22.6. No se ha demostrado compatibilidad de Admin ni que actualizar solo Dashboard elimine las copias transitivas; no se aplicó esa actualización. Un override en `pnpm-workspace.yaml` sigue requiriendo autorización y pruebas, y todavía no se ha demostrado indispensable frente a la actualización coordinada.

La instalación frozen local completó, pero al iniciar integración HTTP Medusa 2.22.6 no resolvió `zod` desde su validador Admin; el paquete Medusa instalado no lo declara en dependencias ni peers. Se ejecutó la prueba de aislamiento con `NODE_PATH` temporal apuntando a `apps/backend/node_modules`; esto solo permitió investigar, no corrige la instalación ni valida reproducibilidad. Investigar una solución soportada sin alterar la política protegida.

**Incremento posterior:** `zod@4.6.7` se agregó como dependencia raíz explícita, sin cambiar `pnpm-workspace.yaml`; `pnpm install --frozen-lockfile` y la suite HTTP de ocho pruebas se ejecutaron sin `NODE_PATH`. Es una solución de resolución en este monorepo, no una corrección del manifiesto publicado por Medusa. Las auditorías siguen reportando tres altas de React Router.

**Experimento de remediación de React Router:** se actualizó la dependencia directa de backend `react-router-dom` de 7.18.2 a 7.18.5. Instalación frozen, build backend y typecheck pasaron; build produjo 46 advertencias. El primer typecheck coincidió con la regeneración de tipos del build y falló por archivos temporales ausentes; al ejecutarlo después del build pasó. La auditoría real todavía reporta tres altas porque Dashboard 2.22.6 fija 7.18.2.

En una copia temporal de manifiestos y lockfile, sin datos ni secretos, se probaron overrides a 7.18.5 para la dependencia directa de backend y la dependencia de Dashboard 2.22.6. `pnpm install --frozen-lockfile` pasó en esa copia; auditoría completa: 0 críticas, 0 altas, 7 moderadas; producción: 0 críticas, 0 altas, 4 moderadas. Solo se ha validado resolución del árbol, no funcionamiento del Admin. Tras actualizar la dependencia directa real, el override restante propuesto es `@medusajs/dashboard@2.22.6>react-router-dom: 7.18.5` en `pnpm-workspace.yaml`; no se aplicó al repositorio porque la política exige autorización específica. Requiere regenerar lockfile con pnpm y probar Admin, builds e integraciones.

En esa misma copia se agregó el código backend sin archivos `.env` ni datos de
runtime: build backend y Admin pasó con 44 advertencias, y typecheck pasó. Una
compilación no valida login, navegación, formularios ni permisos del Admin.

**Override autorizado y aplicado:** se agregó exclusivamente
`@medusajs/dashboard@2.22.6>react-router-dom: 7.18.5` a `pnpm-workspace.yaml`
y pnpm regeneró el lockfile. Auditoría real: 0 críticas, 0 altas, 7 moderadas;
producción: 0 críticas, 0 altas, 4 moderadas. Instalación frozen, build backend
(46 advertencias), build storefront, ambos typechecks, 505 unitarias backend y
6 pruebas del módulo catálogo en PostgreSQL efímero pasaron. Build storefront
registró indisponibilidad de Novedades; no demuestra CMS conectado. `pnpm
peers check` falla por incompatibilidades de `@opentelemetry/api`, `picomatch`
y TypeScript de `cva`; impacto no evaluado. Falta validación funcional del Admin,
integración HTTP completa y CI remoto del commit candidato. No se declara cierre
de seguridad comercial ni de la release.

La suite HTTP comercial completa posterior al override terminó 7/8: falló la
prueba conocida de aislamiento del canal independiente (esperado 200, recibió
404). Las otras siete pasaron. Esto no constituye validación funcional del
Admin ni permite cerrar privacidad comercial.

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

## Incremento 2026-12-02 — Inicialización de identidad Jovy

**Estado: PARCIAL. Release DEV: NO-GO. Cambios locales sin commit.**

### Mecanismo

- `resolveJovyChannel` lee `Store.metadata.jovy_sales_channel_id`; exige una sola Store y un Sales Channel existente y habilitado.
- `initializeJovyCommercialIdentity` valida la identidad persistida, rechaza contradicciones y solo escribe cuando recibe `authorizeInit`.
- `seed-commerce-lab` ya no selecciona canal por default ni por primera posición. Usa identidad persistida, `JOVY_SALES_CHANNEL_ID` validado o un único canal habilitado inequívoco.
- `bootstrap:identity:check` es solo lectura. `bootstrap:identity:init` exige `JOVY_IDENTITY_INIT_AUTHORIZED=1`, entorno development, PostgreSQL loopback y base no histórica.
- La metadata existente se preserva y la clave publishable Jovy no se vincula a un segundo canal.

### Evidencia de doble bootstrap (PostgreSQL efímero)

Run `e058c109-086b-44e5-a61e-6dde963cfab0`:

- pass 1: status 0, 164916 ms; pass 2: status 0, 134315 ms.
- canal persistido: `sc_01M8VSMR705999390ZJZGEM0HA` en ambas pasadas.
- `jovy_bootstrap_probe` intacta; `stableAcrossSecondBootstrap=true`; `checkDidNotWrite=true`.
- `bootstrap:identity:check` en proceso nuevo: status 0, `validated`, mismo canal.
- Conteos: 39 productos, 81 variantes, 24 familias, 35 fichas, 81 niveles de inventario.

### Conflictos y modo lectura

- Identidad persistida más configuración distinta: aborta con conflicto; no reemplaza.
- Canal inexistente o deshabilitado: rechazo.
- Sin identidad y sin autorización: rechazo; no escribe.
- Key revocada, no pública, sin canal o con varios canales: rechazo.
- Sin configuración y varios canales habilitados: conflicto por ambigüedad.
- `JOVY_SALES_CHANNEL_ID` no sustituye la identidad persistida durante una petición.

### Gate multicanal y superficies públicas

- Detalle Jovy 404 / canal independiente 200.
- Listado Jovy excluido / independiente visible, con conteo.
- Carrito y preparación de pago: rechazo en Jovy, permiso en canal independiente.
- Cambio de canal persistido: rechazo.
- Clave compartida con Jovy: conserva la restricción.
- Reactivación editorial: el mismo producto vuelve a ser visible en Jovy.
- Relaciones cubiertas: `/store/product-tags`, `/store/product-types`, `/store/collections` y `/store/product-categories`; en Jovy no exponen el producto restringido y en el canal independiente sí.
- Variantes cubiertas: `/store/product-variants/:id` responde 404 en Jovy y 200 en el canal independiente; el listado excluye variantes de productos restringidos.
- `/store/search` aplica un filtro adicional por ID cuando la clave incluye Jovy.
- Suite HTTP comercial: 12/12. `commerce-operations`: 21/21. `authz`: 18/18. Catálogo: 6/6. Unitarias focalizadas: 68/68.
- Typecheck OK; build backend OK (0 errores, 44 advertencias); `git diff --check` OK.
- Auditoría: 7 moderadas totales, 4 de producción, 0 críticas y 0 altas.

### Limpieza de PostgreSQL

La ejecución sin `--forceExit` también registró `Connection ended unexpectedly` durante el desmontaje del harness de Medusa, aunque la suite terminó y el launcher detuvo el clúster y eliminó el directorio. No se declara cierre limpio de pools: el aviso se atribuye al teardown del test runner, no a una falla funcional observada. `--forceExit` no es evidencia de limpieza.

### Riesgos residuales

- El bootstrap completo sin `-ApplyLegacy` falla el check final por inventario, familias y editoriales ausentes; no es un fallo de identidad.
- `/store/jovy/products` conserva la restricción editorial para todas las claves (sobre-oculta en canales independientes); no se detectó fuga.
- La protección de `Store.metadata` es global y debe revisarse para no bloquear rutas internas legítimas.
- Atomicidad de pagos, Stripe Sandbox, campaña 14/14 y validación funcional del Admin siguen pendientes.
## Consolidación Entrega A — 2026-12-02 (SHA `c25b7c6`)

### CI remoto

- Run `46931851295` sobre `4e08b74`: cuatro jobs aprobados; `Integración HTTP` falló porque las suites legacy ejecutaban `seed:commerce` en base efímera sin `JOVY_IDENTITY_INIT_AUTHORIZED=1`.
- Corrección publicada en `c25b7c6`: autorización limitada a `JOVY_EPHEMERAL_POSTGRES=1` o `JOVY_CI_POSTGRES_SERVICE=1`, con restauración en `afterAll`. Resultados locales: 2/2 y 1/1.
- Run `46934235259` sobre `c25b7c6`: **cinco jobs aprobados**. HTTP 121 aprobadas, 3 omitidas, 124 totales; módulos 47/47; unitarias 546/546.

### Medusa Admin

- Playwright real sobre PostgreSQL efímero, backend en `9001` y superadministrador temporal.
- 6/6: navegación CMS, cuatro pruebas de catálogo/extensiones y smoke de producto/variantes, inventario, categorías y logout.
- Login UI vía `signIn`; roles, permisos y protección de `Store.metadata` cubiertos por HTTP `authz` 18/18.
- Sin regresión observada del override de React Router.

### Contrato de `/store/jovy/products`

- Es superficie del storefront Jovy y aplica siempre la política editorial Jovy.
- Los canales independientes deben usar las rutas nativas `/store/products`, que aplican la política por canal.
- No se cambió el comportamiento; el contrato queda documentado en este apartado. No se detectó fuga.

### Rendimiento de restricciones

PostgreSQL efímero, datos sintéticos, un producto visible y productos restringidos:

| Restringidos | Helper | Listado | Count | Detalle restringido |
|---:|---:|---:|---:|---:|
| 100 | 44 ms | 183 ms | 1 | 404 |
| 500 | 174 ms | 76 ms | 1 | 404 |
| 1.000 | 330 ms | 72 ms | 1 | 404 |

Consultas: catálogo + `ceil(N/500)` páginas de IDs + listado final. A 1.000 restringidos son unas cuatro consultas y ~400 ms en total. La baseline tiene 35 fichas; no se considera bloqueo actual. Optimización futura si el catálogo restringido crece de forma material.

### Dependencias

- Producción: 4 moderadas (`ajv` ReDoS con `$data`, `uuid` bounds check, `i18next` deepExtend, `glob` ignore braceExpandMax). 0 críticas y 0 altas.
- Peers conocidos: `@opentelemetry/api` 1.10.0 frente a `<1.10.0`; `picomatch` 4 frente a 3.x de `fdir`; `cva` solicita TypeScript `>=6` con 5.9.3 instalado. Build y typecheck pasan; riesgo evaluado como no bloqueante para DEV.
- El override autorizado de React Router 7.18.5 se conserva.

### Reproducibilidad del bootstrap

- Perfil mínimo: migraciones, `seed:commerce` e identidad comercial.
- Perfil con catálogo histórico: añade `-ApplyLegacy`.
- Perfil demo: catálogo histórico más assets visuales.
- Sin `-ApplyLegacy`, el check final falla por inventario, familias y editoriales ausentes. No es un fallo de identidad y no se insertan datos sintéticos automáticamente en instalaciones existentes. Queda como gate de reproducibilidad para Entrega C.
## Incremento Entrega B — 2026-12-02 (local, sin commit)

**Estado: PARCIAL. No es un cierre de release.**

### Integridad de finalización

- Se añadió `assertCartPaymentIntegrity` en el hook `completeCartWorkflow.hooks.validate`.
- Valida que Payment Collection y cada Payment Session conserven el total y la moneda del carrito.
- Para Stripe valida `livemode === false`, moneda y monto en unidades menores contra el total.
- Carritos de total cero siguen permitidos sin proveedor.
- Cubre invocaciones HTTP y directas del workflow de finalización.

### Pruebas de integridad

- Unitarias nuevas: 6/6.
- `commerce-operations`: 23/23.
- Casos nuevos: cambio de total después de la sesión no crea pedido; finalización repetida devuelve o conserva un solo pedido; dos finalizaciones concurrentes producen un solo vínculo `order_cart`.
- Inventario existente: 3 reservas concurrentes para 2 unidades dejan exactamente 2 reservadas; finalización descuenta y cancelación libera.
- Producto restringido después de crear la sesión sigue rechazado.
- Regresión multicanal: 12/12.

### Stripe Sandbox

- Clave test mode local validada con `GET /v1/balance`: HTTP 200, `livemode=false`.
- `capture: false` se conserva en el provider.
- No se ejecutaron cobros reales ni claves live.
- **Pendiente:** PaymentIntent conectado de un carrito real, webhook genuino firmado, 3DS, rechazo y recuperación de resultado incierto. El preflight de balance no sustituye esos gates.

### Campaña comercial

- Se integró la autorización de identidad Jovy al seed efímero de campaña.
- Resultado más reciente: **11/14 PASS, 1 FAIL, 2 no ejecutadas** por el modo serial.
- Fallo: la cuenta móvil carga, pero el resumen/notificaciones no termina.
- Causa observada: `GET /store/jovy/customer-notices` queda sin respuesta después de `order.placed`; también se observó `GET /store/orders?...&id=...` bloqueado.
- Se corrigieron dos problemas previos: `enrichCustomerLists` ya no envía `region_id` vacío (Medusa tardaba ~51 s en rechazarlo) y `GET /api/account/lists` ya no crea carritos como efecto secundario.
- El bloqueo de notificaciones persiste; no se modificaron expectativas para ocultarlo.

### Calidad

- Backend typecheck OK; build backend OK (0 errores, 44 advertencias).
- Storefront typecheck OK; build OK.
- Pruebas de scripts storefront: 16/16.
- Auditoría producción: 4 moderadas, 0 críticas, 0 altas.
- Sin commit, push ni CI remoto para estos cambios.
## Incremento B1 — notificaciones post-orden (2026-12-02, local)

**Estado: PARCIAL. Sin commit/push.**

### Causa raíz comprobada

- El subscriber `order.placed` ejecutaba `recordOrderNotice` como workflow dentro del pipeline del evento.
- La traza mostró inserción del aviso en 14–28 ms, pero las consultas posteriores de pedidos y carrito quedaban esperando ~19 s.
- El no-op del subscriber eliminó ese bloqueo; el problema estaba en el workflow/lock del aviso, no en el handler GET ni en la autenticación.
- El lock transaccional por evento era redundante: `jovy_customer_notice.event_key` ya tiene índice único.

### Corrección

- El subscriber persiste el aviso con servicios de módulo (`ORDER`, `CUSTOMER`, `JOVY_CUSTOMER_SPACE`) fuera del workflow, diferido con `setImmediate`.
- Se conserva `order.placed → order_placed`, `order.canceled → order_canceled` y la idempotencia por `event_key`.
- Un fallo del aviso ya no bloquea el checkout.
- `GET /store/jovy/customer-notices` serializa un payload plano y cierra la respuesta con longitud definida.
- El resumen de cuenta ya no dispara avisos; su página dedicada los consulta.
- Se añadieron cachés breves por token para cliente, región MXN y detalle de pedido, con invalidación en mutaciones de direcciones/perfil.
- El listado de listas ya no lee ni crea un carrito; usa la región MXN cacheada.

### Evidencia

- Subscriber: inicio, consulta de pedido, inserción y fin en 14–28 ms.
- `GET /store/jovy/customer-notices`: 200 con un aviso cuando se alcanza el handler; 13–90 ms en la traza final.
- Campaña: sigue en **11 PASS / 1 FAIL / 2 no ejecutadas**.
- Fallo restante: el reorder agota tiempo en `POST /store/carts` y en lecturas de carrito posteriores a la orden; no es el aviso.
- No se modificaron expectativas ni timeouts. No se crearon avisos simulados.

### Riesgos

- Persisten esperas post-orden en creación/lectura de carrito de Medusa en el laboratorio local.
- Las cachés de servidor son una mitigación acotada; no sustituyen una corrección del motor de workflows/caché.
- No se alcanzaron las dos campañas 14/14.
## Incremento B1.1 — bloqueo post-orden en carrito (2026-12-03, local)

**Estado: PARCIAL. Sin commit/push.**

### Causa aislada

- El aviso `order.placed` ya se persiste fuera del workflow y el GET responde; no es la causa del fallo restante.
- Tras completar un pedido, `POST /store/carts` no completa en Medusa: el log HTTP queda en `- (-) - - ms` y el storefront recibe 504.
- También se observaron esperas en `GET /store/carts/:id` y, en intentos previos, `GET /store/regions`.
- El bloqueo afecta operaciones de carrito posteriores; las lecturas de cliente y pedidos sí responden.
- No se pudo inspeccionar `pg_stat_activity`/`pg_locks` con evidencia concluyente porque las credenciales del PostgreSQL efímero no se conservan tras el runner.
- No se declara deadlock SQL: la evidencia demuestra una petición que no completa, no el mecanismo interno.

### Intentos acotados

- Reorder con detalle nativo `/store/orders/:id` y caché breve por token+pedido.
- Caché de región MXN y de cliente autenticado con invalidación.
- Listas sin lectura ni creación de carrito.
- Subscriber de avisos con servicios de módulo y `event_key` único.
- Todos los typechecks pasan; el bloqueo de `POST /store/carts` persiste.

### Campaña

- Última ejecución: **11 PASS / 1 FAIL / 2 no ejecutadas**.
- Fallo: reorder 504 al crear/leer el carrito posterior al pedido.
- No se alcanzaron dos ejecuciones 14/14.
- No se aumentaron timeouts ni se modificaron expectativas.

### Riesgos

- Persiste una limitación de Medusa/laboratorio que impide demostrar recompra y 14/14.
- Las cachés no sustituyen la corrección del workflow/caché/pool subyacente.
### Actualización B1.1 — prueba mínima

- Prueba HTTP backend en PostgreSQL efímero: pedido A completado y carrito B creado en **126 ms**, GET y línea correctos; carrito anónimo también válido.
- Esto demuestra que Medusa/Cart Module funciona en un proceso limpio.
- La campaña, que usa un backend de larga duración, sigue fallando después del pedido en endpoints variables (`orders`, `carts`, `addresses`, `regions`).
- La causa queda acotada al estado del proceso de Medusa tras múltiples operaciones, no al aviso ni al cliente HTTP de Next.