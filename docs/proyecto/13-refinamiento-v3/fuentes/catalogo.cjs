const diagrams = [
  { id: "D02", n: "Contenedores", group: "Arquitectura", file: "diagramas/arquitectura/D02.svg", state: "AS-IS · C4", task: "F02-T01", doc: "../03-arquitectura/ARQUITECTURA.md", source: "fuentes/arquitectura.cjs", note: "Store y Admin son interfaces del mismo proceso Medusa; PostgreSQL compartido." },
  { id: "D03", n: "Medusa interna", group: "Arquitectura", version: "V3", file: "diagramas/arquitectura/D03.svg", state: "AS-IS · componentes", task: "F02-T01", doc: "../03-arquitectura/ARQUITECTURA.md", source: "fuentes/arquitectura.cjs", note: "Separa la petición síncrona del trabajo diferido y sus límites." },
  { id: "D05", n: "Storefront y BFF", group: "Arquitectura", file: "diagramas/arquitectura/D05.svg", state: "AS-IS · componentes", task: "F05-T01", doc: "../03-arquitectura/ARQUITECTURA.md", source: "fuentes/storefront.cjs", note: "Páginas, BFF, adaptadores y cookies; sin acceso directo a PostgreSQL." },
  { id: "D09", n: "Autorización Admin", group: "Seguridad", file: "diagramas/seguridad/D09.svg", state: "AS-IS · decisión", task: "F04-T01", doc: "../06-seguridad/SEGURIDAD.md", source: "fuentes/seguridad.cjs", note: "Sesión, política, recurso y bandeja; el menú no autoriza." },
  { id: "D12", n: "Fronteras de confianza", group: "Seguridad", file: "diagramas/seguridad/D12.svg", state: "AS-IS · zonas", task: "F04-T02", doc: "../06-seguridad/SEGURIDAD.md", source: "fuentes/seguridad-v3.cjs", note: "Internet, BFF, Medusa y datos; controles que deben revalidarse en proxy." },
  { id: "D07", n: "Claves y vínculos Jovy", group: "Datos", file: "diagramas/datos/D07.svg", state: "AS-IS · ER", task: "F06-T01", doc: "../03-arquitectura/ARQUITECTURA.md", source: "fuentes/datos.cjs", note: "FK física de ítem-lista, Module Links y referencias por ID." },
  { id: "D29", n: "Editorial y catálogo", group: "Datos", file: "diagramas/datos/D29.svg", state: "AS-IS · dominios", task: "F03-T01", doc: "../03-arquitectura/ARQUITECTURA.md", source: "fuentes/datos.cjs", note: "Familia, ficha editorial, producto nativo y File Module." },
  { id: "D10", n: "Ambientes y evidencia", group: "Infraestructura", file: "diagramas/infraestructura/D10.svg", state: "AS-IS / TO-BE · matriz", task: "F10-T01", doc: "../07-infraestructura-devops/INFRAESTRUCTURA.md", source: "fuentes/infraestructura.cjs", note: "Dev, LAB, Docker local, CI, staging y producción con distinto nivel de prueba." },
  { id: "D11", n: "CI y gates", group: "Infraestructura", file: "diagramas/infraestructura/D11.svg", state: "CI / staging preparado", task: "F11-T02", doc: "../08-pruebas-calidad/RESULTADOS.md", source: "fuentes/infraestructura.cjs", note: "Cinco jobs, build→static, gates humanos, staging manual en main." },
  { id: "D32", n: "Docker para presentación", group: "Infraestructura", file: "diagramas/infraestructura/D32.svg", state: "VALIDADO DEMO", task: "F10-T01", doc: "../07-infraestructura-devops/INFRAESTRUCTURA.md", source: "fuentes/infraestructura-local.cjs", note: "Compose raíz, loopback, worker shared, salud y one-shot; no es staging." },
  { id: "D33", n: "Staging preparado", group: "Infraestructura", file: "diagramas/infraestructura/D33.svg", state: "TO-BE · no desplegado", task: "F10-T01", doc: "../07-infraestructura-devops/INFRAESTRUCTURA.md", source: "fuentes/infraestructura-local.cjs", note: "Caddy, rutas /api/medusa, TLS interno, Redis y GHCR; sin deploy remoto." },
  { id: "D16", n: "Visual Manager: arquitectura", group: "Procesos", file: "diagramas/procesos/D16.svg", state: "AS-IS · flujo de datos", task: "F06-T02", doc: "../04-diseno-ux-ui/UX-UI.md", source: "fuentes/procesos.cjs", note: "Admin, metadata, File Module, Store API, resolver y tarjeta." },
  { id: "D16A", n: "Visual Manager: resolución", group: "Procesos", file: "diagramas/procesos/D16A.svg", state: "AS-IS · algoritmo", task: "F06-T02", doc: "../04-diseno-ux-ui/UX-UI.md", source: "fuentes/procesos.cjs", note: "Cuatro modos, fallback de resolución y fallback de carga distintos." },
  { id: "D17", n: "Compra B2C", group: "Procesos", file: "diagramas/procesos/D17.svg", state: "AS-IS · flujo LAB", task: "F07-T01", doc: "../05-documentacion-funcional/FUNCIONAL.md", source: "fuentes/procesos-compras.cjs", note: "Producto, carrito, dirección, envío, pago, completion y duplicados." },
  { id: "D19", n: "Incidencia 504 post-orden", group: "Procesos", file: "diagramas/procesos/D19.svg", state: "FALLO OBSERVADO", task: "F11-T01", doc: "../08-pruebas-calidad/RESULTADOS.md", source: "fuentes/procesos.cjs", note: "Secuencia observada y panel de hechos/faltantes/cierre; sin causa demostrada." },
  { id: "D22", n: "Stripe sandbox", group: "Procesos", file: "diagramas/procesos/D22.svg", state: "TO-BE / histórico", task: "F09-T01", doc: "../../97-MATRIZ-STRIPE-CHECKOUT-CUENTA.md", source: "fuentes/procesos.cjs", note: "Autorización, rechazo, 3DS, incierto, duplicado y conciliación." },
  { id: "D26", n: "Fases y gates", group: "Planificación", file: "diagramas/planificacion/D26.svg", state: "PROPUESTA", task: "F01-T02", doc: "../01-gestion/FASES-Y-TAREAS.md", source: "fuentes/planificacion.cjs", note: "Dependencias de alto nivel; no inventa fechas ni capacidad." },
]
const retained = [
  { id: "D14", n: "Publicación CMS", group: "Procesos", file: "../12-revision-visual/svg/D14.svg", state: "V2 conservado · secuencia", task: "F03-T01", doc: "../05-documentacion-funcional/FUNCIONAL.md", source: "../12-revision-visual/diagramas.cjs", note: "Secuencia de publicación y revalidación condicionada." },
  { id: "D27", n: "Evolución histórica", group: "Arquitectura", file: "../12-revision-visual/svg/D27.svg", state: "V2 conservado · histórico", task: "F01-T01", doc: "../11-seguimiento/AUDITORIA.md", source: "../12-revision-visual/diagramas.cjs", note: "Referencias históricas sin dependencia de runtime." },
  { id: "D28", n: "Propiedad de datos", group: "Datos", file: "../12-revision-visual/svg/D28.svg", state: "V2 conservado · matriz", task: "F02-T01", doc: "../03-arquitectura/ARQUITECTURA.md", source: "../12-revision-visual/diagramas.cjs", note: "Módulos Jovy y autoridades de datos." },
  { id: "D25", n: "Gantt relativo", group: "Planificación", file: "../03-arquitectura/svg/diagramas-renderizados-25.svg", state: "Referencia conservada", task: "F01-T02", doc: "../01-gestion/CRONOGRAMA.md", source: "../03-arquitectura/DIAGRAMAS.md", note: "Ventana relativa; no es calendario comprometido." },
]
const ux = [
  ["UX01", "Portada corporativa", "Storefront", "F05-T01"],
  ["UX02", "Catálogo y ficha", "Storefront", "F06-T01"],
  ["UX03", "Carrito y estado vacío", "Storefront", "F07-T01"],
  ["UX04", "Checkout invitado", "Storefront", "F07-T01"],
  ["UX05", "Cuenta y posventa", "Storefront", "F07-T02"],
  ["UX08", "Recuperación TO-BE", "Storefront", "F07-T02"],
  ["UX09", "Pedido confirmado", "Storefront", "F07-T01"],
  ["UX10", "Acceso y registro", "Storefront", "F07-T02"],
  ["UX06", "Producto y editorial", "Medusa Admin", "F03-T01"],
  ["UX07", "Visual Manager", "Medusa Admin", "F06-T02"],
].map(([id, n, group, task]) => ({
  id, n, group, task,
  image: `mockups/${id}.png`,
  doc: group === "Storefront" ? "../04-diseno-ux-ui/UX-UI.md" : "../04-diseno-ux-ui/UX-UI.md",
  source: "../12-revision-visual/fichas/" + id + ".html",
  state: id === "UX08" ? "TO-BE · wireframe" : "Wireframe AS-IS · referencia",
  note: "Representación estructural; no es captura de implementación. La evidencia ejecutada manda."
}))
const evidence = [
  ["EV-014", "Dashboard autenticado", "capturas/admin-dashboard.png", "F03-T01", "RF-001"],
  ["EV-015", "Configuración y persistencia", "capturas/admin-visual.png", "F06-T02", "RF-004"],
  ["EV-015", "Medio cargado", "capturas/admin-medio-cargado.png", "F06-T02", "RF-004"],
  ["EV-015", "Swap persistido", "capturas/admin-swap-persistido.png", "F06-T02", "RF-004"],
  ["EV-016", "Rings reposo", "capturas/layered-reposo.png", "F06-T02", "RF-004"],
  ["EV-016", "Rings hover", "capturas/layered-hover.png", "F06-T02", "RF-004"],
  ["EV-016", "Rings móvil", "capturas/rings-390-reposo.png", "F06-T02", "RF-004"],
  ["EV-017", "Checkout datos", "capturas/checkout-datos.png", "F07-T01", "RF-006"],
  ["EV-017", "Checkout envío", "capturas/checkout-envio.png", "F07-T01", "RF-006"],
  ["EV-017", "Checkout pago", "capturas/checkout-pago.png", "F07-T01", "RF-006"],
  ["EV-017", "Pedido LAB", "capturas/checkout-confirmacion.png", "F07-T01", "RF-006"],
].map(([id, n, file, task, req]) => ({
  id, n, file: "../12-revision-visual/" + file, task, req,
  doc: "../12-revision-visual/fichas/" + id + ".html",
  note: "Captura real de laboratorio; datos DEMO y campos sensibles enmascarados."
}))

module.exports = { diagrams, retained, ux, evidence }
