# UX/UI y wireflows V3

**Estado:** wireflows V3 con pantallas independientes; no son mockups de alta fidelidad ni evidencia de implementación.

## Criterio V3.1

Cada lámina separa físicamente las pantallas y los estados alternativos. No se mezclan carrito lleno, lateral y vacío en una sola interfaz; tampoco acceso y registro. La navegación se representa con pasos numerados y las anotaciones se numeran bajo las pantallas.

- **UX01–UX03, UX05, UX06, UX10:** wireflow AS-IS.
- **UX08:** wireflow TO-BE; el correo de recuperación no está implementado.
- **UX04, UX07:** capturas reales del checkout y del Visual Manager, una por pantalla.
- **UX09:** captura real de confirmación y siguiente paso documentado.

| Recurso | Uso | Límite |
|---|---|---|
| UX01 | portada y colección | no es captura de la home |
| UX02 | catálogo y ficha | producto/precio DEMO |
| UX03 | carrito: página, lateral y vacío | tres pantallas separadas |
| UX04 | checkout invitado | capturas reales; no prueba cobro |
| UX05 | cuenta y posventa | no cubre todos los caminos |
| UX06 | Admin producto/editorial | desktop; no certifica Admin móvil |
| UX07 | Visual Manager | capturas reales; zoom/none no persistidos |
| UX08 | recuperación TO-BE | propuesta; correo no implementado |
| UX09 | confirmación LAB | captura real; sin cobro ni despacho |
| UX10 | acceso y registro | pantallas separadas; no autenticación |

## Pendientes

Admin sin captura actual: inventario, hero, eventos, galería, contactos, roles y preparación de pedidos. Visual Manager pendiente: swap/zoom/none en storefront, herencia persistida, fallback por overlay y movimiento reducido medido. No se inventan pantallas para cubrir esos huecos.

Las fuentes HTML y PNG están en este directorio; `fuentes/ux.cjs` las regenera. Las capturas originales se enlazan desde `12-revision-visual/capturas/` y no se duplican.
