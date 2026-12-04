module.exports = [
  {
    id:"EV-014", title:"Dashboard Jovy autenticado", group:"Medusa Admin", task:"F03-T01", requirement:"RF-001",
    desc:"Sesión DEMO en /app/jovy/dashboard. Conteos 29 productos, 10 categorías y 0 eventos vigentes; la analítica de audiencia señala falta de fuente.",
    items:[["admin-dashboard.png","01 · Navegación nativa y CMS Jovy","02 · Conteos del seed en el módulo Productos","03 · Analítica sin fuente, separada de los contadores"]],
  },
  {
    id:"EV-015", title:"Configurar, cargar y persistir un visual", group:"Medusa Admin", task:"F06-T02", requirement:"RF-004",
    desc:"Producto de LAB «Aros Sabor Manzana Verde» con los medios versionados de Jovy Rings. Se verificó imagen cargada y el modo swap tras recargar. Zoom y none son borradores en la vista previa, no persistencias independientes.",
    items:[
      ["admin-visual.png","01 · Preset y efecto del producto","02 · Familia y acción de guardar separadas","03 · Vista previa sobre la derecha"],
      ["admin-medio-cargado.png","04 · Carga de WebP al File Module","05 · Banner indica que falta guardar","06 · URL loopback del medio generado"],
      ["admin-swap-persistido.png","07 · La pantalla se recargó en modo Cambio de imagen","08 · Miniatura alternativa conservada","09 · Guardado anterior confirmado por aserción"],
      ["admin-zoom.png","10 · Zoom seleccionado en borrador","11 · Se conserva la imagen base","12 · No se acredita transición ni persistencia con este fotograma"],
      ["admin-none.png","13 · Sin animación seleccionado en borrador","14 · No se solicita una capa de decoración","15 · Representación de la configuración, no prueba de temporización"],
    ],
  },
  {
    id:"EV-016", title:"Jovy Rings: reposo, hover y móvil", group:"Storefront", task:"F06-T02", requirement:"RF-004",
    desc:"Comparación de fotogramas de la misma tarjeta: en reposo domina la bolsa; al pasar el cursor aparece la decoración. LAB verificó opacidad 1 y cargó ambas imágenes. Las dimensiones son detalles de tarjeta, no pantallas reescaladas.",
    items:[
      ["layered-reposo.png","01 · Vista previa Admin en reposo","02 · Bolsa centrada antes de hover","03 · Medios locales de laboratorio"],
      ["layered-hover.png","04 · Vista previa Admin tras hover","05 · Decoración alrededor de la bolsa","06 · Se comprobó opacidad de la capa"],
      ["rings-1440-reposo.png","07 · Tarjeta storefront desktop, en reposo","08 · Título y precio LAB","09 · Activos decodificados antes de capturar"],
      ["rings-1440-hover.png","10 · Tarjeta storefront desktop tras hover","11 · Capa decorativa visible","12 · La acción Ver producto permanece"],
      ["rings-390-reposo.png","13 · Viewport de origen 390 × 844","14 · Tarjeta sin cursor","15 · No acredita interacción táctil completa"],
    ],
  },
  {
    id:"EV-017", title:"Checkout invitado: del formulario al pedido LAB", group:"Storefront", task:"F07-T01", requirement:"RF-006",
    desc:"El visitante añadió Rings a un carrito real del laboratorio, guardó una dirección DEMO y eligió envío estándar. Confirmó un pedido en el modo de pago manual; se verificó el encabezado y el medio local antes de capturar. No hubo cobro ni validación de posventa.",
    items:[
      ["checkout-datos.png","01 · Formulario listo: datos y dirección","02 · Un artículo Rings, miniatura local y $40.00 MXN","03 · Se enmascararon campos de contacto y domicilio"],
      ["checkout-envio.png","04 · El formulario de datos pasó al siguiente paso","05 · Tarifas DEMO, no cotizaciones de transportista","06 · Continuar depende de seleccionar una opción"],
      ["checkout-pago.png","07 · Envío estándar seleccionado: $99.00","08 · Pago manual; el aviso indica que no se realizará ningún cobro","09 · Total de $139.00 antes de confirmar"],
      ["checkout-confirmacion.png","10 · Pedido #1 en el clúster desechable","11 · Pendiente de preparación; no acredita despacho","12 · Se conserva el total y la miniatura del producto"],
    ],
  },
]
