# Historias, casos de uso y reglas de negocio

> **Actualización 2026-12-12:** reglas y flujos de [pedido invitado](ACCESO-PEDIDOS-INVITADOS.md), [identidad](CICLO-IDENTIDAD-CLIENTE.md), [correo](CORREOS-TRANSACCIONALES.md) y [producto/familia](MODELO-COMERCIAL-PRODUCTO.md).

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** consolidado para revisión
**Alcance:** recorrido comprador y administración B2C.
**Referencias:** [requerimientos](../02-requerimientos/REQUERIMIENTOS.md), [promociones y pedidos](../../79-PROMOCIONES-Y-OPERACION-PEDIDOS.md), [cuentas](../../69-CUENTAS-CLIENTE-B2C.md).
**Limitaciones:** pago manual, envío, catálogo e inventario sintéticos no representan operación comercial real.
**Historial:** 1.0 — historias y reglas.

| Caso / RF | Historia | Flujo normal | Alternativa o excepción |
|---|---|---|---|
| CU-01 / RF-001 | Como editor quiero publicar contenido vigente | Iniciar sesión → editar → publicar → verificar storefront | Sin permiso, rechazar en servidor; borrador queda oculto. |
| CU-02 / RF-002–004 | Como comprador quiero descubrir productos aptos y conocer sus variantes | Abrir catálogo/colección → filtrar → ficha → seleccionar presentación | Sin medio usar imagen base; ocultar producto restringido; indicar falta de stock. |
| CU-03 / RF-005–006 | Como invitado quiero comprar sin crear cuenta | Agregar variante → revisar carrito → contacto/dirección → envío → resolver pago → completar → confirmar | Rechazar cantidad no disponible, promoción inválida o pago incoherente; no confirmar por retorno solo. |
| CU-04 / RF-007 | Como cliente quiero administrar mi cuenta y volver a pedir | Registro/acceso → direcciones → historial/detalle → reordenar → listas/avisos/preferencias | Pedidos ajenos inaccesibles; reorden valida disponibilidad vigente; eliminación requiere confirmación. |
| CU-05 / RF-008 | Como operador quiero gestionar pedido e inventario | Abrir pedido → verificar pago y stock → ejecutar acción autorizada → comprobar resultado | Cancelación, reserva o variantes restringidas deben mantener consistencia. |
| CU-06 / RF-009–010 | Como operador quiero conciliar pagos, despacho y comprobante | Flujo objetivo sujeto a contrato, sandbox y autorización | Estado incierto requiere reconciliación; no duplicar cargo, envío ni emisión. |

### Reglas observadas

- RN-01: identidad comercial por canal Jovy; el cliente no puede cambiar el canal del carrito.
- RN-02: precio, elegibilidad, inventario y reserva corresponden a Medusa; la caché no otorga autorización.
- RN-03: total cero puede completar sin proveedor; pago manual queda restringido a laboratorio y la sesión de pago debe corresponder al carrito.
- RN-04: acceso a cuenta y pedidos requiere identidad/propiedad; el Admin distingue autenticación de permisos.
- RN-05: el aviso `order_placed` usa `event_key` único; aviso y referencia de pedido no certifican la cobertura E2E.
- RN-06: el efecto visual no cambia datos comerciales; las imágenes decorativas deben admitir fallback.

### Decisiones funcionales pendientes

| Decisión | Pregunta para aprobación | Comprobación posterior |
|---|---|---|
| Surtido, precio y vigencia | ¿Qué SKU, presentación, MXN e impuestos se publican y quién aprueba vigencias? | Comparar lista firmada, canal y precios calculados en laboratorio. |
| Inventario y fulfillment | ¿Qué sistema es autoridad operativa y qué ocurre con reserva, devolución y falta de stock? | Conciliar evento, reserva y cantidades en operación simulada. |
| Pago y recuperación | ¿Qué estados permiten confirmar, cancelar o solicitar conciliación? | Cubrir éxito, 3DS, rechazo, evento tardío y resultado incierto en sandbox aprobado. |
| Envío y fiscal | ¿Qué cobertura, tarifas, tiempos y datos fiscales corresponden? | Probar cotización y rastreo; cuando aplique, emisión/cancelación fiscal con datos sintéticos autorizados. |
| Atención, cuenta y privacidad | ¿Qué conserva el negocio y por cuánto tiempo? ¿Qué canales de notificación se autorizan? | Enlazar política y registro de solicitudes, incluyendo borrado, respaldo y acceso. |
