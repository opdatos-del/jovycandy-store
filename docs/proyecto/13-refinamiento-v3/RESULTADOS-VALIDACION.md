# Resultados de validación V3.1

**Versión 3.1 · 4 de diciembre de 2026 · Estado:** 21 diagramas y 10 láminas revisados; release **NO-GO**
**Base visual:** `24a35656478993bb759001cf196ddfa5c93f4d83` · **Commit documental:** `e9573e58965377ae5d262fdba3c693c245a21145`
**Alcance:** 21 SVG vigentes, 10 wireflows UX y 11 capturas reales.
**Referencias:** [galería](galeria.html), [manifest](manifest-v3.json), [reporte JSON](reportes/validacion.json), [comparativa](reportes/comparativa-antes-despues.md).
**Limitaciones:** no se ejecutaron nuevas campañas funcionales, staging ni Stripe actual.
**Historial:** v3.1 — verificador estricto, corrección de cruces y separación de ramas.

## Resultado ejecutado

El verificador abre cada SVG en Chromium, obtiene la geometría con `getBBox()` y `getScreenCTM()` y falla el proceso si encuentra un defecto. No hay excepciones registradas ni advertencias ignoradas.

| Comprobación | Resultado |
|---|---:|
| Diagramas vigentes | 21 |
| SVG generados desde fuente V3 | 21 |
| Wireflows UX con pantallas independientes | 10 |
| Capturas reales enlazadas | 11 |
| Comprobaciones del verificador | 25 |
| Fallos geométricos | 0 |
| Fallos de anclaje de conectores | 0 |
| Conectores atravesando nodos ajenos | 0 |
| Textos o etiquetas superpuestos | 0 |
| Textos sin margen inferior en su nodo | 0 |
| Notas, nodos o grupos superpuestos | 0 |
| Identificadores HTML duplicados | 0 |
| Enlaces locales rotos | 0 |
| Imágenes sin decodificar | 0 |
| Desbordamiento de galería a 390/768/1440/1920 | 0 |
| Fuente y exportación desincronizadas | 0 |
| Hashes de manifest inválidos | 0 |

El reporte crudo está en [`reportes/validacion.json`](reportes/validacion.json). La comprobación cubre los 21 diagramas vigentes, no sólo los 17 iniciales: D14, D25, D27 y D28 también se reconstruyeron y validaron.

## Controles aplicados

1. **Coordenadas transformadas:** cada caja de texto, nodo, grupo, nota y conector se transforma con `getScreenCTM()` inverso al espacio del `viewBox`; no se usan coordenadas locales sin transformar.
2. **Anclaje:** cada conector declara `data-from`/`data-to` y el verificador comprueba que origen y destino toquen el borde del nodo. Los conectores a un grupo sólo se aceptan en su frontera.
3. **Cruces:** ninguna trayectoria puede entrar en el interior de un nodo o nota ajena, ni pasar sobre texto que no sea su propia etiqueta.
4. **Superposición:** se comparan textos, nodos, notas, grupos, fondos de etiqueta y pertenencia de nodos a grupos; los grupos anidados deben contener completamente a sus nodos.
5. **Consistencia:** el SVG publicado se compara con la cadena generada por `fuentes/modelos.cjs`; el manifest se contrasta con el SHA-256 real de cada archivo.
6. **Galería:** se comprueban IDs HTML únicos, enlaces `file://`, imágenes decodificadas y ausencia de desbordamiento horizontal.

## Hallazgos y correcciones verificables

