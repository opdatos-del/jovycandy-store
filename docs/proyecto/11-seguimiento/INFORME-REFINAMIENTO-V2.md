# Informe de refinamiento visual V2

**Versión 2.0 · 3 de diciembre de 2026 · Estado:** expediente documental revisado; **NO-GO** comercial y de despliegue.
**Alcance:** JovyCandy 3.0 exclusivamente B2C en `dev`, `24a35656478993bb759001cf196ddfa5c93f4d83`.
**Referencias:** [galería](../12-revision-visual/galeria.html), [auditoría visual](../12-revision-visual/AUDITORIA-VISUAL.md), [revisión](../12-revision-visual/REVISION-FINAL.md), [resultados QA](../08-pruebas-calidad/RESULTADOS.md).
**Limitaciones:** los mockups AS-IS son interpretativos; sólo las fichas EV son capturas reales. Staging, producción, Stripe B2, logística y fiscal no se validaron.
**Historial:** v2 — 89 recursos originales revisados y selección gráfica reconstruida. **Formato:** prefijos de diff corregidos en V3; esta colección queda como historial.

## 1. Resultado en una página

La campaña anterior produjo archivos, pero no una lectura visual suficiente. En esta revisión se abrieron y examinaron **89 recursos**, se descartó la selección que sólo era legible en miniatura y se construyó una colección nueva de **33 entradas**: 19 diagramas SVG, 10 láminas UX/UI y 4 fichas de evidencia con 15 capturas reales. La galería se probó en Chromium a 390, 768, 1440 y 1920 px.

El hallazgo comercial del corte no cambió: **checkout responde 200 y la lectura posterior del último pedido responde 504** en dos laboratorios independientes. La nueva evidencia confirma que el checkout invitado puede completar un pedido LAB con pago manual, pero **no** demuestra que el bloqueo post-orden esté resuelto. La visibilidad pública del repositorio, el cierre histórico de Gitleaks, las integraciones externas y la infraestructura desplegada siguen abiertos.

## 2. Inventario y decisiones

| Familia | Originales | Aprobados sin cambios | Corregidos / reconstruidos | Redundantes / consolidados | Bloqueados | Resultado final |
|---|---:|---:|---:|---:|---:|---|
| Diagramas Mermaid/SVG | 26 | 1 (D25, referencia) | 14 | 9 | 2 (D23 logística, D24 fiscal) | 19 SVG: 14 sustituciones + 5 nuevos |
| Láminas de interfaz | 30 | 0 | 23, consolidados en 10 láminas | 0 | 7 Admin sin evidencia actual | 10 láminas: 9 AS-IS y 1 TO-BE |
| Capturas y soportes | 32 | 3 muestras previas con límites; D25 aparte | 15 capturas nuevas | 21 auxiliares limitadas; 7 soportes de inspección | 1 muestra no representativa (medio CDN bloqueado) | 4 fichas EV + 15 PNG |
| Galería | 1 | 0 | 1 galería navegable | 0 | 0 | `galeria.html` |

**Aprobado sin modificar:** D25 se conserva como referencia porque su Gantt es legible al ampliar, pero no es calendario comprometido. EV-010, EV-012 y EV-013 se conservan como evidencia limitada de intro, carga y acceso; no se usan como prueba de un flujo completo. Las capturas auxiliares no se presentan como selección aprobada.

**Reconstruido:** 14 diagramas con problemas de legibilidad o de relación; 10 láminas que condensan 23 representaciones originales; una galería navegable. **Bloqueado:** los dos diagramas de logística/fiscal y siete pantallas Admin sin observación actual suficiente (`adm-inventario`, `adm-hero`, `adm-eventos`, `adm-galeria`, `adm-contactos`, `adm-roles`, `adm-pedidos`). El producto con CDN bloqueado no se usa como ficha normal.

## 3. Evidencia real nueva

| Evidencia | Qué se puede afirmar | Qué no se puede afirmar |
|---|---|---|
| [EV-014](../12-revision-visual/fichas/EV-014.html) | Dashboard autenticado, 29 productos, 10 categorías, 0 eventos vigentes; navegación Jovy y analítica sin fuente. | Publicación, analítica productiva, permisos o rendimiento. |
| [EV-015](../12-revision-visual/fichas/EV-015.html) | Configuración visual, carga de WebP, swap persistido tras recarga; zoom/none vistos como borrador; preview layered. | Swap en storefront, zoom/none persistidos, herencia familiar efectiva, fallback. |
| [EV-016](../12-revision-visual/fichas/EV-016.html) | Rings en reposo/hover; capa con opacidad 1; base y overlay decodificados; tarjeta móvil 390×844. | Medición de transición, interacción táctil completa, reduced motion como efecto medido. |
| [EV-017](../12-revision-visual/fichas/EV-017.html) | Checkout invitado: formulario, envío estándar, pago manual, pedido #1 por $139.00. | Cobro, despacho, posventa o repetibilidad 14/14. |

