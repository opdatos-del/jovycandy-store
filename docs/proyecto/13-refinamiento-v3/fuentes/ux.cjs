const fs = require("node:fs")
const path = require("node:path")
const root = path.resolve(__dirname, "..")
const outDir = path.join(root, "mockups")

const esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
const capture = (file) => `../../12-revision-visual/capturas/${file}`
const chrome = (kind, url) => kind === "admin"
  ? `<div class="chrome admin"><span class="dots">● ● ●</span><span class="url">Medusa Admin · ${esc(url)}</span></div>`
  : `<div class="chrome"><span class="dots">● ● ●</span><span class="url">${esc(url)}</span></div>`
const wf = (body) => `<div class="wire">${body}</div>`
const bar = (label, cls = "") => `<div class="bar ${cls}">${esc(label)}</div>`
const grid = (n = 6) => `<div class="tiles">${Array.from({ length: n }, (_, i) => `<div class="tile"><span>Producto ${i + 1}</span><small>DEMO</small></div>`).join("")}</div>`
const field = (label) => `<div class="field"><label>${esc(label)}</label><span></span></div>`
const button = (label, primary = true) => `<div class="button ${primary ? "primary" : ""}">${esc(label)}</div>`

const screens = {
  UX01: [
    { step: 1, title: "Portada", state: "AS-IS", chrome: "browser", url: "/es", body: wf(`${bar("JOVY · Tienda · Contacto · ES", "nav")}${bar("Portada editorial · marca y temporada", "hero")}<div class="split"><div class="panel"><b>Compra B2C</b><p>Acceso a catálogo y colecciones.</p>${button("Ver catálogo")}</div><div class="panel"><b>Contenido CMS</b><p>Hero y avisos publicados.</p>${button("Conocer Jovy", false)}</div></div>`) },
    { step: 2, title: "Colección", state: "AS-IS", chrome: "browser", url: "/es/collections", body: wf(`${bar("Inicio / Colecciones", "crumb")}${bar("Colección destacada", "title")}${grid(6)}`) },
  ],
  UX02: [
    { step: 1, title: "Catálogo", state: "AS-IS", chrome: "browser", url: "/es/store", body: wf(`${bar("Filtros · categoría · orden", "filters")}${grid(6)}`) },
    { step: 2, title: "Ficha de producto", state: "AS-IS", chrome: "browser", url: "/es/products/...", body: wf(`<div class="split"><div class="panel media">Imagen de producto</div><div class="panel"><b>Aros sabor Manzana Verde</b><p>170 g · DEMO</p><p class="price">$40.00 MXN</p>${field("Variante")}${field("Cantidad")}${button("Añadir al carrito")}<p class="hint">Precio y stock desde Medusa.</p></div></div>`) },
  ],
  UX03: [
    { step: 1, title: "Página del carrito", state: "AS-IS · con líneas", chrome: "browser", url: "/es/cart", body: wf(`${bar("Tu carrito", "title")}<div class="split"><div class="panel"><div class="line"><span>Aros Manzana Verde</span><b>$40.00</b></div>${field("Cantidad")}${bar("Código de promoción", "filters")}</div><div class="panel"><div class="row"><span>Subtotal</span><b>$40.00</b></div>${button("Finalizar compra")}</div></div>`) },
    { step: 2, title: "Carrito lateral", state: "AS-IS · resumen", chrome: "browser", url: "drawer", body: wf(`<div class="drawer"><b>Tu carrito</b><div class="row"><span>1 producto</span><b>$40.00</b></div>${button("Ver carrito")}${button("Cerrar", false)}</div><p class="hint">Vista breve; no edita líneas ni reemplaza la página.</p>`) },
    { step: 3, title: "Carrito vacío", state: "AS-IS · alternativo", chrome: "browser", url: "/es/cart", body: wf(`<div class="empty"><b>Tu carrito está vacío</b><p>Agrega un producto para continuar.</p>${button("Explorar catálogo")}</div>`) },
  ],
  UX04: [
    { step: 1, title: "Datos de contacto", state: "CAPTURA REAL", chrome: "browser", url: "/es/checkout", image: capture("checkout-datos.png") },
    { step: 2, title: "Entrega y envío", state: "CAPTURA REAL", chrome: "browser", url: "/es/checkout", image: capture("checkout-envio.png") },
    { step: 3, title: "Pago", state: "CAPTURA REAL", chrome: "browser", url: "/es/checkout", image: capture("checkout-pago.png") },
  ],
  UX05: [
    { step: 1, title: "Resumen de cuenta", state: "AS-IS", chrome: "browser", url: "/es/account", body: wf(`${bar("Mi cuenta · Pedidos · Direcciones", "nav")}<div class="split"><div class="panel"><b>Pedidos recientes</b><div class="line"><span>Pedido LAB</span><b>$139.00</b></div>${button("Ver pedidos", false)}</div><div class="panel"><b>Direcciones</b><p>Dirección de entrega guardada.</p>${button("Gestionar", false)}</div></div>`) },
    { step: 2, title: "Detalle y posventa", state: "AS-IS · lectura", chrome: "browser", url: "/es/account/orders/...", body: wf(`${bar("Pedido LAB · confirmado", "title")}<div class="split"><div class="panel"><div class="line"><span>Estado</span><b>Confirmado</b></div><div class="line"><span>Total</span><b>$139.00</b></div></div><div class="panel"><b>Ayuda</b><p>Si la consulta falla, ofrecer reintento; no duplicar pedido.</p>${button("Reintentar", false)}</div></div><p class="hint">La lectura de pedidos puede devolver 504: D19.</p>`) },
  ],
  UX06: [
    { step: 1, title: "Lista de productos", state: "AS-IS · Admin", chrome: "admin", url: "/app/products", body: wf(`<div class="admin-split"><div class="side">Productos<br>Pedidos<br>Contenido<br>Medios</div><div class="panel"><b>Productos</b><div class="line"><span>Aros Manzana</span><b>Publicado</b></div><div class="line"><span>Aros Fresa</span><b>Borrador</b></div>${button("Crear producto")}</div></div>`) },
    { step: 2, title: "Ficha editorial", state: "AS-IS · Admin", chrome: "admin", url: "/app/products/.../editorial", body: wf(`<div class="split"><div class="panel"><b>Producto nativo</b><p>Título, variantes, precio y stock.</p></div><div class="panel"><b>Ficha editorial</b>${field("Estado editorial")}${field("Modo comercial")}${button("Guardar")}</div></div><p class="hint">La ficha no duplica precio ni SKU.</p>`) },
  ],
  UX07: [
    { step: 1, title: "Configuración visual", state: "CAPTURA REAL", chrome: "admin", url: "/app/products/.../visual", image: capture("admin-visual.png") },
    { step: 2, title: "Medio cargado", state: "CAPTURA REAL", chrome: "admin", url: "/app/products/.../visual", image: capture("admin-medio-cargado.png") },
    { step: 3, title: "Swap persistido", state: "CAPTURA REAL", chrome: "admin", url: "/app/products/.../visual", image: capture("admin-swap-persistido.png") },
  ],
  UX08: [
    { step: 1, title: "Solicitar recuperación", state: "TO-BE · wireframe", chrome: "browser", url: "/es/account/recover", body: wf(`${bar("Recuperar acceso", "title")}<div class="panel">${field("Correo electrónico")}${button("Enviar enlace")}</div><p class="hint">Propuesta: el correo aún no está implementado.</p>`) },
    { step: 2, title: "Confirmación", state: "TO-BE · wireframe", chrome: "browser", url: "/es/account/recover/sent", body: wf(`<div class="empty"><b>Revisa tu correo</b><p>Si la cuenta existe, enviamos un enlace temporal.</p>${button("Volver al acceso", false)}</div>`) },
  ],
  UX09: [
    { step: 1, title: "Pedido confirmado", state: "CAPTURA REAL", chrome: "browser", url: "/es/checkout/confirmed", image: capture("checkout-confirmacion.png") },
    { step: 2, title: "Siguiente paso", state: "AS-IS · wireframe", chrome: "browser", url: "/es/account/orders/...", body: wf(`${bar("Pedido LAB · $139.00", "title")}<div class="panel"><div class="line"><span>Pago</span><b>Manual / LAB</b></div><div class="line"><span>Envío</span><b>Estándar</b></div>${button("Ver detalle", false)}</div><p class="hint">Sin cobro real ni despacho en laboratorio.</p>`) },
  ],
  UX10: [
    { step: 1, title: "Acceso", state: "AS-IS · pantalla propia", chrome: "browser", url: "/es/account", body: wf(`${bar("Mi cuenta", "title")}<div class="panel">${field("Correo electrónico")}${field("Contraseña")}${button("Entrar")}${button("Crear cuenta", false)}</div>`) },
    { step: 2, title: "Registro", state: "AS-IS · pantalla propia", chrome: "browser", url: "/es/account/register", body: wf(`${bar("Crear cuenta", "title")}<div class="panel">${field("Nombre")}${field("Correo electrónico")}${field("Contraseña")}${button("Registrarme")}${button("Ya tengo cuenta", false)}</div>`) },
  ],
}

