# Informe consolidado de refinamiento V3.1

**Versión 3.1.1 · 12 de diciembre de 2026 · Estado:** expediente revisado; release **NO-GO**
**Línea base funcional:** `cf44962b84034e2af37fe9022e683d339c688d39` (capturas y campañas históricas).
**Commit documental:** `e9573e58965377ae5d262fdba3c693c245a21145`.
**Alcance:** JovyCandy 3.0 exclusivamente B2C.
**Referencias:** [entrada V3](../13-refinamiento-v3/README.md), [galería](../13-refinamiento-v3/galeria.html), [auditoría](../13-refinamiento-v3/AUDITORIA-V3.md), [revisión semántica](../13-refinamiento-v3/REVISION-SEMANTICA.md), [validación](../13-refinamiento-v3/RESULTADOS-VALIDACION.md), [comparativa](../13-refinamiento-v3/reportes/comparativa-antes-despues.md).
**Limitaciones:** sin nuevas campañas funcionales, staging ni Stripe actual.
**Historial:** v3.0 — consolidación; v3.1 — corrección de la revisión externa y verificación estricta.

## Resultado ejecutivo

La colección V3.1 conserva una sola galería vigente, pero ya no mezcla recursos V2 con V3: **28 diagramas se generan desde fuente V3**, incluidos D14, D25, D27 y D28. Las 14 láminas UX se sustituyeron por wireflows con pantallas independientes. Las capturas reales EV-014 a EV-017 se conservan sin recreaciones.

| Elemento | Resultado |
|---|---:|
| Recursos V2 auditados | 19 diagramas + 10 UX + 15 capturas/4 fichas |
| Diagramas V3 generados | 21 |
| Diagramas V2 conservados como selección | 0 |
| Diagramas V3 archivados de la selección | D30, D31 |
| Diagramas bloqueados | D23, D24 |
| Wireflows UX V3 | 10 |
| Capturas reales enlazadas | 11 |
| Fallos del verificador | 0 |
| Código funcional modificado | 0 |

## Correcciones principales

- **D02:** fronteras Next/Medusa separadas; Store y Admin API conectadas a workflows; File API anclada a File Module; SQL y bytes en rutas distintas.
- **D03:** petición síncrona separada de eventos; avisos, revalidación y jobs en ramas independientes, sin prometer entrega durable.
- **D05:** RSC, BFF, adaptadores y cookies separados; la cookie se dibuja en la frontera navegador-servidor.
- **D09/D12:** decisión de autorización y zonas de confianza contrastadas con `middlewares.ts`, `jovy-authz` y Caddy; el operador ya no se conecta al BFF.
- **D11:** cinco jobs, `needs: build` y convergencia; despliegue, smoke fallido, rollback y liberación son estados separados.
- **D14:** bloques `alt`/`else`; el rechazo no persiste ni llega al storefront.
- **D16/D16A:** precedencia explícita, recursos requeridos y dos fallbacks distintos; sin cruces.
- **D17:** caminos completos para producto no vendible, pago inválido, pago obsoleto, pedido creado y resultado incierto.
- **D19:** el periodo sin respuesta se dibuja como ausencia de información; no se declara deadlock.
- **D22:** autorización, 3DS, captura, rechazo, expiración, incertidumbre, conciliación, duplicado y reembolso.
- **D25/D26:** Gantt relativo sin fechas y grafo de fases con dependencias ortogonales.
- **D32/D33:** one-shot anclados, superadmin opcional, volúmenes y consumidores explícitos; server/worker/PostgreSQL/Redis dentro del host y sin acceso directo del storefront a medios.
- **UX01–UX10:** pantallas y estados alternativos separados; capturas reales donde existen; encabezados V3.1.

## Evidencia real

- **EV-014:** dashboard autenticado, 29 productos, 10 categorías, 0 eventos vigentes; analítica sin fuente.
- **EV-015:** configuración, carga de WebP, swap persistido; zoom/none en borrador; preview layered.
- **EV-016:** Rings en reposo/hover y móvil; capa verificada con opacidad 1.
- **EV-017:** checkout invitado, envío estándar y pedido LAB por $139.00; sin cobro ni despacho.

No se reemplazaron por recreaciones. Las pantallas Admin sin observación actual siguen bloqueadas.

## Trazabilidad de gestión

Las 19 tareas existentes se conservan; no se inventaron tareas sólo para alojar diagramas. D02/D03/D05 se asocian a F02/F05, D07/D29 a F06/F03, D09/D12 a F04, D10/D32/D33 a F10, D11 a F11, D16/D16A a F06, D17 a F07, D19 a F11 y D22 a F09. El plan exportable sigue siendo la fuente de fechas, esfuerzo y criterios; D32/D33 no amplían el alcance aprobado.

## Validación

- **28 diagramas + 14 wireflows** abiertos a tamaño completo, además de las capturas reales.
- El verificador usa `getBBox()` y `getScreenCTM()`; comprueba anclaje declarado, cruces sobre nodos/notas, texto sobre conectores, superposición de textos/nodos/notas/grupos, pertenencia, IDs HTML duplicados, enlaces, imágenes, consistencia fuente/exportación y hashes.
- **32 recursos; 0 fallos.** El proceso devuelve error ante cualquier defecto; no hay excepciones.
- Se revisaron individualmente los 28 SVG y las 14 láminas UX. No se asigna una calificación numérica.
- Las capturas reales mandan sobre los wireframes. No se usa una captura de borrador como persistencia.

## Estado y bloqueos

**NO-GO para staging desplegado y producción.** Siguen abiertos:

1. 504 post-orden: causa local cerrada; campaña histórica 11/14; regresión actual pendiente.
2. Autorización documentada de la visibilidad pública del repositorio.
3. Cierre formal del hallazgo histórico de Gitleaks.
4. Stripe B2 vigente, 3DS visual y reconciliación actual.
5. Logística y facturación.
6. Recuperación de contraseña.
7. Staging, restore/rollback y observabilidad remota.
8. Cobertura visual de Admin y estados del Visual Manager.

## Entrega

- [Galería vigente](../13-refinamiento-v3/galeria.html)
- [Manifest V3.1](../13-refinamiento-v3/manifest-v3.json)
- [Fuentes editables](../13-refinamiento-v3/fuentes/)
- [Auditoría V3.1](../13-refinamiento-v3/AUDITORIA-V3.md)
- [Sistema visual V3.1](../13-refinamiento-v3/SISTEMA-VISUAL.md)
- [Inventario vigente](../13-refinamiento-v3/INVENTARIO-VIGENTE.md)
- [Resultados](../13-refinamiento-v3/RESULTADOS-VALIDACION.md)
- [Comparativa antes/después](../13-refinamiento-v3/reportes/comparativa-antes-despues.md)

El paquete ZIP se prepara fuera de Git; su SHA-256 se reporta en la entrega. No se realizaron commits, push, merges, etiquetas ni despliegues durante esta campaña.
