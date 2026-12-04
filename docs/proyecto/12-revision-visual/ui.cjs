// Representaciones documentales. El contenido de compra y cuenta es sintético.
const asset = "../../../apps/storefront/public/"
const rings = "../../../apps/backend/src/data/card-visuals/rings/"
const picture = (file, alt, dir = asset) => `<img src="${dir}${file}" alt="${alt}" loading="lazy">`
const bag = () => picture("jovy-rings-01-bolsa-original.webp", "Bolsa Jovy Rings Manzana", rings)
const cta = (s) => `<span class="ui-button">${s}</span>`
const chip = (s, type = "") => `<span class="ui-chip ${type}">${s}</span>`
const field = (label, value = "Sin completar") => `<div class="ui-field"><b>${label}</b><span>${value}</span></div>`
const amount = (value) => `<strong class="ui-price">${value}</strong>`
const row = (label, value) => `<div class="ui-row"><span>${label}</span><b>${value}</b></div>`
const shop = (inner) => `<div class="shop"><div class="ui-header">${picture("assets/brand/logo/jovy-logo-240.webp", "Jovy")}<span>TIENDA　 CONTACTO　 ES</span><span>Mi cuenta · Carrito</span></div>${inner}</div>`
const admin = (inner) => `<div class="admin"><aside><b>◈ Medusa</b><p>Pedidos</p><p>Productos</p><p>Inventario</p><p>Clientes</p><p>Jovy</p><p>Configuración</p></aside><section class="ui-admin-main">${inner}</section></div>`
const panel = (title, body) => `<div class="ui-panel"><h4>${title}</h4>${body}</div>`
const summary = (confirmed = false) => panel("Resumen del pedido", `${row("1 × Aros Manzana · 170 g","$40.00")}${row("Envío de laboratorio",confirmed ? "$99.00" : "Por calcular")}${row("Total DEMO",confirmed ? "$139.00 MXN" : "$40.00 MXN")}`)
const controls = {
  UX01:["Logo · tienda · cuenta · carrito","Medio de marca · llamada a catálogo","Novedades · identidad · certificaciones"],
  UX02:["Categoría · colección · orden","Imagen base · «desde» · ficha","Presentación · cantidad · acción"],
  UX03:["Cerrar · ver carrito","Línea · cantidad · promoción","Subtotal · finalizar compra"],
  UX04:["Datos › Envío › Pago","Correo · calle · CP requerido","Líneas · envío · total"],
  UX05:["Correo · contraseña · registro","Pedido · estado · ir a detalle","Nombre · dirección · predeterminada"],
  UX06:["Producto · editorial · visual","SKU · presentación · moneda","Título · texto · familia"],
  UX07:["Preset · efecto · familia","Archivo · URL · guardar","Reposo / hover · vista previa"],
  UX08:["Acceso › recuperación","Correo · enviar · volver","Aviso neutro · correo pendiente"],
  UX09:["Estado · referencia · fecha","Presentación · subtotal · envío","Ver pedidos · volver al catálogo"],
  UX10:["Inicio de sesión · registro","Correo · contraseña · enviar","Nombre · apellidos · crear cuenta"],
}
const components = (items, id) => `<ol class="wire">${items.map(([title,body],i)=>`<li><h4>${title}</h4><div class="wire-controls">${controls[id][i].split(" · ").map(label=>`<span>${label}</span>`).join("")}</div><p>${body}</p></li>`).join("")}</ol>`
const ui = [
  {
    id:"UX01", title:"Portada: de marca a tienda", group:"Storefront", state:"Mockup AS-IS · interpretativo", task:"F05-T01",
    desc:"Diferencia la navegación corporativa del acceso a catálogo y cuenta. El banner real se usa como referencia de composición, sin atribuirle el primer fotograma de todos los estados.",
    ref:"../04-diseno-ux-ui/UX-UI.md",
    html:shop(`<div class="ui-hero">${picture("brand/hero/es-tu-mejor-seleccion-800.webp","Campaña corporativa Jovy")}<section><span class="ui-kicker">JOVYCANDY · MÉXICO</span><h3>Encuentra tus favoritos Jovy</h3><p>De los clásicos a nuestras novedades de temporada.</p>${cta("Explorar catálogo")}</section></div><div class="ui-content"><h3>Descubre Jovy</h3><div class="ui-tabs">Novedades　 Nuestra esencia　 Certificaciones</div></div>`),
    wire:[["Cabecera","Inicio por logotipo, menú, cuenta y carrito. En móvil, conservar acciones visibles."],["Hero","Medio aprobado con texto y enlace de tienda; no usar una captura de carga como estado final."],["Secciones","Novedades, identidad y certificaciones conservan navegación corporativa."]],
  },
  {
    id:"UX02", title:"Catálogo, colecciones y ficha", group:"Storefront", state:"Mockup AS-IS · interpretativo", task:"F06-T01",
    desc:"El listado usa el precio «Desde» y conduce a seleccionar una presentación en la ficha. La familia editorial y la colección nativa no se presentan como la misma entidad.",
    ref:"../04-diseno-ux-ui/UX-UI.md",
    html:shop(`<div class="ui-content"><span class="ui-kicker">INICIO / CATÁLOGO / GOMITAS</span><h3>Gomitas para cada antojo</h3><div class="ui-tabs">${chip("Gomitas de grenetina","selected")}${chip("Colecciones")}${chip("Orden: destacados")}</div><div class="ui-split"><div class="ui-product">${bag()}<b>Aros sabor Manzana Verde</b><small>Gomitas de grenetina · 3 presentaciones</small>${amount("Desde $40.00")}${cta("Ver producto")}</div>${panel("Ficha · Aros sabor Manzana Verde",`${chip("Compra disponible","selected")}<p>Gomitas en forma de aro. Escoge una presentación para ver el precio.</p><b>Presentación</b><div class="ui-tabs">${chip("170 g","selected")}${chip("250 g")}${chip("500 g")}</div>${row("Cantidad","−　1　＋")}${amount("$40.00 MXN")} ${cta("Añadir al carrito")}`)}</div></div>`),
    wire:[["Filtros y colección","Categoría/familia y orden; conservar filtros junto al encabezado en pantallas pequeñas."],["Tarjeta","Medio base, nombre, presentaciones, precio inicial y acceso a ficha."],["Compra","Presentación y cantidad determinan la variante. Estado sin stock suspende la acción de añadir."]],
  },
  {
    id:"UX03", title:"Carrito lateral, página y estado vacío", group:"Storefront", state:"Mockup AS-IS · interpretativo", task:"F07-T01",
    desc:"El lateral orienta y devuelve al recorrido; la página permite editar líneas y revisar totales. El carrito vacío conserva una acción de salida.",
    ref:"../05-documentacion-funcional/FUNCIONAL.md",
    html:shop(`<div class="ui-content"><span class="ui-kicker">INICIO / CARRITO</span><h3>Tu carrito</h3><div class="ui-split">${panel("Productos",`<div class="ui-line">${bag()}<div><b>Aros sabor Manzana Verde</b><p>170 g · DEMO</p>${chip("−　1　＋")}　 Quitar</div></div>${row("Subtotal","$40.00 MXN")}${field("Código de promoción","Ingresa un código")}`)}<div class="ui-drawer">${panel("Tu carrito · vista lateral",`${row("1 producto","$40.00")}${cta("Ver carrito")}`)}${panel("Estado alternativo",`<b>Tu carrito está vacío</b><p>Agrega un producto para continuar.</p>${cta("Explorar catálogo")}`)}</div></div></div>`),
    wire:[["Lateral","Vista breve con total parcial y enlace a la página. Cerrar devuelve al contexto de compra."],["Líneas","Nombre y variante, cantidad, eliminar, cupón y subtotal."],["Continuación","Finalizar compra sólo cuando el carrito está listo; vacío ofrece volver al catálogo."]],
  },
  {
    id:"UX04", title:"Checkout invitado: entrega y resumen", group:"Storefront", state:"Mockup AS-IS · interpretativo", task:"F07-T01",
    desc:"Cada bloque conserva nombres y orden de negocio; un dato inválido evita avanzar. El resumen separa importe de productos, envío y total de laboratorio.",
    ref:"../05-documentacion-funcional/FUNCIONAL.md",
    html:shop(`<div class="ui-content"><span class="ui-kicker">INICIO / CARRITO / CHECKOUT</span><h3>Checkout</h3><p>Confirma tus datos de envío y revisa el total.</p><div class="ui-tabs">${chip("01 Datos","selected")}${chip("02 Envío")}${chip("03 Pago")}</div><div class="ui-split">${panel("Datos de contacto",`${field("Correo electrónico","cliente@ejemplo.test")}<div class="ui-fields">${field("Nombre","Cliente")}${field("Apellidos","Demostración")}</div><h4>Dirección de envío</h4>${field("Calle y número","Dato sintético de laboratorio")}<div class="ui-fields">${field("Ciudad","Ciudad DEMO")}${field("Código postal","Sin completar")}</div><p class="ui-error">El código postal debe tener cinco dígitos.</p>${cta("Continuar a envío")}`)}${summary()}</div></div>`),
    wire:[["Progreso","Contacto/dirección → envío → pago. Mantener un orden de lectura lineal en móvil."],["Validación","Mostrar error junto al campo; la compra no avanza con datos inválidos."],["Totales","Separar envío y monto, con lectura posterior al formulario en pantallas estrechas."]],
  },
  {
    id:"UX05", title:"Cuenta y posventa", group:"Storefront", state:"Mockup AS-IS · interpretativo", task:"F07-T02",
    desc:"Agrupa inicio de sesión, registro, dirección e historial. El pedido se obtiene desde la cuenta; la variante de fallo no se representa como pedido inexistente.",
    ref:"../05-documentacion-funcional/FUNCIONAL.md",
    html:shop(`<div class="ui-content"><span class="ui-kicker">MI CUENTA</span><h3>Hola, Cliente DEMO</h3><div class="ui-tabs">${chip("Resumen","selected")}${chip("Pedidos")}${chip("Direcciones")}${chip("Listas")}${chip("Avisos")}</div><div class="ui-split">${panel("Mis pedidos",`${row("Pedido #DEMO-042","$40.00 MXN")}${chip("Pedido de laboratorio")}${cta("Ver detalle")}<p class="ui-error">Variante observada: no pudimos cargar tu resumen.</p>`)}${panel("Direcciones y acceso",`${row("Dirección DEMO","Predeterminada")}${cta("Agregar dirección")}<p>Sin sesión: Iniciar sesión o Crear cuenta. El formulario requiere correo y contraseña; registro solicita datos de identidad.</p>`)}</div></div>`),
    wire:[["Acceso","Sin sesión, login/registro; con sesión, navegación de cuenta lateral o superior."],["Resumen e historial","Pedido reciente, acceso al detalle, mensajes de recuperación. No prometer un resultado cuando falla la consulta."],["Direcciones","Alta y edición autorizadas por propiedad; datos sintéticos en cualquier evidencia."]],
  },
  {
    id:"UX06", title:"Admin: producto, variantes y ficha editorial", group:"Medusa Admin", state:"Mockup AS-IS · desktop documental", task:"F03-T01",
    desc:"La ficha nativa se extiende con espacios editorial y visual. La lámina muestra la separación, no una certificación de diseño móvil administrativo.",
    ref:"../04-diseno-ux-ui/UX-UI.md",
    html:admin(`<span class="ui-kicker">PRODUCTOS / AROS SABOR MANZANA VERDE</span><h3>Aros sabor Manzana Verde</h3><div class="ui-tabs">${chip("Producto")}${chip("Editorial","selected")}${chip("Visual")}${cta("Guardar cambios")}</div><div class="ui-split">${panel("Variantes y precios",`${row("170 g · SKU DEMO-170","$40.00 MXN")}${row("250 g · SKU DEMO-250","$55.00 MXN")}${row("500 g · SKU DEMO-500","$89.00 MXN")}<p>Canal Jovy · datos sintéticos.</p>`)}${panel("Ficha editorial",`${field("Título público","Aros sabor Manzana Verde")}${field("Descripción","Gomitas de grenetina en forma de aro")}${row("Familia","Gomitas de grenetina")}${chip("Borrador")}`)}</div>`),
    wire:[["Barra de edición","Agrupa estado de producto, editorial y visual con anclas y guardado compartido."],["Comercio nativo","Variantes, precios e inventario conservan su autoridad."],["Editorial","Familia, visibilidad y texto enriquecen la ficha sin duplicar precio o stock."]],
  },
  {
    id:"UX07", title:"Admin: configuración visual y vista previa", group:"Medusa Admin", state:"Mockup AS-IS · desktop documental", task:"F06-T02",
    desc:"La configuración de producto y el preset familiar tienen alcance distinto. Cargar un archivo no significa guardar la configuración.",
    ref:"../04-diseno-ux-ui/UX-UI.md",
    html:admin(`<span class="ui-kicker">PRODUCTOS / PRESENTACIÓN VISUAL</span><h3>Presentación visual del catálogo</h3><div class="ui-split">${panel("Configuración de tarjeta",`${field("Preset","Jovy Gummies · explosión")}${field("Efecto","Explosión de gomitas")}${field("Familia","Guardar familia · productos que heredan")}${field("Capa de gomitas","PNG/WebP transparente")}${chip("Ajustes avanzados")}${cta("Guardar configuración")}`)}${panel("Vista previa",`<div class="ui-preview">${picture("jovy-rings-03-gomitas-explosion.webp","",rings)}${bag()}</div>${chip("Probar hover")}<p>El efecto no modifica precio ni existencias.</p>`)}</div>`),
    wire:[["Producto y familia","Desplegables independientes: preset, modo explícito, preset heredado."],["Medios","Seleccionar archivo → recibir URL → guardar. Registrar tipo/rol del recurso."],["Previas","Alternar reposo y hover en Admin; verificar el efecto por separado en el storefront."]],
  },
  {
    id:"UX08", title:"Recuperación de acceso del comprador", group:"Storefront", state:"Mockup TO-BE · propuesta", task:"F07-T02",
    desc:"Propuesta para evitar pérdida de acceso a cuenta. No presume correo operativo ni confirma que una dirección exista.",
    ref:"../02-requerimientos/REQUERIMIENTOS.md",
    html:shop(`<div class="ui-content"><span class="ui-kicker">MI CUENTA / PROPUESTA</span><h3>Recuperar acceso</h3>${panel("Solicitud de enlace",`<p>Escribe el correo que usas para iniciar sesión.</p>${field("Correo electrónico","cliente@ejemplo.test")}${cta("Enviar enlace")}`)}${panel("Respuesta propuesta","Si existe una cuenta asociada, recibirás instrucciones. Volver a iniciar sesión.")}</div>`),
    wire:[["Entrada","Enlace desde el formulario de inicio de sesión; regresar al acceso sin perder contexto."],["Respuesta","Mensaje neutral para cualquier cuenta y estado de espera controlado."],["Dependencia","Entrega de correo y reglas de expiración requieren aprobación y validación."]],
  },
  {
    id:"UX09", title:"Pedido confirmado en laboratorio", group:"Storefront", state:"Mockup AS-IS · interpretativo", task:"F07-T01",
    desc:"Referencia basada en la interfaz observada. Confirmar crea un pedido LAB; pendiente de preparación no significa expedido ni pago real capturado.",
    ref:"REVISION-FINAL.md",
    html:shop(`<div class="ui-content ui-confirm"><span class="ui-kicker">CHECKOUT / RESULTADO</span><h3>Pedido confirmado</h3><p>Guardamos tu pedido en JovyCandy.</p><div class="ui-tabs">${chip("Pedido #DEMO-042")}${chip("Pendiente de preparación","selected")}</div>${summary(true)}<div class="ui-tabs">${cta("Ver mis pedidos")}${chip("Volver al catálogo")}</div></div>`),
    wire:[["Resultado","Mostrar referencia sólo si la orden fue obtenida; diferenciar confirmación y preparación."],["Resumen","Líneas, presentación, cantidad, envío e importe aportados por Medusa."],["Continuación","Permitir acceder a pedidos o regresar al catálogo; la cuenta puede fallar de forma independiente."]],
  },
  {
    id:"UX10", title:"Acceso y registro en Mi cuenta", group:"Storefront", state:"Mockup AS-IS · interpretativo", task:"F07-T02",
    desc:"Representa los dos estados del acceso. Crear cuenta requiere más datos y no se confunde con el login ni con la propuesta de recuperación.",
    ref:"../05-documentacion-funcional/FUNCIONAL.md",
    html:shop(`<div class="ui-content"><span class="ui-kicker">MI CUENTA</span><h3>Tu cuenta Jovy</h3><div class="ui-tabs">${chip("Iniciar sesión","selected")}${chip("Crear cuenta")}</div><div class="ui-split">${panel("Iniciar sesión",`${field("Correo electrónico","cliente@ejemplo.test")}${field("Contraseña","Sin completar")}${cta("Iniciar sesión")}`)}${panel("Variante: crear cuenta",`<div class="ui-fields">${field("Nombre","Cliente")}${field("Apellidos","Demostración")}</div>${field("Correo electrónico","cliente@ejemplo.test")}${field("Contraseña","Sin completar")}${cta("Crear cuenta")}`)}</div></div>`),
    wire:[["Contexto","Mostrar una modalidad activa por vez; ambas comparten la superficie de cuenta."],["Acceso","Correo y contraseña con envío y error específico, sin mostrar el secreto."],["Registro","Añadir datos mínimos de identidad y validar antes de crear cuenta."]],
  },
]
module.exports = { ui, components }
