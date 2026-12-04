# Auditoría gráfica y registro de cambios

**Versión 2.0 · 2026-12-03 · Corte:** `dev` `24a35656478993bb759001cf196ddfa5c93f4d83`.
**Alcance:** selección visual B2C, exportaciones anteriores disponibles en disco, evidencias prioritarias de Admin y tarjeta.
**Estado:** refinamiento documental; NO-GO comercial y de despliegue sin cambios.
**Referencias:** [galería](galeria.html), [convenciones](SISTEMA-VISUAL.md), [QA](../08-pruebas-calidad/RESULTADOS.md), [auditoría técnica](../11-seguimiento/AUDITORIA.md).
**Historial:** v2 — revisión gráfica y reconstrucción selectiva; originales preservados.

## Recepción e inventario

Antes de editar se abrieron 89 archivos visuales en Chromium: 26 SVG, cuatro PNG versionados, 30 PNG de mockups, 21 PNG de capturas anteriores, siete PNG de apoyo y la galería de mockups. Se contrastaron los 26 bloques Mermaid con sus exportaciones. Las diez hojas `antes/hoja-*.png` agrupan SVG, PNG de láminas y muestras versionadas y quedan en `%TEMP%\opencode\jovy-visual-v2\`; [inventario original](inventario-original.json) identifica individualmente las 89 entradas. Las trazas comerciales anteriores no se publican ni se tratan como video gráfico. No había video de esta colección bajo `docs/proyecto/`.

**Resultado de recepción.** Los 89 recursos se abrieron, pero sólo 33 entradas V2 forman la selección aprobada: 19 diagramas, 10 láminas UX/UI y 4 fichas de evidencia. La revisión original se clasifica así:

| Familia original | Total | Decisión |
|---|---:|---|
| Diagramas Mermaid/SVG | 26 | 14 reconstruidos en V2, 9 redundantes/consolidados, 2 bloqueados (logística y fiscal), 1 conservado como referencia (Gantt). |
| Láminas de interfaz | 30 | 23 reconstruidas o consolidadas en las 10 láminas V2 (incluye Admin y captura real del dashboard); 7 bloqueadas por falta de evidencia visual actual. |
| Capturas y soportes | 32 | 4 muestras previas conservadas con límites (3 como estado y 1 como fallo de medio), 21 auxiliares redundantes o limitadas, 7 soportes de inspección no entregables. |
| Galería/Markdown | 1 | Reconstruida en galeria.html; el HTML anterior queda como archivo histórico. |

**Selección nueva:** 19 diagramas (14 reconstruidos + 5 adicionales), 10 láminas con dos representaciones, 4 fichas de evidencia con 15 PNG seleccionados y 47 comprobaciones. La colección nueva suma 19 SVG, 10 HTML de lámina, 33 tarjetas de galería, 4 fichas de evidencia y 15 capturas reales; no se cuentan como aprobadas las capturas excluidas.

## Matriz de diagramas originales

Gravedad **alta**: puede inducir una afirmación incorrecta o impedir comprensión de la figura. **Media**: falta de encuadre, contraste o contexto. Los originales quedan disponibles desde [inventario anterior](../03-arquitectura/DIAGRAMAS.md).

| ID / archivo | Tipo y propósito | Problema constatado / gravedad | Corrección y destino | Fuente / estado original |
|---|---|---|---|---|
| D01 · `-1.svg` | Contexto C4 | Tres flechas en espacio reducido, sin fronteras / media | Actores y narrativa en D02 y D27 | Arquitectura · redundante en selección |
| D02 · `-2.svg` | Contenedores | Sin puertos ni distinción BFF/Store/Admin / alta | Sustituido en galería por D02 V2 | Configuración · requiere reconstrucción |
| D03 · `-3.svg` | Componentes | Presenta el camino CMS y comercio como uno / alta | D03 V2 y D28 | API y módulos · requiere reconstrucción |
| D04 · `-4.svg` | Monorepo | No añade frontera de datos y queda en franja / media | Conservar inventario; D02/D05 muestran ejecución | Manifiestos · redundante |
| D05 · `-5.svg` | Storefront | Cadena horizontal comprime texto y control / alta | D05 V2, dos caminos | App Router · requiere reconstrucción |
| D06 · `-6.svg` | APIs | Duplica D08/D09, faltan detalles de propiedad / media | D02 y D12 V2 | Middlewares · redundante |
| D07 · `-7.svg` | ER | Entidades sin contexto de dominio y lectura de FK ambigua / alta | D07 V2 y D29 | Modelos y migración wishlist · requiere reconstrucción |
| D08 · `-8.svg` | Autenticación | Mezcla emisión de cookie y Admin sin diferenciar actor / media | D09 y D12 V2 | Auth/BFF · redundante |
| D09 · `-9.svg` | Autorización | Sin recurso/bandeja ni evidencia del lado servidor / alta | D09 V2 | Política Jovy · requiere reconstrucción |
| D10 · `-10.svg` | Infraestructura | LAB y CI sin distinguir; destino muy compacto / alta | D10 V2 | Runtime/Compose · requiere reconstrucción |
| D11 · `-11.svg` | CI/CD | CI no registra resultados ni separa gates comerciales / alta | D11 V2 | Actions · requiere reconstrucción |
| D12 · `-12.svg` | Confianza | Flujos largos y pocas responsabilidades / alta | D12 V2 | HTTP/seguridad · requiere reconstrucción |
| D13 · `-13.svg` | Consulta catálogo | Respuestas genéricas y duplicadas frente a arquitectura / media | D05 + UX02 | Store API · redundante |
| D14 · `-14.svg` | Publicación | Sin denegación ni persistencia visible / alta | D14 V2 | Workflows/subscriber · requiere reconstrucción |
| D15 · `-15.svg` | Carga | No describe estado cargado frente a guardado / alta | D16 V2 + EV-015 | Admin File · redundante en selección |
| D16 · `-16.svg` | Visuales | No diferencia validación, subida y render / alta | D16 V2 + EV-015/016 | Widget y resolver · requiere reconstrucción |
| D17 · `-17.svg` | Carrito | No muestra los guardas de venta ni de pago / alta | D17 V2 | Hooks, BFF · requiere reconstrucción |
| D18 · `-18.svg` | Sesión cliente | No representa alternativa de cuenta y el tipo de credencial se confunde con Admin / media | D12 + UX05 | Route Handler y contexto · redundante |
| D19 · `-19.svg` | Checkout | Omite la regresión 504 observada / alta | D19 V2, registro de fallo | Dos campañas LAB · requiere reconstrucción |
| D20 · `-20.svg` | Pedido | Encabezado y respuestas compactados; parte del mismo flujo | D17 + D19 V2 | Prueba HTTP y workflow · redundante |
| D21 · `-21.svg` | Permisos | Bloque alternativo diminuto al natural en la galería anterior | D09 + D12 V2 | Política y API · redundante |
| D22 · `-22.svg` | Pago objetivo | Omite duplicidad/recuperación incierta / alta | D22 V2 explícitamente futuro | Matriz B2 · requiere reconstrucción |
| D23 · `-23.svg` | Logística | No hay proveedor, contrato ni flujo real verificable | Mantener como histórico de propuesta | Decisiones de negocio · bloqueado |
| D24 · `-24.svg` | Fiscal | Depende de política y servicio sin aprobar | Mantener como histórico de propuesta | Decisiones fiscales · bloqueado |
| D25 · `-25.svg` | Gantt | Legible en export ampliado, fechas de máquina sólo ilustrativas | Conservar como referencia, complementar con D26 V2 | Cronograma · aprobado como referencia |
| D26 · `-26.svg` | Dependencias | Demasiado abstracto para asignar gates | D26 V2 con tareas y condiciones | Plan JSON · requiere reconstrucción |

Los sufijos de archivo se refieren a `03-arquitectura/svg/diagramas-renderizados-<N>.svg`. Mermaid sigue siendo fuente histórica; el conjunto V2 tiene su propia [fuente editable](diagramas.cjs). Los SVG comparten semántica por texto y color, sin exportar pantallas de presentación como único formato.

## Matriz de láminas originales

Cada ID UI corresponde al ancla de `04-diseno-ux-ui/mockups.html` y al PNG homónimo anterior. Se reducen variantes cuya única diferencia era reducir o desaturar el mismo panel.

| ID / PNG | Propósito | Defecto encontrado / gravedad | Acción, fuente y estado |
|---|---|---|---|
| home | Marca y navegación | Banner recortado y wireframe casi vacío / media | UX01 · CSS/activos · reconstrucción |
| catalogo | Catálogo | Dos productos vacíos y nombre «Selección» / alta | UX02 · catálogo real · reconstrucción |
| familias | Agrupar surtido | Repite las mismas tarjetas y no distingue colección / alta | UX02 · Store/Medusa · consolidado |
| ficha | Ficha | Sin jerarquía de precio, variante y cantidad / alta | UX02 · ficha real · reconstrucción |
| variantes | Variantes | Sin unidades ni cantidad específica / media | UX02 · ficha real · consolidado |
| drawer | Resumen lateral | Área principal vacía y sin contexto de apertura / media | UX03 · carrito · reconstrucción |
| carrito | Página | Sin línea real, cantidad editable ni subtotal coherente / alta | UX03 · carrito · reconstrucción |
| checkout | Entrega y pago | Campos convertidos en cuatro líneas vacías / alta | UX04 · checkout y validación · reconstrucción |
| confirmacion | Pedido confirmado | No identifica evidencia, importe ni devolución / alta | UX09 · interfaz observada · reconstrucción |
| login | Acceso | Sin contenido ni recorrido posterior / media | UX10 + UX05 · cuenta · consolidado |
| registro | Alta de cuenta | Duplica estructura de login / media | UX10 · cuenta · consolidado |
| cuenta | Resumen | No muestra navegación de cuenta ni fallo observado / alta | UX05 · dashboard cliente · reconstrucción |
| direcciones | Gestión | Sólo filas sin campos / media | UX05 · cuenta · consolidado |
| historial | Historial | No distingue estado, pedido y detalle / media | UX05 · cuenta · consolidado |
| recuperacion | Propuesta | Sin respuesta neutral ni dependencia externa / alta | UX08 · TO-BE · reconstrucción |
| vacio | Estado vacío | Sólo caja con fila genérica / media | UX03 · carrito · consolidado |
| error | Fallo | No indica campo, validación o cómo continuar / alta | UX04 · checkout · consolidado |
| stock | Disponibilidad | No explica variante, guardas ni alternativas / media | UX02 wireframe · consolidado |
| adm-dashboard | Administración | Panel genérico y duplicado móvil sin base / alta | EV-014 real · reconstrucción |
| adm-productos | Gestión | Sin barra ni acciones contextualizadas / alta | UX06 · widgets nativos · reconstrucción |
| adm-editorial | Editorial | No distingue borrador, publicación y comercio / alta | UX06 · ficha editorial · consolidado |
| adm-variantes | Variantes y precio | No tenía lámina propia ni estructura comercial / media | UX06 · variantes sintéticas · incorporado |
| adm-familias | Taxonomía | Filas genéricas y modelo móvil no verificado / alta | UX06 + D29 · consolidado |
| adm-inventario | Existencias | Sin estado ni registro navegable / media | Histórico; validación visual actual pendiente · bloqueado |
| adm-hero | Marketing | Placeholder de imagen y posición / alta | D14 explica publicación; captura queda pendiente |
| adm-eventos | Eventos | Plantilla de filas sin listado representativo / media | Histórico; comprobación real pendiente |
| adm-galeria | Marca | No muestra medios autorizados ni contexto / alta | Histórico; comprobación real pendiente |
| adm-contactos | Atención | Omite roles y alcance por bandeja / alta | D09 explica autorización; captura pendiente |
| adm-roles | Acceso | No muestra política o acciones por recurso / alta | D09 / D12; captura autenticada específica pendiente |
| adm-visual | Configuración | Sólo representación, con variante móvil extrapolada / alta | UX07 + EV-015/016 reales · reconstrucción |
| adm-pedidos | Operación | No muestra conciliación ni datos del pedido generado / alta | D17/D19; evidencia de operación Admin pendiente |

`adm-variantes` señala una carencia del original, no se contabiliza entre las 30 láminas existentes. Cada lámina UX V2 enlaza estado, fuente y documento; sus wireframes describen interacción por sección en vez de replicar en gris la misma pantalla.

## Capturas previas y decisión

| Serie | Observación | Estado y corrección |
|---|---|---|
| EV-010 `inicio-390.png` | Fotograma temprano de gomitas y logo; no explica secciones | Aprobada sólo como referencia de carga/intro; UX01 cubre estructura. |
| EV-011 `producto.png` | Recurso CDN bloqueado por política LAB deja imagen sin cargar | No usar como ficha normal; conservar defecto documentado. |
| EV-012 `checkout-lab.png` | Skeleton sin formulario ni pedido | Válida sólo como estado de carga; no seleccionar como éxito. |
| EV-013 `admin-acceso-1280.png` | Login con máscaras; no hay sesión ni datos | Conservada como autenticación inicial; EV-014 cubre dashboard autenticado. |
| Capturas auxiliares `capturas-png` / `capturas-png-2` | Catálogo sin CDN, estados de carga, repeticiones de viewport | Redundantes o limitadas; registradas en el inventario anterior y excluidas de selección actual. |
| PNG de soporte y mockups de V1 | Misma geometría o extractos del mismo artefacto | Redundantes como entregables finales; conservar para comparación antes/después. |

## Rúbrica y verificación

Cada criterio vale 0–10; **10** significa cumplimiento completo según su propósito, **9** significa limitación menor rotulada que no impide la lectura, **7–8** significa evidencia insuficiente para aprobar de forma plena, **4–6** exige rediseño o corrección verificable y **0–3** indica ausencia, engaño o archivo inutilizable. Se evalúan **E** exactitud, **C** claridad, **L** legibilidad, **Co** composición, **V** coherencia, **I** información, **F** fidelidad, **R** render, **T** trazabilidad y **S** sin datos sensibles. No puntuar fuera de la finalidad (un wireframe no necesita reproducir la paleta de la aplicación). Un recorte grave, dato sensible, resultado inventado o confusión de estados invalida al margen de su media.

El [registro de revisión final](REVISION-FINAL.md) separa comprobación Chromium, inspección visual y trabajo bloqueado. No se usa que una figura compile como condición suficiente de aprobación.
