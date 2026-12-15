# Registro de capturas y exportaciones

**Actualización V2:** el [registro de la nueva ejecución](../12-revision-visual/REVISION-FINAL.md) y las [láminas de evidencia](../12-revision-visual/galeria.html#evidencias) sustituyen la selección gráfica. Se seleccionaron **15 capturas reales** en dos clústeres limpios (`54a8f0c3` y `9ddc0047`): dashboard autenticado, configuración/carga/swap del Visual Manager, Rings en reposo/hover/móvil y checkout invitado confirmado. Se excluyeron estados de transición, un fallback no acreditado y la primera compra con medio CDN bloqueado. No se reescriben los resultados V1 descritos abajo.

**Incremento 2026-12-12:** capturas nuevas de la demo LAN y plantillas renderizadas en [actual-2026-12-12](actual-2026-12-12/INVENTARIO.md). Incluye home, catálogo filtrado, ficha, carrito, pedido #40, recuperación, login/accesos/welcome/productos del Admin y cinco correos. No se capturaron datos personales ni tokens válidos.

**Procedencia del Admin:** login, accesos, welcome y productos se observaron en la demo LAN con el usuario demo existente (`Admin Jovy`, rol superadministrador). No se creó ni se reprodujo el flujo con un usuario restringido nuevo: esa prueba permanece bloqueada, por lo que las capturas acreditan navegación y pantallas, no denegaciones para un rol distinto.

**Versión:** 1.2 · **Fecha:** 2026-12-12 · **Estado:** evidencia local, revisar antes de difusión
**Alcance:** visualización de entorno sintético, mockups y diagramas.
**Referencias:** [sistema UX/UI](../04-diseno-ux-ui/UX-UI.md), [capturador](capturar-local.cjs), [QA](../08-pruebas-calidad/RESULTADOS.md).
**Limitaciones:** sólo se consideran publicables las tomas revisadas; fallos visuales y reportes internos se mantienen fuera de Git.
**Historial:** 1.0 — registro de auditoría.

## Exportaciones documentales

- **MOCKUP AS-IS / MOCKUP TO-BE / WIREFRAME:** `mockups.html`, 30 láminas × dos resoluciones conceptuales; cada lámina contiene representación y wireframe. Los PNG están en `%TEMP%\opencode\jovy-audit-24a3565\mockups-png`, un archivo por lámina. Recuperación de contraseña es TO-BE.
- **DIAGRAMA:** SVG en [índice de arquitectura](../03-arquitectura/DIAGRAMAS.md); las hojas PNG `diagramas-1.png`, `diagramas-10.png` y `diagramas-19.png` son soportes de inspección local. El SVG es el formato de lectura ampliable. Se dejó también `D25-gantt.png` en el directorio temporal para compartir el cronograma en alta resolución.
- **HISTÓRICO:** [activos de paridad de noviembre](../../assets/parity-2026-11-21), atribuibles a su fecha, no al SHA auditado.

Paquete local para transferencia autorizada: `%TEMP%\opencode\jovy-audit-24a3565\JovyCandy-3.0-visuales-revisados.zip`, SHA-256 `5494169423f449d90849586414a558f64da914ea7afcefc4e1be9b6cb3cbbd93`. Incluye los 30 PNG de representaciones, el Gantt y cuatro capturas reales revisadas. No incluye logs, trazas, credenciales, bases de datos ni formularios rellenados.

## Capturas reales

Destino de laboratorio: `%TEMP%\opencode\jovy-audit-24a3565\capturas-png`. El capturador trabaja sólo sobre orígenes loopback, requiere confirmación DEMO y enmascara campos de entrada. Las trazas de la campaña se mantienen privadas. Las capturas no prueban permisos, persistencia, rendimiento ni aceptación de checkout.

| Muestra revisada | Tamaño | Resultado visible |
|---|---|---|
| [Portada móvil](muestras/inicio-390.png) | 390 × 844 | Marca y controles superiores; fotograma inicial de la animación corporativa. |
| [Ficha móvil](muestras/producto.png) | 390 × 844 | Nombre y presentación LAB; imagen base ausente con la política de captura sin CDN. |
| [Carga de checkout](muestras/checkout-lab.png) | 1440 × 900 | Estado de carga tras agregar el producto sintético; no constituye evidencia de formulario final ni de pedido confirmado. |
| [Acceso a Medusa Admin](muestras/admin-acceso-1280.png) | 1280 × 720 | Formulario nativo cargado, campos enmascarados; sin autenticar en la toma. |

El catálogo LAB usa URLs de CDN desde el seed. El bloqueo de peticiones externas de esta captura explica que las imágenes del catálogo/ficha no se descarguen; no se extrapola como incidente productivo. Los rectángulos de máscara pertenecen a la captura. Portada y catálogo se capturaron a 1440, 1920, 768 y 390 px de ancho; también se obtuvieron colecciones, ficha y esqueletos de carga de carrito/cuenta.

| Serie LAB | Ruta de soporte | Resultado y límite |
|---|---|---|
| Portada | `inicio-{1440,1920,768,390}.png` | Cuatro viewports; fase inicial de animación según captura. |
| Catálogo | `catalogo-{1440,1920,768,390}.png` | Cuatro viewports; precios LAB y activos CDN bloqueados por aislamiento. |
| Colecciones y ficha | `colecciones.png`, `producto.png` | Móvil; primera captura, sin interacción adicional de variantes. |
| Cuenta y carrito | `cuenta-sin-sesion.png`, `carrito-vacio.png` | Esqueletos observados; los nombres de archivo no acreditan estado final sin sesión/vacío. |
| Checkout | `checkout-lab.png` | Estado de carga; agregar al carrito pasó en este recorrido auxiliar. |
| Admin | `capturas.json` del primer recorrido | Dashboard y widget sin captura por timeout; no equivale a un diagnóstico de Admin. |

Primera sesión visual: clúster `5b880ea3-6eed-4c7f-996b-5bff2052bc03` con limpieza confirmada, 13 PNG y 2 intentos Admin sin imagen. Para reproducir, preparar el laboratorio con la migración y seed del runner; desde `apps/storefront` de la copia, invocar el script con `PLAYWRIGHT_BASE_URL`, `E2E_BACKEND_URL`, `E2E_PRODUCT_HANDLE`, `JOVY_AUDIT_DEMO=1` y `JOVY_AUDIT_OUTPUT`. Proveer credenciales Admin de laboratorio por entorno sólo para ese tramo. En la auditoría se reutilizó el orquestador en una copia independiente, sustituyendo exclusivamente la invocación Playwright por la utilidad de capturas. Su limpieza no cuenta como campaña comercial.

Una segunda sesión visual (`8601dde6-66ae-491b-9064-d31ad6136e97`) se interrumpió tras quedar sin progreso después de ocho PNG repetidos de portada/catálogo. El orquestador verificó la limpieza; no se contabiliza como validación adicional. El formulario Admin sí se capturó mediante un sondeo separado en ese laboratorio. No se obtuvo evidencia actual de dashboard autenticado ni de Product Card Visual Manager ejecutado.

### Product Card Visual Manager

| Validación | Evidencia reconocida | Pendiente de comprobación visual integral |
|---|---|---|
| Presets y modos | Modelo, widget, mockup y pruebas de resolución | Verificar persistencia Admin, producto frente a familia y los cuatro modos en el storefront. |
| Medios | Paquete versionado de Rings; flujo Admin y captura de ficha sin acceso a CDN | Carga PNG/WebP real en aislado, URL Medusa y vista previa con activos válidos. |
| Reposo, hover y movimiento reducido | Implementación y evidencia histórica [74](../../74-PRODUCT-CARD-VISUAL-MANAGER.md) | Repetir en desktop y móvil, probar teclado y reduced motion. |
| Herencia y fallback | Código de resolución; ficha LAB muestra medio base bloqueado | Forzar capa inválida o ausente y verificar fallback del efecto; la ausencia de imagen base no prueba ese fallback. |
| Jovy Rings | Mockup con activos reales y manifest de medios | Fixture de Rings con el handle de importación, vinculado a familia; seed de campaña no acredita ese caso. |
