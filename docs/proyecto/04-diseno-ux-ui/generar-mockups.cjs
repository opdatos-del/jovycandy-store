// Láminas estáticas. Los datos son sintéticos y ningún control ejecuta cambios.
const fs = require("node:fs")
const path = require("node:path")
const logo = "../../../apps/storefront/public/assets/brand/logo/jovy-logo-240.webp"
const bolsa = "../../../apps/backend/src/data/card-visuals/rings/jovy-rings-01-bolsa-original.webp"
const overlay = "../../../apps/backend/src/data/card-visuals/rings/jovy-rings-03-gomitas-explosion.webp"
const hero = "../../../apps/storefront/public/assets/marketing/hero/mini-sharks-800.webp"
const screens = [
  ["home","Inicio corporativo","hero","Dulces momentos, grandes sonrisas","Conoce Jovy · Novedades · Nuestra esencia","Explorar catálogo"],
  ["catalogo","Catálogo","grid","Encuentra tus favoritos","Gomitas · Caramelos · Ver todos","Ver producto"],
  ["familias","Colecciones y familias","grid","Explora nuestras colecciones","Colecciones · Familias","Ver colección"],
  ["ficha","Ficha de producto","detail","Jovy Rings Manzana","Presentación · Cantidad · Precio LAB","Agregar al carrito"],
  ["variantes","Variantes y presentaciones","detail","Elige una presentación","Presentación pequeña · Presentación grande","Agregar al carrito"],
  ["drawer","Carrito lateral","drawer","Tu carrito","Jovy Rings · Cantidad · Subtotal","Continuar compra"],
  ["carrito","Página de carrito","summary","Tu carrito","Producto · Cantidad · Subtotal · Cupón","Ir al checkout"],
  ["checkout","Checkout","form","Datos de entrega","Contacto · Dirección · Envío · Pago · Resumen","Continuar"],
  ["confirmacion","Confirmación","state","Pedido confirmado","Referencia DEMO · Detalle · Resumen","Volver al catálogo"],
  ["login","Inicio de sesión","form","Iniciar sesión","Correo electrónico · Contraseña","Ingresar"],
  ["registro","Registro","form","Crear cuenta","Nombre · Correo electrónico · Contraseña","Registrarme"],
  ["cuenta","Cuenta del cliente","summary","Mi cuenta","Pedidos · Direcciones · Listas · Avisos","Ver pedidos"],
  ["direcciones","Direcciones","summary","Mis direcciones","Dirección DEMO · Predeterminada","Agregar dirección"],
  ["historial","Historial de pedidos","summary","Mis pedidos","Pedido DEMO · Fecha · Estado","Ver detalle"],
  ["recuperacion","Recuperación de contraseña","form","Recuperar acceso","Correo electrónico","Enviar enlace"],
  ["vacio","Estado vacío","state","Tu carrito está vacío","Agrega un producto para continuar","Explorar catálogo"],
  ["error","Error de formulario","form","Revisa los datos de entrega","Completa los campos requeridos · Código postal","Revisar datos"],
  ["stock","Sin stock","detail","Jovy Rings Manzana","No disponible · Otras presentaciones","Ver alternativas"],
  ["adm-dashboard","Dashboard","admin","Panel Jovy","Contenido · Catálogo · Contactos","Ver sección"],
  ["adm-productos","Gestión de productos","admin","Productos","Título · Estado · Variantes · Canal","Crear producto"],
  ["adm-editorial","Información editorial","admin","Ficha editorial","Título · Descripción · Estado · Vista previa","Guardar borrador"],
  ["adm-familias","Categorías y familias","admin","Catálogo corporativo","Familia · Categoría · Preset","Editar familia"],
  ["adm-inventario","Inventario","admin","Artículos de inventario","SKU · Existencias · Reservado","Consultar artículo"],
  ["adm-hero","Hero y banners","admin","Portada y banners","Imagen · Posición · Visibilidad","Editar banner"],
  ["adm-eventos","Eventos y novedades","admin","Novedades","Título · Tipo · Fecha · Estado","Crear novedad"],
  ["adm-galeria","Galería y logos","admin","Marca","Galería · Familias de logos · Orden","Agregar recurso"],
  ["adm-contactos","Contactos","admin","Bandejas de contacto","Origen · Estado · Fecha","Abrir registro"],
  ["adm-roles","Usuarios, roles y permisos","admin","Control de acceso","Usuario DEMO · Roles · Permisos","Revisar acceso"],
  ["adm-visual","Product Card Visual Manager","admin","Presentación visual del catálogo","Preset · Efecto · Medios · Vista previa","Guardar configuración"],
  ["adm-pedidos","Operación de pedidos","admin","Pedidos","Pedido DEMO · Pago · Preparación","Ver pedido"],
]
const escape = (v) => v.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
const tokens = (value) => value.split(" · ").map(escape)
function contenido(tipo, elementos, accion, wire, id) {
  const partes = tokens(elementos)
  const imagen = `<img class="product" src="${bolsa}" alt="Bolsa Jovy Rings Manzana">`
  if (id === "adm-visual") return `<div class="split visual-widget"><div class="fields">
    <div>Preset de producto<span class="field">Jovy Gummies · explosión</span></div>
    <div>Modo y familia<span class="field">Layered · herencia disponible</span></div>
    <div>Imagen secundaria<span class="field">Cargar PNG o WebP</span></div>
    <div>Fondo · duración · intensidad</div>
    <b class="button">${accion}</b></div>
    <div><small>Vista previa · capa decorativa</small><div class="preview"><img src="${overlay}" alt="">${imagen}</div></div>
    </div>`
  if (tipo === "grid") return `<nav>${partes.map((item) => `<span>${item}</span>`).join("")}</nav><div class="cards">${Array.from({length: 3}, (_, i) => `<article>${i === 0 ? imagen : '<div class="placeholder"></div>'}<strong>${i === 0 ? "Jovy Rings" : `Selección ${i + 1}`}</strong><small>${accion}</small></article>`).join("")}</div>`
  if (tipo === "hero") return `<div class="home-hero"><img src="${hero}" alt="Banner de Mini Sharks"><nav>${partes.map((item) => `<span>${item}</span>`).join("")}</nav><b class="button">${accion}</b></div>`
  if (id === "checkout") return `<div class="split checkout-fields"><div class="fields">${partes.slice(0,4).map((item) => `<div>${item}<span class="field"></span></div>`).join("")}<b class="button">${accion}</b></div><article><strong>Resumen del pedido</strong><p>Jovy Rings · 1 unidad</p><small>Subtotal y envío LAB</small></article></div>`
  if (tipo === "form") return `<div class="fields">${partes.map((item, i) => `<div class="${id === "error" && i === 0 ? "danger" : ""}">${item}<span class="field"></span></div>`).join("")}</div><b class="button">${accion}</b>`
  if (tipo === "detail") return `<div class="split">${imagen}<div><p>${partes.join("<br>")}</p><b class="button">${accion}</b></div></div>`
  const rows = partes.map((item) => `<li>${item}<span>${wire ? "" : "›"}</span></li>`).join("")
  return `<ul>${rows}</ul><b class="button">${accion}</b>`
}
function panel(screen, size, wire) {
  const [id, titulo, tipo, subtitulo, elementos, accion] = screen
  const clasificacion = wire ? "WIREFRAME" : id === "recuperacion" ? "MOCKUP TO-BE" : "MOCKUP AS-IS"
  return `<figure class="${size} ${wire ? "wire" : ""}" data-pantalla="${id}"><figcaption>${clasificacion} · ${titulo} · ${size === "mobile" ? "móvil" : "desktop"}</figcaption><div class="screen ${tipo}"><header>${tipo === "admin" ? "<strong>Medusa Admin</strong><small>Jovy</small>" : `<img src="${logo}" alt="Jovy"><small>Catálogo · Mi cuenta</small>`}</header><section class="body"><h3>${subtitulo}</h3>${contenido(tipo, elementos, accion, wire, id)}</section></div></figure>`
}
const css = `
*{box-sizing:border-box}body{margin:0;background:#f1f4f8;color:#0d3b6e;font-family:Arial,Helvetica,sans-serif}
main{max-width:1240px;margin:auto;padding:24px}h1{font-size:clamp(1.75rem,1rem + 2vw,3rem)}h2{margin:18px 0 8px}
.board{padding:18px;margin:18px 0;border:1px solid #dbe3ec;border-radius:20px;background:white}.variants{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:12px}
figure{margin:0;min-width:0}figcaption{padding:6px 0;font-size:.82rem;font-weight:700}.screen{border:1px solid #dbe3ec;border-radius:14px;background:#fffaf0;overflow:hidden;min-height:245px}
header{display:flex;align-items:center;justify-content:space-between;padding:8px 16px;background:#edf5ff;gap:8px}header img{width:58px;height:auto}header small{font-size:.72rem}
.body{padding:18px}.body h3{margin:0 0 10px}p,nav,li,.fields{font-size:.88rem;line-height:1.45}nav{display:flex;flex-wrap:wrap;gap:6px}
nav span,.button{display:inline-block;padding:6px 12px;border-radius:14px;background:#eafaf6}.button{background:#007f7b;color:white;font-size:.8rem}
.cards,.split{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}.split{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center}
article,.fields>div,.body li{background:white;border:1px solid #dbe3ec;border-radius:10px;padding:8px}article small{display:block}.product,.placeholder{display:block;aspect-ratio:4/3;width:100%;max-height:130px;object-fit:contain}.placeholder{background:#e8fbf7;border-radius:8px}
.fields{display:grid;gap:5px;margin-bottom:8px}.field{display:block;height:12px;border-bottom:1px solid #dbe3ec}.danger{color:#b4234a}
ul{padding:0;margin:8px 0;list-style:none}li{margin:3px 0;display:flex;justify-content:space-between}
.admin{background:#f8fafc;color:#202630}.admin header{background:#f0f1f3}.admin .button{background:#25252b}
.drawer .body{max-width:330px;margin-left:auto;background:white}.state .body{text-align:center}
.home-hero img{display:block;width:100%;aspect-ratio:16/7;object-fit:cover;border-radius:12px;margin-bottom:8px}.home-hero nav{margin-bottom:8px}
.visual-widget .field{height:auto;color:#5b6f82}.preview{position:relative;border-radius:14px;background:#eafaf6;padding:8px;margin-top:4px}.preview>img:first-child{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.preview .product{position:relative}
.checkout-fields,.visual-widget{align-items:start}
.mobile .cards{grid-template-columns:repeat(2,minmax(0,1fr))}.mobile .split{grid-template-columns:1fr}.mobile .body{padding:12px}
.wire .screen,.wire header,.wire .placeholder,.wire .button,.wire nav span{color:#343434;background:#e7eaec}.wire img{visibility:hidden}.wire img.product{visibility:visible;opacity:.15;filter:grayscale(1)}
@media(max-width:720px){.variants{grid-template-columns:1fr}.board,main{padding:12px}}
`
const boards = screens.map((s) => `<section class="board" id="${s[0]}"><h2>${s[1]}</h2><div class="variants">${panel(s,"desktop",false)}${panel(s,"mobile",false)}${panel(s,"desktop",true)}${panel(s,"mobile",true)}</div></section>`).join("\n")
fs.writeFileSync(path.join(__dirname,"mockups.html"), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>JovyCandy 3.0 · láminas UX/UI</title><style>${css}</style><main><h1>JovyCandy 3.0 · láminas UX/UI</h1><p>Versión 1.0 · 2026-12-03 · Propuesta documental. Datos DEMO. Fuente: tokens y activos versionados; sin certificación de paridad o funcionamiento. Historial: primer corte.</p>${boards}</main></html>\n`, "utf8")
