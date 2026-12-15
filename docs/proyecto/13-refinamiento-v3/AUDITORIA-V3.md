# Auditoría V3 y registro de correcciones

**Versión 3.1.1 · 12 de diciembre de 2026 · Estado:** auditoría ejecutada; release NO-GO
**Base funcional:** `cf44962b84034e2af37fe9022e683d339c688d39` · **Incremento:** 2026-12-12
**Alcance:** 28 diagramas V3.1, 14 wireflows UX y 11 capturas reales.
**Referencias:** [revisión semántica](REVISION-SEMANTICA.md), [validación](RESULTADOS-VALIDACION.md), [galería](galeria.html).
**Limitaciones:** no se ejecutaron nuevas campañas funcionales ni staging.
**Historial:** v3.0 — corrección dirigida; v3.1 — revisión externa, verificador estricto y reconstrucción de D14/D25/D27/D28.

## Línea base observada

`git status` quedó limpio al inicio de la campaña; `dev`, `origin/dev` y `HEAD` coincidieron en `ede989a5ef16374c6d93173980ea8b6363e5c8fa`. La campaña no creó commits. El corte funcional de la evidencia sigue siendo `24a3565`; el commit posterior `d7d891b` incorporó Docker local y no forma parte de las capturas V2. El defecto documental indicado en `INFORME-REFINAMIENTO-V2.md` era real: **32 líneas** tenían un `+` literal de diff; se retiró el prefijo sin borrar contenido.

## Defectos y correcciones

| Recurso | Defecto comprobado | Acción V3 | Estado |
|---|---|---|---|
| D02 | Admin API sin camino explícito a PostgreSQL; UI Admin mezclada con la cadena; riesgo de leer Store/Admin como microservicios | Contenedores C4 con navegador, Next/páginas+BFF, Store API, Admin API, workflows/módulos, PostgreSQL y File Module; flechas separadas | Corregido |
| D03 | Workflows, hooks, servicios, eventos y jobs comprimidos en una cadena sin separar sincronía | Dos bandas: petición síncrona y procesamiento diferido; avisos, revalidación, jobs y límites de durabilidad | Corregido |
| D05 | La versión anterior era una cadena de tarjetas; no separaba RSC, BFF, adaptadores y cookie | Componentes de navegador, Next, Store API y datos; lectura/mutación/sesión separadas | Reconstruido |
| D07 | Entidades en cuadrícula sin distinguir FK física, Module Link e ID lógico | ER con tablas, PK/UK/FK, cardinalidades y tipos de relación | Reconstruido |
| D09 | La autorización no mostraba decisión, denegación y bandeja de contactos | Flujo de decisión con sesión, política, allow/deny, auditoría y alcance de bandeja | Reconstruido |
| D10 | No existía Docker de presentación; staging y CI se confundían | Matriz de seis ambientes y nivel de evidencia: dev, LAB, Docker, CI, staging, producción | Reconstruido |
| D11 | No representaba los cinco jobs reales, `needs: build`, gates ni SSH | DAG CI con build→static, módulos, HTTP, seguridad, resultado, aceptación, GHCR, SSH y release | Reconstruido |
| D12 | La cadena no expresaba zonas; el operador se cruzaba con el BFF | Mapa de zonas internet/BFF/Medusa/datos con controles y límites | Reconstruido |
| D16 | No explicaba metadata, resolución, medios ni los dos fallbacks | Arquitectura Admin→Medusa→Store API→resolver→componente y diagrama D16A del algoritmo | Reconstruido |
| D17 | Validaciones exitosas y fallidas se leían como una secuencia única | Flujo con decisiones, error comercial, pago obsoleto, resultado incierto y duplicados | Reconstruido |
| D19 | Podía leerse como si Medusa/PostgreSQL fueran causa del 504 | Secuencia observada con zona interna no instrumentada y panel de hechos/faltantes/cierre | Reconstruido |
| D22 | El pago no modelaba rechazo, 3DS, incertidumbre, duplicados ni conciliación | Ciclo de estados y evidencia histórica separada de la aceptación vigente | Reconstruido |
| D26 | Dependencias en tarjetas sin un mapa de gates | Grafo de fases y condiciones de salida; no inventa fechas | Reconstruido |
| D29 | No distinguía autoridad editorial y comercial | ER editorial con familia, ficha, producto, variante, hero y File Module | Reconstruido |
| D32 | No existía la topología Docker local; el compose se podía confundir con staging | Topología de puertos, red interna, volúmenes, salud y arranque one-shot | Nuevo |
| D33 | No existía la topología de staging ni el enrutado `/api/medusa/*` | Topología Caddy, TLS interno, server/worker, PostgreSQL/Redis, GHCR y bootstrap | Nuevo |
| D14, D25, D27, D28 | Secuencia CMS con rechazo mezclado, Gantt con coordenadas frágiles y matrices históricas sin anclaje verificable | Reconstruidos como SVG V3.1 con `alt/else`, Gantt relativo y matrices explícitas; los originales V2 quedan como historial | Reconstruidos |
| D30, D31 | D30 duplica el criterio de D19; D31 queda sustituido por D32/D33 | Retirados de la selección vigente; se conservan en V2 | Archivados |
| D23, D24 | Logística y fiscal dependen de proveedor y contrato no aprobados | Bloqueados; no se presentan como arquitectura ejecutada | Bloqueados |

