# Verificación de la selección V2

**Versión 2.0 · 2026-12-03 · Estado:** verificación de documentación, no de lanzamiento.
**Alcance:** [selección V2](galeria.html), originales descritos en [auditoría](AUDITORIA-VISUAL.md).
**Referencias:** [sistema visual](SISTEMA-VISUAL.md), [resultados QA](../08-pruebas-calidad/RESULTADOS.md), [manifest](../10-evidencias/manifest.json).
**Límites:** los mockups son interpretativos; sólo las capturas identificadas `EV-*` provienen de la aplicación ejecutada.
**Historial:** v2 — evidencia reciente de Admin y comparación de Rings.

## Evidencia prioritaria

El clúster `54a8f0c3-a08b-4774-b0c6-1750941782a0` se creó para la revisión con PostgreSQL 18, datos DEMO y navegador con acceso sólo a loopback. La limpieza se verificó. Se usó el producto de seed `jovy-aros-manzana-verde` con el paquete versionado de Rings, no datos de importación ni un producto productivo. El segundo clúster `e38f0457-5d1f-4669-8a0f-5ac71bb69b0c` volvió a abrir las pantallas prioritarias y quedó limpio. Los recorridos adicionales fallaron antes de acreditar fallback real o completar la ficha/carrito; sus PNG no se promovieron como evidencia.

| Registro | Aserción u observación | Límite |
|---|---|---|
| EV-014 | Dashboard autenticado; conteo de productos, categorías y eventos del seed. | La analítica avisa que no tiene fuente; no acredita negocio productivo. |
| EV-015 | Widget, familia visible, carga de WebP y swap presente tras recargar. Zoom y none seleccionados en vista previa. | Sin prueba de hover swap, persistencia de zoom/none ni precedencia familiar real. |
| EV-016 | Reposo/hover en Admin y tienda; capa visible comprobada con `opacity: 1` y medios decodificados; detalle móvil a 390×844. | Fotogramas separados, no medición de transición. La foto con preferencia reducida se excluyó: consistía visualmente en el mismo estado y no medía duración. |
| EV-017 | Checkout invitado completo con Rings: datos listos, tarifa LAB, pago manual y pedido confirmado por $139.00. | No hubo cobro ni despacho. No valida consulta post-orden ni las dos campañas integrales. |

También se excluyó el PNG del desplegable de familia tomado durante su transición: mezcla la lista con el fondo. La presencia del control de familia se documenta en EV-015; su guardado/herencia efectiva queda pendiente. La ficha con CDN bloqueado y el checkout skeleton anterior conservan sus identificadores, pero no sustituyen las pantallas listas.

El clúster `cbac30f3-4fad-472b-9d7b-e98c36be324f` sí completó un primer checkout de invitado, pero se excluyeron sus cuatro PNG: el medio de Ositos dependía de un CDN que el aislamiento bloqueó; pago/confirmación también se tomaron durante transiciones. EV-017 proviene del clúster independiente `9ddc0047-5522-4edc-bd94-0f2d701086d3`, con Rings local, miniatura decodificada y animaciones deshabilitadas durante captura. Se verificó la limpieza en ambos. El experimento de fallback se detuvo en la comprobación de fallo de overlay/base; no se convirtió en una afirmación de éxito.

### Reproducción de capturas prioritarias

1. Extraer el SHA a una copia descartable mediante `git archive`, instalar desde el lockfile y usar el [runner de campaña](../08-pruebas-calidad/QA.md) como orquestador de PostgreSQL efímero, migración y `seed-campaign-e2e.ts`. Generar credenciales del laboratorio en memoria, excluir `.env` persistentes, dejar Stripe desactivado e incluir el origen loopback del Admin en CORS sólo para ese proceso.
2. Con Medusa iniciado, ejecutar el `seed:card-hover` existente con `CARD_HOVER_HANDLE=jovy-aros-manzana-verde`, el `FILE_BACKEND_URL` del proceso efímero y `CARD_HOVER_FORCE=1` exclusivamente en esa base. El seed carga los cuatro WebP versionados y ajusta el producto DEMO; no se cambia código de ejecución.
3. En Chrome/Playwright, autenticar el usuario DEMO en `/app/login`; esperar redirección y `Dashboard` en `/app/jovy/dashboard`. Resolver el producto por Admin API, abrir `/app/products/:id` y esperar que el widget indique `data-mode=layered` y que decodifique las imágenes. Para la subida seleccionar swap, cargar la composición WebP, verificar el aviso, guardar y recargar; comprobar `data-mode=swap`. En zoom/none se captura el borrador sin atribuir persistencia. Restaurar `layered` antes de observar tienda.
4. En `/es/catalogo`, localizar la tarjeta Rings por enlace y esperar `data-visual=layered`. Decodificar la base y decoración; capturar reposo, mover el cursor y comprobar opacidad `1`, y repetir en viewport móvil sin hover. Para EV-017 en ficha, esperar la hidratación del CTA de añadir y la respuesta real del BFF, seguir el checkout manual con dirección sintética y esperar la confirmación. Enmascarar campos de contacto/domicilio; no modificar los PNG después.
5. El orquestador de captura, comandos y recibos completos están fuera del repo, en las copias temporales. Terminar ambos servicios y verificar PostgreSQL cerrado. No reejecutar sobre DEV persistente.

