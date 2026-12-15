# Comparativa antes/después · V3.1

**Fecha:** 4 de diciembre de 2026
**Base de comparación:** publicación `e9573e5` y recursos V3.0 auditados.
**Alcance:** 28 diagramas, 14 láminas UX y verificador.
**Limitaciones:** la comparación es documental; no se ejecutaron campañas funcionales nuevas.

## Diagramas

| Recurso | Antes (V3.0) | Después (V3.1) |
|---|---|---|
| D02 | Admin y nota superpuestos; File API sin destino; SQL y almacenamiento compartían ruta | Fronteras Next/Medusa separadas; Store/Admin API a workflows; File API anclada; SQL y bytes distintos |
| D03 | Avisos de cliente y revalidación en una cadena | Eventos, avisos, revalidación y jobs como ramas independientes |
| D05 | RSC y BFF mezclados; cookies fuera de la frontera | RSC, BFF, adaptadores y cookies separados |
| D07 | Entidades sin distinguir FK, Module Link e ID | ER con PK/UK/FK, links y referencia a IDs nativos |
| D09 | Decisión de autorización parcial | `authenticate`, ruta ambigua, shell, actor, snapshot, permiso, denegación y contactos |
| D10 | Matriz sin Docker local | Seis ambientes con nivel de evidencia |
| D11 | Jobs y gates mezclados con el despliegue | Cinco jobs, convergencia y gates de despliegue/smoke/rollback/liberación separados |
| D12 | Operador conectado al BFF; política ambigua | Operador a Admin API; política sólo desde Admin; File Module sin navegador |
| D14 | Rechazo dentro de la rama autorizada | Bloques `alt` y `else` separados |
| D16 | Cruces y fallbacks incompletos | Arquitectura de medios y render sin cruces |
| D16A | Precedencia parcial | Override > producto > familia > global > zoom; recursos y dos fallbacks |
| D17 | Faltaban pago inválido y obsoleto | Cinco caminos completos: no vendible, inválido, obsoleto, creado e incierto |
| D19 | Periodo sin respuesta como mensaje interno | Zona no instrumentada y banda “sin respuesta observada” |
| D22 | Transiciones incompletas | Autorización, 3DS, captura, rechazo, expiración, incierto, conciliación, duplicado y reembolso |
| D25 | Gantt V2 con coordenadas frágiles | Gantt relativo sin fechas ni capacidad |
| D26 | Dependencias diagonales | Grafo ortogonal de fases y gates |
| D27 | Histórico V2 enlazado | Reconstruido con tres columnas y sin dependencia de runtime |
| D28 | Matriz V2 sin anclaje verificable | Matriz V3 de autoridad, sin flujo inventado |
| D29 | Autoridad editorial parcial | Familia, producto, ficha, medios y Store API separados |
| D32 | One-shot flotantes; superadmin en la cadena | Flechas ancladas; superadmin opcional; volúmenes y consumidores |
| D33 | Server/worker fuera del límite; storefront a medios | Server/worker/PostgreSQL/Redis dentro del host; sin acceso directo del storefront |

## Láminas UX

| Antes | Después |
|---|---|
| UX03 mezclaba carrito lleno, lateral y vacío | Tres pantallas independientes |
| UX10 mezclaba acceso y registro | Dos pantallas independientes |
| Encabezados “V2 / mockup” | Encabezados “Wireflow AS-IS”, “Wireflow TO-BE” o “Captura real” |
| Sin navegación explícita | Pasos numerados y anotaciones bajo cada pantalla |
| Capturas reales dispersas | UX04, UX07 y UX09 usan capturas reales en pantallas separadas |

## Verificador

| Antes | Después |
|---|---|
| Registraba cruces pero no fallaba | Cualquier cruce, solapamiento, anclaje inválido o hash incorrecto detiene el proceso |
| `getBBox()` sin transformar | `getBBox()` + `getScreenCTM()` inverso |
| No comprobaba anclaje | `data-from`/`data-to` y borde de nodo/grupo |
| No comprobaba pertenencia | Nodos dentro de grupos, grupos anidados y notas |
| No comprobaba IDs HTML | IDs únicos en la galería |
| No comprobaba fuente/exportación | SVG comparado con `modelos.cjs` |
| No comprobaba hashes | Manifest contrastado con SHA-256 |

## Evidencia

Las capturas EV-014 a EV-017 no se recrearon. Los bloqueos funcionales y comerciales no cambiaron: 504 del runner local cerrado, campaña histórica 11/14, staging no desplegado, Stripe actual no revalidado, Gitleaks y visibilidad pública abiertos.
