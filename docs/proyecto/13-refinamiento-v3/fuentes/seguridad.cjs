const { canvas, group, node, noteBox, arrow, diamond, legend } = require("./lib.cjs")

const d09 = canvas({
  id: "D09", title: "Admin: identidad, permiso y recurso", state: "AS-IS · flujo de autorización",
  question: "¿Qué se comprueba antes de permitir una lectura o escritura administrativa?",
  note: "La visibilidad de un menú no autoriza. El backend evalúa actor, acción y recurso; las bandejas de contacto añaden alcance por tipo. El registro de auditoría es por dominio y no cubre necesariamente toda lectura.",
  width: 1320, height: 940,
  legendItems: [["front", "Entrada"], ["back", "Política"], ["ok", "Permitido"], ["bad", "Denegado"]],
  body: `${node({ id: "request", x: 60, y: 220, w: 210, h: 80, title: "Petición Admin", lines: ["/admin o /admin/jovy"], tone: "front", tag: "Entrada" })}
    ${node({ id: "session", x: 310, y: 220, w: 210, h: 80, title: "Sesión Medusa", lines: ["Actor user o api-key"], tone: "back", tag: "Identidad" })}
    ${node({ id: "policy", x: 560, y: 220, w: 220, h: 80, title: "Política Jovy", lines: ["rol · recurso · acción"], tone: "back", tag: "Autorización" })}
    ${diamond({ id: "allowed", x: 830, y: 210, w: 190, h: 100, title: "¿Permiso concedido?", tone: "pending" })}
    ${node({ id: "allow", x: 1070, y: 205, w: 200, h: 82, title: "Ejecutar operación", lines: ["comercio o CMS"], tone: "ok", tag: "Permitido" })}
    ${node({ id: "deny", x: 1070, y: 350, w: 200, h: 82, title: "Denegar", lines: ["error controlado"], tone: "bad", tag: "Denegado" })}
    ${node({ id: "audit", x: 1070, y: 500, w: 200, h: 82, title: "Auditoría de dominio", lines: ["según el módulo"], tone: "data", tag: "Registro" })}
    ${node({ id: "inbox", x: 310, y: 420, w: 470, h: 92, title: "Caso especial: contactos", lines: ["Acci\u00f3n + bandeja", "Nacional \u00b7 internacional \u00b7 cat\u00e1logo \u00b7 atenci\u00f3n"], tone: "back", tag: "Alcance" })}
    ${noteBox(60, 420, 210, 140, "L\u00edmites", ["Superadmin no se infiere.", "El men\u00fa no autoriza.", "No toda consulta audita."], "neutral")}
    ${noteBox(830, 690, 200, 90, "Cierre", ["Permitir s\u00f3lo lo autorizado.", "Auditar cuando el dominio lo soporte."], "neutral")}
    ${arrow([[270, 260], [310, 260]], "sesión", { tone: "front" })}
    ${arrow([[520, 260], [560, 260]], "actor", { tone: "back" })}
    ${arrow([[780, 260], [830, 260]], "evalúa", { tone: "back" })}
    ${arrow([[1020, 245], [1070, 245]], "sí", { tone: "ok" })}
    ${arrow([[1020, 280], [1045, 280], [1045, 390], [1070, 390]], "no", { tone: "bad", labelAt: [1032, 328] })}
    ${arrow([[1170, 287], [1170, 350]], "", { tone: "back" })}
    ${arrow([[1170, 432], [1170, 500]], "audita", { tone: "data" })}
    ${arrow([[780, 465], [830, 300]], "bandeja", { tone: "back" })}`,
})