const meta = {
  UX01: { title: "Portada corporativa", kind: "Wireflow AS-IS", summary: "De marca a tienda: portada y colección como pantallas separadas.", notes: ["La portada no mezcla catálogo completo con hero.", "La colección conserva filtros y tarjetas DEMO.", "El CTA lleva a la tienda; no simula compra."] },
  UX02: { title: "Catálogo, colecciones y ficha", kind: "Wireflow AS-IS", summary: "Catálogo y ficha son pantallas distintas; precio y stock mandan.", notes: ["Catálogo con filtros y seis tarjetas.", "Ficha con variante, cantidad y añadir.", "Precio DEMO; la autoridad es Medusa."] },
  UX03: { title: "Carrito: página, lateral y vacío", kind: "Wireflow AS-IS", summary: "Tres estados separados físicamente: página editable, lateral breve y vacío.", notes: ["La página edita líneas y cupón.", "El lateral sólo resume y vuelve a la página.", "El vacío ofrece explorar catálogo."] },
  UX04: { title: "Checkout invitado", kind: "Captura real", summary: "Tres pasos reales del checkout LAB, cada uno en su pantalla.", notes: ["Datos de contacto.", "Entrega y método de envío.", "Pago; no se presenta como cobro real."] },
  UX05: { title: "Cuenta y posventa", kind: "Wireflow AS-IS", summary: "Resumen de cuenta y detalle de pedido separados; el fallo de lectura se reconoce.", notes: ["Pedidos y direcciones en el resumen.", "El detalle no duplica el pedido.", "GET orders puede devolver 504: D19."] },
  UX06: { title: "Admin: producto y editorial", kind: "Wireflow AS-IS", summary: "Lista de productos y ficha editorial como pantallas independientes.", notes: ["La lista muestra estado de publicación.", "La ficha editorial no copia precio ni SKU.", "No hay captura actual de esta pantalla."] },
  UX07: { title: "Visual Manager", kind: "Captura real", summary: "Configuración, medio cargado y swap persistido; zoom/none no se presentan como persistidos.", notes: ["Configuración y preview.", "Medio cargado en el carril.", "Swap persistido; zoom/none quedan en borrador."] },
  UX08: { title: "Recuperación de acceso", kind: "Wireflow TO-BE", summary: "Solicitud y confirmación separadas; propuesta de diseño, no implementación.", notes: ["Solicitud por correo.", "Confirmación sin revelar si la cuenta existe.", "El envío de correo no está implementado."] },
  UX09: { title: "Pedido confirmado", kind: "Captura real + wireflow", summary: "Confirmación real del pedido LAB y siguiente paso documentado.", notes: ["Pedido LAB por $139.00.", "Sin cobro ni despacho.", "El detalle posterior depende de D19."] },
  UX10: { title: "Acceso y registro", kind: "Wireflow AS-IS", summary: "Acceso y registro en pantallas separadas; no se mezclan formularios.", notes: ["Acceso con correo y contraseña.", "Registro con nombre y correo.", "Cada pantalla tiene su propia acción."] },
}

