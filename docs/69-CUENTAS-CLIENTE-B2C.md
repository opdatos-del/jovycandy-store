# Cuentas de cliente B2C

**Estado:** IMPLEMENTADO. El alcance de pruebas está en [la matriz](97-MATRIZ-STRIPE-CHECKOUT-CUENTA.md).

## Rutas

- `/{locale}/cuenta`: resumen con último pedido, carrito, listas, direcciones y avisos.
- `/{locale}/cuenta/pedidos` y `/{locale}/cuenta/pedidos/:id`.
- `/{locale}/cuenta/listas` y `/{locale}/cuenta/listas/:id` (`favorites` es la lista predeterminada).
- `/{locale}/cuenta/direcciones`, `/{locale}/cuenta/perfil`, `/{locale}/cuenta/notificaciones`.
- Las anclas antiguas (`/cuenta#pedidos`, `#listas`, `#direcciones`, `#perfil`,
  `#notificaciones`) redirigen a la ruta dedicada; no hay enlaces rotos.
- Login: `POST /api/account`
- Registro: `POST /api/account/register`
- Logout: `DELETE /api/account`
- Perfil: `PATCH /api/account` (`first_name`, `last_name`, `phone`).
- Direcciones: `POST /api/account/addresses`; `PATCH`/`DELETE /api/account/addresses/:id`.
- Pedidos: `GET /api/account/orders?offset=0&limit=6` (límite 1–50),
  `GET /api/account/orders/:id` y `POST /api/account/orders/:id` para volver a comprar.
- Listas privadas: `GET`/`POST /api/account/lists`. Mutaciones `create`, `rename`,
  `delete`, `add`, `remove` y `move`. El `GET` completa cada presentación con el
  precio y la disponibilidad vigentes del catálogo de la región del carrito.
  `GET /api/account/lists?summary=1` omite el enriquecimiento de precios para la
  ficha de producto, que solo necesita saber si la variante ya está en cada lista.
- Notificaciones y consentimiento: `GET`/`POST /api/account/notices`. El aviso
  incluye `order_id` para enlazar al pedido relacionado.

## Autenticación

Se usan las APIs oficiales de Medusa:

1. `POST /auth/customer/emailpass/register`
2. `POST /store/customers`
3. `POST /auth/customer/emailpass`

El token de cliente se guarda en la cookie HttpOnly `jovy_customer_token`, con
`SameSite=Lax`, `Secure` en producción o HTTPS y expiración de 7 días. El
token no se entrega a JavaScript del navegador.

## Carrito y pedidos

- Al iniciar sesión o registrarse, el carrito invitado se transfiere con `POST /store/carts/:id/customer`.
- Los pedidos creados con la sesión del cliente aparecen en `/store/orders`.
- Tanto el listado como el detalle en BFF usan el listado autenticado de Medusa
  y filtran por ID cuando hace falta. El `GET` nativo directo por ID también
  requiere autenticación y ownership. Invitados usan la confirmación del
  carrito; nunca se consulta un pedido invitado por ID a través del BFF.
- Volver a comprar usa solo variantes actuales, verifica publicación, canal,
  precio y disponibilidad, y agrega al carrito nativo. Responde con unidades
  agregadas y artículos no disponibles o de resultado incierto. No copia
  precios históricos, códigos ni envío.
- Logout y cambio de identidad dejan de exponer el carrito/confirmación de
  la sesión anterior en ese navegador; no borran el carrito de la base.
  El carrito activo sigue siendo el de Medusa en la misma sesión. No hay
  recuperación de carritos del otro dispositivo.

## UI

El área de cuenta usa el tema Recetario del catálogo y la ficha de producto:
papel crema con renglones, cintas washi, tipografía serif Playfair y acentos
berry/teal. Los estilos viven en `src/styles/account/account.css`, se importan
desde `/{locale}/cuenta`, `/{locale}/restablecer` y `/{locale}/verificar`, y
quedan scopeados en `.jovy-account` para no alterar checkout ni carrito.

El acceso es una pieza de marca: panel de papel con logotipo en tarjeta, titular
serif, producto en foto polaroid y sello «Hechos para convivir» en escritorio; en
móvil se apoya en el encabezado del sitio. Incluye selector Entrar/Crear cuenta,
campos con validación contextual, revelado de contraseña accesible, aviso de
Bloq Mayús y nota de sesión HttpOnly. No se muestran tarjetas de beneficios
apiladas.