Los clústeres utilizados fueron `54a8f0c3` (Admin y Rings) y `9ddc0047` (checkout), con limpieza verificada. `e38f0457` intentó fallback/movimiento y quedó bloqueado antes de la aserción; `cbac30f3` completó un checkout previo pero se excluyó por miniatura CDN y transiciones. No se simularon respuestas para fabricar éxito.

## 4. Antes y después

| Antes | Después | Mejora |
|---|---|---|
| [Contenedores V1](../03-arquitectura/svg/diagramas-renderizados-2.svg) | [D02 V2](../12-revision-visual/svg/D02.svg) | Separa comprador/operación, Store/Admin, PostgreSQL y File Module; rótulos de mecanismo. |
| [Checkout V1](../03-arquitectura/svg/diagramas-renderizados-19.svg) | [D19 V2](../12-revision-visual/svg/D19.svg) | Mantiene el 200 de completion y muestra el 504 observado sin inventar respuesta de Medusa. |
| [Catálogo V1](../04-diseno-ux-ui/mockups.html#catalogo) | [UX02 V2](../12-revision-visual/fichas/UX02.html) | Producto real, precio «desde», presentación, ficha y controles; no cajas «Selección». |
| [Visual Manager V1](../04-diseno-ux-ui/mockups.html#adm-visual) | [EV-015](../12-revision-visual/fichas/EV-015.html) + [EV-016](../12-revision-visual/fichas/EV-016.html) | Captura ejecutada, carga, relectura y comparación de capas; no sólo un mockup genérico. |

## 5. Verificación y calidad

El [verificador](../12-revision-visual/verificar.cjs) realizó **47 comprobaciones**: 19 SVG sin texto fuera de lienzo; 10 láminas a dos anchos; 4 fichas de evidencia; galería a cuatro anchos; hashes SHA-256, imágenes decodificadas, enlaces/anclas y desbordamiento. Resultado: **0 enlaces rotos, 0 activos de imagen fallidos, 0 recortes de texto**. La matriz individual de 33 entradas usa la rúbrica de 10 criterios y promedia **≥9,6/10**; las excepciones están explicadas y no sustituyen staging.

La galería expone fuente editable, SVG/HTML y documento asociado. Los PNG de alta resolución (43) y las hojas antes/después (18) se prepararon fuera de Git para transferencia autorizada; no se incluyeron logs, trazas ni secretos.

## 6. Estado y límites

**Aprobado para consulta documental:** la colección V2 y la evidencia de Admin, Rings y checkout LAB.
**Bloqueado:** documentación visual de siete pantallas Admin, fallback/movimiento reducido medido, herencia familiar persistida y swap/zoom/none en storefront.
**No-GO:** salida comercial, staging y producción. Motivos: bloqueo post-orden, visibilidad pública sin autorización documentada, cierre formal de Gitleaks, servicios externos, infraestructura y recuperación no validadas.

No se modificó código funcional, configuración de aplicaciones, bases productivas, proyectos históricos ni historial Git. El único contenido nuevo está en `docs/proyecto/`; no hubo commits, push, tags ni despliegues.

## 7. Selección recomendada

1. [D19 · Checkout 200 y 504](../12-revision-visual/svg/D19.svg)
2. [D02 · Contenedores y fronteras](../12-revision-visual/svg/D02.svg)
3. [D10 · Ambientes y topología](../12-revision-visual/svg/D10.svg)
4. [EV-014 · Dashboard](../12-revision-visual/fichas/EV-014.html)
5. [EV-015 · Configuración y persistencia](../12-revision-visual/fichas/EV-015.html)
6. [EV-016 · Rings reposo/hover](../12-revision-visual/fichas/EV-016.html)
7. [EV-017 · Checkout LAB](../12-revision-visual/fichas/EV-017.html)
8. [UX02 · Catálogo y ficha](../12-revision-visual/fichas/UX02.html)
