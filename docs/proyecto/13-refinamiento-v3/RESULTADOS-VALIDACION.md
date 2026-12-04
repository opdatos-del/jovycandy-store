# Resultados de validación V3

**Versión 3.0 · 4 de diciembre de 2026 · Estado:** 21 diagramas vigentes abiertos; release NO-GO  
**Base visual:** `24a3565` · **Commit documental:** `ede989a`  
**Alcance:** 17 SVG V3 + 4 conservados, 10 láminas UX y 11 miniaturas de evidencia.  
**Referencias:** [galería](galeria.html), [manifest](manifest-v3.json), [reporte JSON](reportes/validacion.json).  
**Limitaciones:** no se ejecutaron nuevas campañas funcionales, staging ni Stripe actual.  
**Historial:** v3.0 — validación geométrica y revisión visual.

## Resultado automatizado

El verificador abre cada SVG en Chromium y mide `getBBox()` real, no caracteres. Comprueba texto fuera de lienzo, texto fuera de su nodo, solapamiento entre textos, nodos solapados, trayectorias que entran en nodos ajenos (ignorando extremos), enlaces locales, imágenes decodificadas y galería a 390, 768, 1440 y 1920 px.

| Comprobación | Resultado |
|---|---|
| SVG V3 | 17 |
| Diagramas V2 conservados | 4 |
| Texto fuera de su nodo | 0 |
| Texto superpuesto | 0 |
| Nodos superpuestos | 0 |
| Enlaces/anclas locales rotos | 0 |
| Imágenes no decodificadas | 0 |
| Desbordamiento de galería | 0 |
| Errores de página | 0 |

**25 comprobaciones** en total: 21 diagramas vigentes (17 V3 + 4 conservados) y la galería a cuatro anchos. El reporte crudo está en [`reportes/validacion.json`](reportes/validacion.json). Las cifras no sustituyen la revisión perceptiva.

## Rúbrica individual

**E** exactitud, **C** claridad, **L** legibilidad, **Co** composición, **V** coherencia, **I** información, **F** fidelidad, **R** render, **T** trazabilidad, **S** seguridad de la información. La nota no compensa un defecto crítico.

| Recurso | E C L Co V I F R T S | Media | Observación |
|---|---|---:|---|
| D02 | 10 10 9 10 10 10 10 10 10 10 | 9.9 | Persistencia compartida y fronteras; Store/Admin no se dibujan como microservicios. |
| D03 | 10 9 10 10 10 9 10 10 10 10 | 9.8 | Sincronía y diferido separados; no promete entrega durable. |
| D05 | 10 10 9 9 10 9 10 10 10 10 | 9.7 | RSC/BFF/sesión claros; no enumera todos los handlers. |
| D07 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | FK física y vínculos lógicos diferenciados. |
| D09 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Decisión, denegación y bandeja; no toda lectura se audita. |
| D10 | 10 10 10 9 10 9 10 10 10 10 | 9.8 | Comparación de seis ambientes; evita presentar staging como desplegado. |
| D11 | 10 9 9 9 10 10 10 10 10 10 | 9.7 | Cinco jobs y gates; el flujo de staging está rotulado como manual/main. |
| D12 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Zonas y controles; TLS real queda por verificar. |
| D16 | 10 9 9 10 10 9 10 10 10 10 | 9.7 | Arquitectura de medios y render; faltan estados runtime no soportados. |
| D16A | 10 10 10 10 10 10 10 10 10 10 | 10.0 | Los dos fallbacks se representan sin confundirlos. |
| D17 | 10 9 9 9 10 10 10 10 10 10 | 9.7 | Flujo LAB y alternativas; no es una prueba de producción. |
| D19 | 10 10 10 10 10 10 10 10 10 10 | 10.0 | Hechos, faltantes y cierre; no declara causa. |
| D22 | 10 9 10 10 10 9 10 10 10 10 | 9.8 | Estados y recuperación; 3DS/revalidación actual pendientes. |
| D26 | 10 9 9 10 10 9 10 10 10 10 | 9.6 | Fases/gates, sin calendario inventado. |
| D29 | 10 10 10 10 10 9 10 10 10 10 | 9.9 | Autoridad comercial y editorial separadas. |
| D32 | 10 9 9 9 10 10 10 10 10 10 | 9.6 | Demo local y one-shot; no es producción. |
| D33 | 10 9 9 9 10 10 10 10 10 10 | 9.6 | Staging preparado; TLS interno/Redis no validados. |
| D14 V2 | 10 9 9 9 9 9 9 10 10 10 | 9.4 | Secuencia CMS correcta y legible. |
| D25 V2 | 9 9 8 9 9 8 9 9 9 10 | 8.9 | Gantt de referencia; fechas de máquina, no calendario. |
| D27 V2 | 9 9 9 9 9 8 9 9 9 10 | 9.0 | Evolución histórica; menor detalle. |
| D28 V2 | 9 9 9 9 9 8 9 9 9 10 | 9.0 | Matriz de propiedad, no ER. |

**Promedio de la selección:** 9.7/10. Las notas de V2 conservados reflejan su menor fidelidad gráfica, no una autorización funcional.

## Revisión perceptiva y límites

Se abrieron individualmente los 17 SVG V3 y los cuatro conservados. Se comprobó legibilidad al tamaño de presentación y a 2×; se revisaron las láminas V2 y las capturas EV. No se aprueban las pantallas Admin sin captura actual ni los estados del Visual Manager que no se reprodujeron.

| Bloqueo | Estado |
|---|---|
| 504 post-orden | Abierto; dos corridas 11/14; no hay pool/locks/workflow capturados. |
| Admin inventario/hero/eventos/galería/contactos/roles/pedidos | Sin captura actual. |
| Visual Manager swap/zoom/none en tienda, herencia persistida, fallback por overlay y reduced motion medido | Pendiente. |
| Stripe B2 vigente, 3DS visual y webhook actual | Pendiente/no autorizado. |
| Staging, restore, rollback y observabilidad remota | No desplegado/validado. |
| Visibilidad pública y cierre formal de Gitleaks | Abierto. |

## Comparación antes/después

| Antes | Después |
|---|---|
| D02 sin Admin API→PostgreSQL | D02 con capa de workflows/módulos y PG compartida |
| D03 con workflows/eventos en una sola cadena | D03 con banda síncrona y banda diferida |
| D10 sin Docker local | D10 con seis ambientes y evidencia diferenciada |
| D11 sin jobs/gates | D11 con cinco jobs, artifact, main/manual, GHCR, SSH y release |
| D16 sin resolver/fallbacks | D16 + D16A con metadata, resolución y render |
| D17 sin alternativas | D17 con decisiones, rechazo, pago obsoleto, incierto y duplicados |
| D19 con riesgo de culpar a Medusa | D19 con zona interna no instrumentada y panel de cierre |
| D22 sin rechazo/3DS/duplicados | D22 con estados y conciliación |
| Sin Docker/staging | D32 y D33 separan demo local de staging preparado |