const d12 = canvas({
  id: "D12", title: "Fronteras de confianza y controles de entrada", state: "AS-IS · mapa de zonas",
  question: "¿Qué cruza cada frontera y qué control se aplica antes de llegar a los datos?",
  note: "CORS, cookies y TLS deben revalidarse en el proxy real. Un 504 no demuestra autorización ni denegación. El File Module recibe escrituras por carriles administrativos, no directamente desde el navegador.",
  width: 1320, height: 850,
  legendItems: [["front", "Borde"], ["back", "Medusa"], ["data", "Datos"], ["pending", "Control por verificar"]],
  body: `${group({ x: 40, y: 180, w: 300, h: 520, title: "INTERNET · NO CONFIBLE", tone: "front" })}
    ${node({ id: "buyer", x: 65, y: 220, w: 250, h: 85, title: "Comprador", lines: ["Catálogo y cuenta"], tone: "front", tag: "Actor" })}
    ${node({ id: "staff", x: 65, y: 345, w: 250, h: 85, title: "Operador", lines: ["Admin /app"], tone: "neutral", tag: "Actor" })}
    ${noteBox(65, 470, 250, 140, "Controles de borde", ["HTTPS en staging; loopback HTTP en demo.", "CORS exacto y cookies HttpOnly.", "No se asume confianza por red local."], "pending")}
    ${group({ x: 380, y: 180, w: 320, h: 520, title: "BORDE NEXT · BFF", tone: "front" })}
    ${node({ id: "bff", x: 405, y: 220, w: 270, h: 85, title: "Route Handlers", lines: ["Origen, esquema y validación"], tone: "front", tag: "Aplicación" })}
    ${node({ id: "session", x: 405, y: 345, w: 270, h: 85, title: "Sesión y cookies", lines: ["Token y carrito firmado"], tone: "data", tag: "Datos" })}
    ${noteBox(405, 470, 270, 140, "Límite", ["El BFF no decide la propiedad del pedido; la Store API la verifica."], "neutral")}
    ${group({ x: 740, y: 180, w: 300, h: 520, title: "MEDUSA · APLICACIÓN", tone: "back" })}
    ${node({ id: "store", x: 765, y: 220, w: 250, h: 85, title: "Store API", lines: ["Canal, propiedad y disponibilidad"], tone: "back", tag: "API" })}
    ${node({ id: "admin", x: 765, y: 345, w: 250, h: 85, title: "Admin API", lines: ["Sesión y RBAC Jovy"], tone: "back", tag: "API" })}
    ${node({ id: "policy", x: 765, y: 470, w: 250, h: 85, title: "Política y auditoría", lines: ["Recurso, acción y bandeja"], tone: "back", tag: "Aplicación" })}
    ${group({ x: 1080, y: 180, w: 200, h: 520, title: "DATOS", tone: "data" })}
    ${node({ id: "pg", x: 1105, y: 220, w: 150, h: 95, title: "PostgreSQL", lines: ["Datos de negocio"], tone: "data", tag: "Datos" })}
    ${node({ id: "file", x: 1105, y: 365, w: 150, h: 95, title: "File Module", lines: ["Medios"], tone: "data", tag: "Datos" })}
    ${arrow([[315, 262], [405, 262]], "HTTPS", { tone: "front" })}
    ${arrow([[315, 387], [765, 387]], "HTTPS · Admin", { tone: "back" })}
    ${arrow([[540, 305], [540, 345]], "cookie", { tone: "data" })}
    ${arrow([[675, 262], [765, 262]], "REST", { tone: "back" })}
    ${arrow([[540, 430], [765, 430], [765, 345]], "token", { tone: "back" })}
    ${arrow([[1015, 387], [1015, 512], [1015, 512]], "RBAC", { tone: "back" })}
    ${arrow([[1015, 555], [1105, 555]], "SQL / file API", { tone: "data" })}
    ${arrow([[1015, 262], [1105, 262]], "SQL", { tone: "data" })}`,
})

module.exports = [
  { id: "D09", group: "seguridad", title: "Autorización administrativa", svg: d09 },
  { id: "D12", group: "seguridad", title: "Fronteras de confianza", svg: d12 },
]