| Recurso | Hallazgo de la revisión externa | Corrección aplicada | Comprobación |
|---|---|---|---|
| D02 | Admin y nota superpuestos; File API terminaba en vacío; SQL y almacenamiento mezclados | Fronteras Next/Medusa separadas; Store y Admin API conectadas a workflows; File API anclada a File Module; SQL y bytes en rutas distintas | Geometría y anclaje en 0 |
| D03 | Avisos y revalidación encadenados | Eventos, avisos, revalidación y jobs en ramas independientes; sin promesa de entrega durable | Sin cruces ni nodos desconectados |
| D05 | RSC y mutaciones BFF mezclados; cookies fuera de la frontera | RSC, BFF, adaptadores y cookies separados; lectura y mutación con rutas propias | Anclajes y pertenencia correctos |
| D09 | Decisiones de autorización incompletas | `authenticate`, ruta ambigua, shell público, actor, snapshot, permiso y denegación; contactos por handler | Sin conexiones inventadas |
| D11 | Jobs y gates mezclados con el despliegue | Cinco jobs, `needs: build`, convergencia; despliegue, smoke, rollback y liberación separados | Sin cruces |
| D12 | Operador conectado al BFF; política ambigua | Operador a Admin API; BFF a Store/Admin; política sólo desde Admin; File Module sin acceso del navegador | Conexiones revisadas contra `middlewares.ts` |
| D14 | Rechazo dentro de la secuencia autorizada | Bloques `alt` y `else` separados; la rama rechazada no persiste ni llega al storefront | Sin solapamiento de ramas |
| D16/D16A | Cruces y precedencia incompleta | Precedencia explícita > producto > familia > global > zoom; recursos requeridos y dos fallbacks separados | Sin cruces; ramas completas |
| D17 | Faltaban pago inválido y pago obsoleto | Ramas explícitas para no vendible, pago inválido, pago obsoleto, pedido creado y resultado incierto | Ramas terminales separadas |
| D19 | El periodo sin respuesta se dibujaba como mensaje interno | Zona no instrumentada y banda “sin respuesta observada”; no se declara deadlock | Sin mensaje interno inventado |
| D22 | Estados y transiciones del proveedor incompletos | Autorización, 3DS, captura, rechazo, expiración, incertidumbre, conciliación, duplicado y reembolso | Sin cruces |
| D25/D26 | Coordenadas y dependencias engañosas | Gantt relativo sin fechas; grafo de fases con dependencias ortogonales y gates separados | Sin cruces; sin calendario inventado |
| D32 | Flechas one-shot flotantes; superadmin en la cadena obligatoria | Flechas ancladas a tareas; superadmin como perfil opcional; volúmenes y consumidores explícitos | Anclaje y pertenencia en 0 |
| D33 | Server/worker fuera del límite; storefront al volumen de medios | Server, worker, PostgreSQL y Redis dentro del host; medios sólo por server/worker; GHCR/SSH/bootstrap al host | Sin acceso directo del storefront |
| UX01–UX10 | Estados mezclados y encabezados V2 | Pantallas independientes, anotaciones numeradas y navegación; capturas reales donde existen; encabezados V3.1 | Revisión visual individual |

## Revisión perceptiva

Se abrió cada diagrama y cada lámina a tamaño completo, además de las capturas EV-014 a EV-017. Se comprobó que las etiquetas se leen sin ampliar, que las ramas no se confunden con pasos consecutivos y que las capturas no se presentan como pruebas de estados no reproducidos.

No se asignan calificaciones numéricas. Un recurso se considera aceptado sólo si pasa el verificador y la lectura visual; ambos criterios se registran por separado.

## Bloqueos que permanecen

| Bloqueo | Estado verificable |
|---|---|
| 504 post-orden | Abierto; dos corridas 11/14; sin pool, locks ni workflow capturados. |
| Admin inventario/hero/eventos/galería/contactos/roles/pedidos | Sin captura actual. |
| Visual Manager swap/zoom/none en tienda, herencia persistida, fallback por overlay y reduced motion medido | Pendiente. |
| Stripe B2 vigente, 3DS visual y webhook actual | Pendiente/no autorizado. |
| Staging, restore, rollback y observabilidad remota | No desplegado/validado. |
| Visibilidad pública y cierre formal de Gitleaks | Abierto. |

## Reproducción

```powershell
node docs/proyecto/13-refinamiento-v3/fuentes/renderizar.cjs
node docs/proyecto/13-refinamiento-v3/fuentes/ux.cjs
node docs/proyecto/13-refinamiento-v3/fuentes/galeria.cjs
$env:PLAYWRIGHT_BROWSER_EXECUTABLE="C:\Program Files\Google\Chrome\Application\chrome.exe"
node docs/proyecto/13-refinamiento-v3/fuentes/verificar.cjs
```

El verificador devuelve código distinto de cero ante cualquier fallo. No hay lista de excepciones.