## Verificación de la selección final

El verificador `verificar.cjs` abrió la galería a 390, 768, 1440 y 1920 px, las 10 fichas UX a 1440/390 y las 4 fichas de evidencia. Resultado: **47 comprobaciones**, 19 SVG sin texto fuera de lienzo, 43 imágenes exportadas y 8 hojas agrupadas, sin enlaces locales ni anclas rotas. La revisión perceptiva individual se registró en la [matriz de puntuaciones](#control-visual-por-lámina); no se declara aprobada ninguna captura descartada.

## Comparación antes/después

| Antes | Después | Cambio verificable |
|---|---|---|
| [Contenedores original](../03-arquitectura/svg/diagramas-renderizados-2.svg) | [D02 V2](svg/D02.svg) | Lecturas y operación Admin en carriles; puertos, API y persistencia visibles. |
| [Checkout original](../03-arquitectura/svg/diagramas-renderizados-19.svg) | [D19 V2](svg/D19.svg) | Se separan el HTTP 200 de checkout y el 504 observado; el diagrama no inventa respuesta de Medusa. |
| [Catálogo antiguo](../04-diseno-ux-ui/mockups.html#catalogo) | [UX02 V2](fichas/UX02.html) | Una tarjeta con contenido completo y ficha con presentaciones; elimina productos ficticios sin imagen. |
| [Visual Manager anterior](../04-diseno-ux-ui/mockups.html#adm-visual) | [EV-015](fichas/EV-015.html) y [EV-016](fichas/EV-016.html) | Evidencia de aplicación ejecutada, subida, relectura y estado de tarjeta, en lugar de depender del mockup. |

## Cobertura aún abierta

- Publicación real, alta con variantes/precios y preparación de pedido desde Admin; no se capturaron como recorridos completos. La confirmación de compra invitado LAB sí se documentó en EV-017.
- Modo swap/zoom/none renderizados en Store con contraste temporal, herencia familiar efectiva, fallback y comprobación medible de movimiento reducido.
- Cobertura de galería gráfica para pantallas no seleccionadas: marketing, roles, inventario, contactos y gestión de pedidos más allá de fuentes y diagramas.
- Modelos completos de dominios nativos; la selección V2 muestra pertenencia de datos, relaciones específicas verificadas y referencias para profundizar.
- Disponibilidad comercial y staging mantienen NO-GO: bloqueo post-orden, autorización de visibilidad pública, Gitleaks histórico, B2, logística/fiscal, despliegue y calidad transversal.

## Control visual por lámina

Orden del vector: **E C L Co V I F R T S**, según la [rúbrica](AUDITORIA-VISUAL.md#rúbrica-y-verificación). La media evalúa la figura y su propósito declarado, no un nivel de madurez del producto. Las cifras menores a 10 señalan el alcance exacto que queda abreviado o depende del soporte ampliable.

| Recurso | Puntajes | Media | Observación y decisión |
|---|---|---:|---|
| D02 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Carriles separados; el pie explica la PG compartida. Seleccionado. |
| D03 | 10 9 10 10 10 9 10 10 10 10 | 9.8 | Se distinguen workflow, CMS y procesos diferidos; los jobs se agrupan. Seleccionado. |
| D05 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Lectura pública separada de mutación; no lista todos los handlers. Seleccionado. |
| D07 | 10 9 10 10 10 9 10 10 10 10 | 9.8 | FK de ítem comprobada en migración; extracto no exhaustivo. Seleccionado. |
| D09 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Permisos y alcance de bandeja; no incluye toda la matriz de roles. Seleccionado. |
| D10 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Laboratorio separado de staging; profundiza D31. Seleccionado. |
| D11 | 10 9 10 9 10 10 10 10 10 10 | 9.8 | Jobs observados y pasos futuros rotulados; tercero de seguridad aparece como verificación independiente. Seleccionado. |
| D12 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Fronteras básicas explícitas; CORS/TLS requiere comprobación de entorno. Seleccionado. |
| D14 | 10 9 10 10 10 9 10 10 10 10 | 9.8 | Denegación y revalidación condicional; endpoint editorial depende del módulo. Seleccionado. |
| D16 | 10 10 9 10 10 10 10 10 10 10 | 9.9 | Diferencia subida y guardado; el endpoint completo aprovecha el SVG a tamaño natural. Seleccionado. |
| D17 | 10 9 9 9 10 10 10 10 10 10 | 9.7 | Guardas explícitas; ruta larga de dirección/envío se lee mejor en el original ampliable. Seleccionado. |
| D19 | 10 10 10 10 10 10 10 10 10 10 | 10.0 | HTTP 200 y 504 separados con trazas; incertidumbre indicada. Seleccionado. |
| D22 | 10 9 10 10 10 9 10 10 10 10 | 9.8 | Alternativas bien rotuladas, sin endpoints inventados; contrato no aprobado. Seleccionado como TO-BE. |
| D26 | 10 9 10 9 10 9 10 10 10 10 | 9.7 | Prioridades y Go explícitos; complemento del Gantt, no camino crítico. Seleccionado. |
| D27 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Diferencia referencias de dependencias; no reconstruye el runtime histórico completo. Seleccionado. |
| D28 | 10 9 10 9 10 10 10 10 10 10 | 9.8 | Matriz de propietarios, no recorrido de ejecución; deja nodos independientes a propósito. Seleccionado. |
| D29 | 10 9 10 9 10 9 10 10 10 10 | 9.7 | Claves editoriales explícitas; módulos nativos resumidos por autoridad. Seleccionado. |
| D30 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Distingue estado comercial y lectura posterior; procedimiento de soporte resumido. Seleccionado. |
| D31 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Topología aislada y Redis/worker futuros; no muestra capacidad ni DNS real. Seleccionado como TO-BE. |
| UX01 | 9 10 10 9 10 9 9 10 10 10 | 9.6 | Preserva activo completo; agrupa secciones corporativas fuera del hero. Seleccionado. |
| UX02 | 9 10 10 10 10 9 9 10 10 10 | 9.7 | Complementa una tarjeta con la ficha; no replica toda la grilla ni toda la taxonomía. Seleccionado. |
| UX03 | 9 10 10 9 10 9 9 10 10 10 | 9.6 | Página/lateral/vacío son variantes documentales, no una superposición interactiva simulada. Seleccionado. |
| UX04 | 9 10 10 10 10 9 9 10 10 10 | 9.7 | Campos, progresión y error; confirmar el recorrido en EV-017. Seleccionado. |
| UX05 | 9 10 10 10 10 9 9 10 10 10 | 9.7 | Error marcado como variante; no ilustra todos los destinos de navegación. Seleccionado. |
| UX06 | 9 10 10 10 10 9 9 10 10 10 | 9.7 | Distingue editorial y nativo; contenido DEMO y sólo desktop documental. Seleccionado. |
| UX07 | 9 10 10 10 10 9 9 10 10 10 | 9.7 | Control familiar separado de capa y guardado; comprobación real en EV-015. Seleccionado. |
| UX08 | 10 10 10 10 10 9 9 10 10 10 | 9.8 | Propuesta rotulada; entrega y expiración siguen pendientes. Seleccionado como TO-BE. |
| UX09 | 9 10 10 10 10 9 9 10 10 10 | 9.7 | Resumen interpretativo, con referencia sintética; resultado real en EV-017. Seleccionado. |
| UX10 | 9 10 10 10 10 9 9 10 10 10 | 9.7 | Acceso y registro se muestran comparados; sólo una modalidad se activa en la aplicación. Seleccionado. |
| EV-014 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Página cargada; analítica sin fuente, no se extrapola a negocio. Seleccionado. |
| EV-015 | 10 10 10 9 10 9 10 10 10 10 | 9.8 | Detalles del widget; barra nativa aparece parcialmente en algunas tomas sin cubrir controles esenciales. Seleccionado con límites. |
| EV-016 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Cambio de capa visible y foto móvil; no mide tiempos. Seleccionado. |
| EV-017 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Imágenes decodificadas; campos sintéticos enmascarados; la captura no incluye todo el formulario bajo el fold. Seleccionado. |

Los intentos de fallback, herencia familiar persistida y movimiento reducido no reciben puntuación de aprobación. Lo mismo aplica a la toma del menú de familia durante su transición y al primer checkout con miniatura CDN bloqueada.