const css = `
*{box-sizing:border-box}body{margin:0;background:#e8eef4;color:#182b3e;font:14px Arial,Helvetica,sans-serif}
.plate{width:1400px;margin:0 auto;background:#fff;padding:34px 38px 38px}
.eyebrow{font-size:11px;font-weight:700;letter-spacing:1.2px;color:#456177;text-transform:uppercase}
h1{font-size:30px;margin:8px 0 4px}p.lead{color:#4b6278;font-size:15px;margin:0 0 18px}
.badges{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 18px}
.badge{font-size:10px;font-weight:700;letter-spacing:.5px;padding:4px 8px;border-radius:999px;border:1px solid #9eb1c1;background:#edf1f4}
.badge.ok{background:#e7f4ed;border-color:#285f4c;color:#285f4c}.badge.warn{background:#fff3d9;border-color:#78510d;color:#78510d}
.path{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 20px}
.chip{background:#eaf3fc;border:1px solid #24598b;border-radius:5px;padding:6px 9px;font-weight:700;font-size:12px;color:#24598b}
.arrow{color:#42566a;font-weight:700}
.flow{display:grid;grid-template-columns:repeat(var(--cols),1fr);gap:18px;align-items:stretch}
.screen{border:1px solid #b9c8d5;border-radius:9px;background:#fff;overflow:hidden;display:flex;flex-direction:column;min-width:0}
.screen figcaption{display:flex;align-items:center;gap:8px;padding:9px 11px;background:#edf2f6;border-bottom:1px solid #cfdae4;font-size:12px}
.screen figcaption b{font-size:13px}.screen figcaption em{margin-left:auto;font-style:normal;font-size:10px;color:#4b6278}
.step{width:22px;height:22px;border-radius:50%;background:#183c5a;color:#fff;display:grid;place-items:center;font-size:11px;font-weight:700}
.chrome{display:flex;gap:8px;align-items:center;padding:6px 9px;background:#f7fafc;border-bottom:1px solid #dce5ec;font-size:10px;color:#587084}
.chrome.admin{background:#f3f0fa}.dots{letter-spacing:2px;color:#9eb1c1}.url{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wire{padding:12px;min-height:286px;display:flex;flex-direction:column;gap:9px;background:#fff}
.bar{border:1px dashed #9eb1c1;border-radius:5px;padding:10px;background:#f7fafc;font-size:11px;color:#42566a}
.bar.nav{background:#edf2f6;font-weight:700}.bar.hero{min-height:88px;background:#eaf3fc;border-color:#24598b;font-weight:700;display:flex;align-items:center}
.bar.title{font-size:18px;font-weight:700;color:#182b3e;border-style:solid;border-color:#cfdae4}.bar.crumb{font-size:10px}.bar.filters{background:#fff3d9;border-color:#78510d}
.split{display:grid;grid-template-columns:1fr 1fr;gap:9px;flex:1}.panel{border:1px solid #cfdae4;border-radius:6px;padding:10px;background:#fbfdfe;font-size:11px;min-width:0}
.panel.media{display:grid;place-items:center;background:#f3f6f8;color:#587084;min-height:150px;border-style:dashed}
.panel b{display:block;font-size:12px;margin-bottom:5px}.panel p{margin:4px 0;color:#4b6278}.price{font-size:16px;font-weight:700;color:#285f4c}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;flex:1}.tile{border:1px solid #cfdae4;border-radius:6px;padding:9px;background:#f7fafc;min-height:74px;display:flex;flex-direction:column;justify-content:flex-end;font-size:10px}.tile small{color:#587084}
.field{display:flex;flex-direction:column;gap:4px;margin:5px 0}.field label{font-size:10px;color:#4b6278}.field span{height:24px;border:1px solid #b9c8d5;border-radius:4px;background:#fff}
.button{border:1px solid #24598b;border-radius:5px;padding:8px 10px;text-align:center;font-size:11px;font-weight:700;color:#24598b;background:#fff;margin-top:6px}.button.primary{background:#24598b;color:#fff}
.row,.line{display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #e2e9ef;padding:5px 0;font-size:11px}
.hint{font-size:10px;color:#587084;margin:2px 0 0}
.drawer{border:1px solid #58427f;border-radius:7px;padding:12px;background:#f7f5fc;max-width:82%;align-self:flex-end}.empty{border:1px dashed #9eb1c1;border-radius:7px;padding:18px;text-align:center;background:#fbfdfe;margin:auto;width:100%}.empty b{font-size:15px}
.admin-split{display:grid;grid-template-columns:78px 1fr;gap:0;flex:1;border:1px solid #cfdae4;border-radius:6px;overflow:hidden}.side{background:#f3f0fa;border-right:1px solid #cfdae4;padding:10px 8px;font-size:10px;line-height:2;color:#58427f}
.capture{width:100%;height:300px;object-fit:contain;background:#f7fafc;display:block;padding:6px}
.notes{margin:22px 0 0;padding:14px 18px;list-style:none;background:#f7fafc;border:1px solid #dce5ec;border-radius:7px;color:#344b61;font-size:12px}
.notes li{margin:3px 0}.foot{margin-top:16px;font-size:10px;color:#587084;display:flex;gap:16px;flex-wrap:wrap}
`