El alta y el acceso pasan por los route handlers del BFF con validación de
servidor, comparación de origen y `Sec-Fetch-Site`, mensajes genéricos de
credenciales y límite de intentos por IP y por correo (10 accesos y 5 registros
cada 10 minutos por cuenta; 40 y 20 por IP). En producción el límite en memoria
debe complementarse con el proxy o un almacén distribuido.

El espacio de cuenta usa navegación real con rutas independientes, no anclas
apiladas. Un encabezado de papel con renglones y cinta washi presenta el avatar
de iniciales, el saludo serif, el correo y el cierre de sesión; el menú lateral y
el de móvil viven en tarjetas con iconos, borde de papel y estado activo en
berry. Desde 760 px la navegación pasa a barra lateral fija; en móvil se compacta
el encabezado (salida como botón de icono con nombre accesible), la navegación se
dispone en botones de dos columnas y las acciones de página ocupan todo el ancho.
Las listas y direcciones usan una sola columna hasta que hay espacio suficiente, y
las portadas decorativas de listas vacías no se muestran. Los estados `:hover` se
limitan a dispositivos con puntero fino; en táctil se usa feedback `:active` para
evitar colores de hover pegados tras el toque. La primera pantalla es un resumen: tarjetas de pedidos, listas propias,
direcciones y avisos sin leer; último pedido
con estado real de pedido, pago y envío, carrito pendiente, vista previa de
favoritos y accesos rápidos. No inventa datos: cuando falta un pedido, una lista
o una dirección muestra un estado vacío con la acción que lo resuelve y, si la
carga falla, permite reintentar.

Las listas muestran portadas construidas con miniaturas reales del catálogo
sobre papel con renglones, una tarjeta destacada para favoritos y tarjetas de
papel para las listas propias con sello de oferta estilo recetario. Las portadas
solo aparecen cuando la lista tiene productos; el estado vacío queda con su
descripción y acción. Crear
una lista valida el nombre en el envío y confirma con aviso; el detalle permite
renombrar en línea, eliminar con confirmación visible en la misma página (sin
`window.confirm`), agregar al carrito o quitar productos con su precio y
disponibilidad vigentes. En la ficha de producto, el corazón guarda o quita de
favoritos con un clic y el botón «Guardar en lista» despliega las listas con su
estado, permite crear una lista nueva y guardar la variante; a un invitado le
ofrece iniciar sesión. El estado del corazón usa `aria-pressed` y cada acción
anuncia su resultado.

Direcciones usa tarjetas con predeterminada, edición y confirmación de borrado
en línea. Perfil separa identidad, datos personales, acceso y preferencias; el
opt-in comercial es un interruptor accesible que exige «Guardar preferencia» y
muestra el estado guardado. Notificaciones conserva filtros, enlace al pedido,
marcado individual y masivo, y el mismo patrón de preferencia explícita. El
modal de próximos eventos ya no se abre automáticamente fuera de la portada ni
cuando su imagen no carga; el botón del encabezado sigue disponible.

La dirección predeterminada aparece en checkout; la primera dirección guardada
se marca como predeterminada automáticamente y puede cambiarse después. El
correo de acceso no es editable. Ninguna página de cuenta es indexable.

### Datos adicionales

El módulo `jovyCustomerSpace` sigue el [patrón de wishlist de Medusa](https://docs.medusajs.com/resources/plugins/guides/wishlist)
con enlaces de lectura al cliente y la variante. Solo almacena IDs y nombres
de listas; la presentación y disponibilidad se consultan en Medusa. Hay
favoritos más hasta 12 listas personalizadas y hasta 100 variantes por lista.
No se comparte una lista ni se reserva stock. Se pueden quitar referencias
de productos ausentes.

El buzón registra `order.placed` y `order.canceled` de clientes con cuenta;
la clave tipo de evento/pedido evita duplicados. Muestra 20 avisos recientes
y permite marcarlos leídos. El opt-in comercial comienza apagado y guarda
fecha al activarse. No se envía correo, push ni mensaje comercial.
Un proveedor futuro debe consumir las preferencias antes de cualquier
envío comercial y tratar mensajes transaccionales como una finalidad distinta.

## Pendiente

- Recuperación de contraseña con proveedor de correo real.
- Verificación de email y políticas de contraseña más estrictas.
- Avisos por pago, reembolso y fulfillment; los estados ya disponibles se
  presentan en el historial de pedidos.
- Conciliación de mutaciones parciales si se pierde la red entre añadir al
  carrito y retirar de una lista. La interfaz no repite altas automáticamente.
