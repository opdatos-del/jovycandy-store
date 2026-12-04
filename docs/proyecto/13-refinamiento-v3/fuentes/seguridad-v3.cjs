const { canvas, group, node, noteBox, arrow, legend } = require("./lib.cjs")

const d12 = canvas({
  id: "D12", title: "Fronteras de confianza y controles de entrada", state: "AS-IS · mapa de zonas",
  question: "¿Qué cruza cada frontera y qué control se aplica antes de llegar a los datos?",
  note: "CORS, cookies y TLS deben revalidarse en el proxy real. Un 504 no demuestra autorización ni denegación. El File Module recibe escrituras por carriles administrativos, no directamente desde el navegador.",
  width: 1320, height: 900,
  legendItems: [["front", "Borde"], ["back", "Medusa"], ["data", "Datos"], ["pending", "Control por verificar"]],
  body: `${group({ x: 40, y: 180, w: 1240, h: 125, title: "INTERNET · ENTRADA NO CONFIABLE", tone: "front" })}
    ${node({ id: "buyer", x: 70, y: 210, w: 230, h: 80, title: "Comprador", lines: ["Catálogo, carrito y cuenta"], tone: "front", tag: "Actor" })}
    ${node({ id: "staff", x: 940, y: 210, w: 260, h: 80, title: "Operación Jovy", lines: ["Admin en /app"], tone: "neutral", tag: "Actor" })}
    ${noteBox(360, 205, 520, 85, "Frontera de entrada", ["HTTPS en staging; HTTP loopback en demo local.", "CORS exacto, cookies HttpOnly y validación de origen."], "pending")}
    ${group({ x: 40, y: 340, w: 400, h: 380, title: "BORDE NEXT · BFF", tone: "front" })}
    ${node({ id: "bff", x: 65, y: 380, w: 350, h: 85, title: "Route Handlers", lines: ["Origen, esquema y errores"], tone: "front", tag: "Aplicación" })}
    ${node({ id: "session", x: 65, y: 510, w: 350, h: 85, title: "Sesión y cookies", lines: ["Token y carrito firmado"], tone: "data", tag: "Datos" })}
    ${noteBox(65, 625, 350, 70, "Límite del BFF", ["No decide la propiedad de un pedido; la Store API la verifica."], "neutral")}
    ${group({ x: 470, y: 340, w: 430, h: 380, title: "MEDUSA · APLICACIÓN", tone: "back" })}
    ${node({ id: "store", x: 495, y: 380, w: 380, h: 85, title: "Store API", lines: ["Canal, propiedad y disponibilidad"], tone: "back", tag: "API" })}
    ${node({ id: "admin", x: 495, y: 500, w: 380, h: 85, title: "Admin API", lines: ["Sesión y RBAC Jovy"], tone: "back", tag: "API" })}
    ${node({ id: "policy", x: 495, y: 620, w: 380, h: 70, title: "Política y auditoría", lines: ["recurso · acción · bandeja"], tone: "back", tag: "Aplicación" })}
    ${group({ x: 930, y: 340, w: 350, h: 380, title: "DATOS", tone: "data" })}
    ${node({ id: "pg", x: 955, y: 380, w: 300, h: 100, title: "PostgreSQL", lines: ["Datos de negocio", "acceso sólo desde Medusa"], tone: "data", tag: "Datos" })}
    ${node({ id: "file", x: 955, y: 530, w: 300, h: 100, title: "File Module", lines: ["Medios y URLs", "proveedor local / S3"], tone: "data", tag: "Datos" })}
    ${arrow([[185, 290], [185, 380]], "HTTPS", { tone: "front" })}
    ${arrow([[1070, 290], [1070, 315], [780, 315], [780, 340]], "HTTPS /app", { tone: "back", labelAt: [930, 305] })}
    ${arrow([[415, 422], [495, 422]], "REST", { tone: "back" })}
    ${arrow([[220, 465], [220, 510]], "cookie", { tone: "data" })}
    ${arrow([[275, 440], [275, 510]], "token", { tone: "back" })}
    ${arrow([[685, 465], [685, 500]], "RBAC", { tone: "back" })}
    ${arrow([[685, 585], [685, 620]], "consulta", { tone: "back" })}
    ${arrow([[780, 380], [900, 380], [900, 430], [955, 430]], "SQL", { tone: "data", labelAt: [850, 370] })}
    ${arrow([[875, 542], [900, 542], [900, 580], [955, 580]], "upload", { tone: "data", labelAt: [905, 562] })}`,
})

module.exports = [{ id: "D12", group: "seguridad", title: "Fronteras de confianza", svg: d12 }]