function screenHtml(s) {
  const body = s.image
    ? `<img class="capture" src="${esc(s.image)}" alt="${esc(s.title)}">`
    : s.body
  return `<figure class="screen"><figcaption><span class="step">${s.step}</span><b>${esc(s.title)}</b><em>${esc(s.state)}</em></figcaption>${chrome(s.chrome, s.url)}${body}</figure>`
}

function plateHtml(id) {
  const m = meta[id]
  const list = screens[id]
  const pathChips = list.map((s) => `<span class="chip">${s.step} ${esc(s.title)}</span>`).join(`<span class="arrow">→</span>`)
  const notes = m.notes.map((n, i) => `<li><b>${i + 1}.</b> ${esc(n)}</li>`).join("")
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${id} · ${esc(m.title)} · JovyCandy 3.0</title><style>${css}</style></head><body><main class="plate">
  <p class="eyebrow">JOVYCANDY 3.0 / ${id} / ${esc(m.kind.toUpperCase())} / V3.1</p>
  <h1>${esc(m.title)}</h1><p class="lead">${esc(m.summary)}</p>
  <div class="badges"><span class="badge ${/TO-BE/.test(m.kind) ? "warn" : "ok"}">${esc(m.kind)}</span><span class="badge">pantallas independientes</span><span class="badge">anotaciones numeradas</span></div>
  <div class="path">${pathChips}</div>
  <section class="flow" style="--cols:${list.length}">${list.map(screenHtml).join("")}</section>
  <ol class="notes">${notes}</ol>
  <div class="foot"><span>Fuente: ${esc(id)}.html</span><span>Clasificación: ${esc(m.kind)}</span><span>Las capturas reales mandan sobre el wireframe.</span></div>
  </main></body></html>`
}

let written = 0
for (const id of Object.keys(meta)) {
  fs.writeFileSync(path.join(outDir, `${id}.html`), plateHtml(id), "utf8")
  written++
}
console.log(`${written} láminas UX escritas`)
