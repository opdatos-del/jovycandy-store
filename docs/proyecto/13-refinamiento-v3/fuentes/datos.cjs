const { canvas, group, node, entity, noteBox, arrow, legend } = require("./lib.cjs")

const d07 = canvas({
  id: "D07", title: "Datos Jovy: claves físicas y vínculos lógicos", state: "AS-IS · ER verificado",
  question: "¿Qué relaciones impone PostgreSQL y cuáles solo son enlaces o referencias por ID?",
  note: "Linea continua: FK verificada. Linea discontinua: Module Link o referencia por ID. No se dibuja una FK inexistente.",
  width: 1320, height: 900,
  legendItems: [["data", "Entidad"], ["pending", "Referencia lógica"]],
  body: `${entity({ id: "family", x: 60, y: 210, w: 300, title: "jovy_product_family", fields: [["id", "PK"], ["slug", "UK"], ["card_preset", "nullable"], ["active"]], note: "Taxonomía editorial; no guarda SKU, precio ni stock." })}
    ${entity({ id: "product", x: 430, y: 210, w: 300, title: "product · Medusa", fields: [["id", "PK"], ["handle", "UK"], ["family_id", "lógico"], ["variants", "1..N"]], note: "Módulo Product nativo." })}
    ${entity({ id: "assignment", x: 800, y: 210, w: 300, title: "jovy_authz_assignment", fields: [["id", "PK"], ["user_id", "texto"], ["role_id", "texto"], ["user_id + role_id", "UK"]], note: "Usuario y rol nativos se referencian por ID." })}
    ${entity({ id: "wishlist", x: 60, y: 420, w: 300, title: "jovy_wishlist", fields: [["id", "PK"], ["customer_id", "texto"], ["created_at"], ["items", "0..N"]], note: "Propiedad: jovy-customer-space." })}
    ${entity({ id: "item", x: 430, y: 420, w: 300, title: "jovy_wishlist_item", fields: [["id", "PK"], ["wishlist_id", "FK"], ["product_variant_id", "lógico"], ["wishlist_id + variant_id", "UK"]], note: "FK real: jovy_wishlist_item.wishlist_id → jovy_wishlist.id." })}
    ${entity({ id: "variant", x: 800, y: 420, w: 300, title: "product_variant · Medusa", fields: [["id", "PK"], ["product_id", "FK nativa"], ["sku", "opcional"], ["prices", "1..N"]], note: "El ítem de lista no tiene FK física a la variante." })}
    ${entity({ id: "notice", x: 60, y: 630, w: 300, title: "jovy_customer_notice", fields: [["id", "PK"], ["customer_id", "texto"], ["order_id", "nullable"], ["event_key", "UK"]], note: "Aviso persistido fuera del workflow." })}
    ${entity({ id: "order", x: 430, y: 630, w: 300, title: "order · Medusa", fields: [["id", "PK"], ["customer_id", "FK nativa"], ["display_id", "secuencia"], ["items", "1..N"]], note: "El aviso referencia el pedido por ID; no hay FK." })}
    ${node({ id: "ids", x: 1120, y: 210, w: 150, h: 120, title: "IDs nativos", lines: ["user_id", "role_id", "sin FK local"], tone: "pending", tag: "Referencia", dashed: true })}
    ${noteBox(800, 630, 300, 110, "Lectura de cardinalidad", ["1 familia → 0..N productos.", "1 lista → 0..N ítems.", "1 ítem → 0..1 variante lógica.", "Un aviso → 0..1 pedido lógico."], "neutral", "note-cardinality")}
    ${arrow([[360, 270], [430, 270]], "Module Link", { dashed: true, tone: "pending", labelAt: [395, 195] })}
    ${arrow([[360, 480], [430, 480]], "1 → 0..N", { tone: "data" })}
    ${arrow([[730, 480], [800, 480]], "Module Link", { dashed: true, tone: "pending", labelAt: [765, 405] })}
    ${arrow([[360, 690], [430, 690]], "order_id", { dashed: true, tone: "pending", labelAt: [395, 615] })}
    ${arrow([[1100, 270], [1120, 270]], "", { dashed: true, tone: "pending" })}`,
})

const d29 = canvas({
  id: "D29", title: "Familia, ficha editorial y catálogo comercial", state: "AS-IS · autoridades por dominio",
  question: "¿Cómo se enlaza la editorial sin duplicar precio, stock ni variantes?",
  note: "El producto nativo sigue siendo la autoridad comercial. La ficha editorial y la familia añaden contenido, orden y preset; el File Module conserva medios por URL.",
  width: 1320, height: 880,
  legendItems: [["data", "Entidad / módulo"], ["pending", "Link o referencia"]],
  body: `${entity({ id: "family", x: 60, y: 205, w: 300, title: "jovy_product_family", fields: [["id", "PK"], ["slug", "UK"], ["name"], ["card_preset", "nullable"], ["active"]], note: "La familia puede heredar preset visual." })}
    ${entity({ id: "product", x: 430, y: 205, w: 300, title: "product · Medusa", fields: [["id", "PK"], ["handle", "UK"], ["variants", "0..N"], ["prices", "por variante"]], note: "Autoridad de precio y disponibilidad." })}
    ${entity({ id: "editorial", x: 800, y: 205, w: 300, title: "jovy_product_editorial", fields: [["id", "PK"], ["product_id", "UK"], ["editorial_status"], ["commercial_mode", "nullable"]], note: "0..1 ficha por producto; no copia título ni SKU." })}
    ${entity({ id: "hero", x: 60, y: 430, w: 300, title: "jovy_hero_item", fields: [["id", "PK"], ["status"], ["enabled"], ["media_file_id", "nullable"], ["cta_url", "nullable"]], note: "Módulo Marketing; no es un producto." })}
    ${entity({ id: "file", x: 430, y: 430, w: 300, title: "File Module", fields: [["URL", "archivo"], ["provider", "local / S3"], ["bucket", "si S3"]], note: "Almacén de medios; la referencia es por ID o URL." })}
    ${node({ id: "storeapi", x: 800, y: 430, w: 300, h: 105, title: "Store API Jovy", lines: ["Proyecta ficha y familia publicadas", "No muta el catálogo comercial"], tone: "back", tag: "Aplicación" })}
    ${node({ id: "storefront", x: 800, y: 590, w: 300, h: 82, title: "Ficha del storefront", lines: ["Título editorial y visual", "Precio y stock desde Medusa"], tone: "front", tag: "Interfaz" })}
    ${noteBox(60, 610, 660, 110, "Diferencia de autoridad", ["Familia: taxonomia y preset. Ficha: estado editorial.", "Producto: identidad comercial, variantes, precio e inventario.", "Medusa conserva los medios; el storefront solo los presenta."], "neutral", "note-authority")}
    ${arrow([[360, 255], [430, 255]], "Module Link", { dashed: true, tone: "pending", labelAt: [395, 190] })}
    ${arrow([[730, 255], [800, 255]], "product_id UK", { dashed: true, tone: "pending", labelAt: [765, 190] })}
    ${arrow([[650, 361], [650, 400], [770, 400], [770, 470], [800, 470]], "proyecta", { tone: "back", labelAt: [700, 392] })}
    ${arrow([[360, 480], [430, 480]], "media_file_id", { dashed: true, tone: "pending", labelAt: [395, 415] })}
    ${arrow([[950, 535], [950, 590]], "REST", { tone: "back" })}`,
})

module.exports = [
  { id: "D07", group: "datos", title: "Claves y vínculos Jovy", svg: d07 },
  { id: "D29", group: "datos", title: "Editorial y catálogo", svg: d29 },
]