## Evidencia y UX

- Las capturas **EV-014 a EV-017** se conservan: son la evidencia real y no se recrearon.
- Las 14 láminas V2 se revisaron. No se vuelven a presentar como “alta fidelidad”: son **wireframes/referencias estructurales**. La evidencia ejecutada prioriza capturas reales.
- Pantallas Admin sin observación actual (inventario, hero, eventos, galería, contactos, roles, pedidos) siguen bloqueadas.
- El Visual Manager pendiente de prueba completa: swap/zoom/none en storefront, herencia familiar persistida, fallback por overlay y movimiento reducido medido.
- El fallback de carga no cambia `data-visual`; sólo retira la capa fallida. El fallback de resolución sí cambia a zoom cuando falta URL obligatoria.
- No se declara validación de Stripe actual: la evidencia conectada histórica no se reejecutó sobre esta línea base.

## Defectos gráficos corregidos

Se eliminaron textos fuera del lienzo, solapamientos de título/etiqueta, conectores que atravesaban nodos y notas que se montaban sobre el pie. La verificación V3 mide `getBBox()`, rectángulos de nodo, intersecciones de texto, nodos solapados y muestras de trayectorias. Los detalles y excepciones están en [RESULTADOS-VALIDACION.md](RESULTADOS-VALIDACION.md).

## Revisi?n externa V3.1

La revisi?n externa rechaz? la aprobaci?n global anterior. Los defectos se?alados se corrigieron uno por uno y se volvieron a abrir los 28 SVG y las 10 l?minas:

- D02: superposici?n Admin/nota, File API sin destino, SQL y almacenamiento mezclados.
- D03: avisos de cliente encadenados a revalidaci?n CMS.
- D05: lecturas RSC y mutaciones BFF sin separaci?n; cookies fuera de la frontera.
- D09/D12: conexiones de autenticaci?n y pol?tica que no correspond?an al c?digo.
- D11: jobs, ?xito de despliegue, smoke fallido, rollback y liberaci?n mezclados.
- D14: rechazo dentro de la rama autorizada; se usan bloques alternativos.
- D16/D16A: cruces y precedencia/fallbacks incompletos.
- D17: faltaban pago inv?lido y pago obsoleto como caminos completos.
- D19: el periodo sin respuesta se dibujaba como mensaje interno.
- D22: cruces y transiciones del proveedor incompletas.
- D25/D26: coordenadas y dependencias enga?osas.
- D32/D33: one-shot flotantes, superadmin en la cadena obligatoria, vol?menes y l?mites de red mal conectados.
- UX01?UX10: estados mezclados y encabezados V2; se sustituyeron por wireflows con pantallas separadas.

El verificador dej? de registrar advertencias para un reporte favorable: ahora trata cruces, anclajes, solapamientos, IDs duplicados y hashes inv?lidos como fallos. El resultado vigente es **0 fallos** en 32 recursos; la evidencia y los bloqueos siguen siendo los mismos.

## Incremento 2026-12-12

Se añadieron D34 pedido invitado, D35 correo, D36 identidad, D37 permisos, D38 producto/familia, D39 demo LAN y D40 causa 504. Los siete pasaron el verificador estricto con 32 recursos y 0 fallos. La colección sigue siendo V3.1.1; no se creó una carpeta V4.
