# Requerimientos y trazabilidad B2C

**Versión:** 1.1 · **Fecha:** 2026-12-12 · **Estado:** línea base propuesta, incrementada con el corte `cf44962`
**Alcance:** capacidades actuales y prerrequisitos futuros B2C.
**Referencias:** [casos funcionales](../05-documentacion-funcional/FUNCIONAL.md), [QA](../08-pruebas-calidad/QA.md), [evidencias](../10-evidencias/INDICE-EVIDENCIAS.md).
**Limitaciones:** criterios propuestos salvo controles observados y mandato de alcance; no representan aprobación de negocio.
**Historial:** 1.0 — matriz inicial. · 1.1 — pedido invitado, correo transaccional, identidad de cliente, familia obligatoria, autorización Admin por roles y política responsive.

| ID | Requerimiento y aceptación verificable | Tarea | Caso | Evidencia y nivel |
|---|---|---|---|---|
| RF-001 | Editar y publicar contenido; borrador invisible y contenido publicado visible en sitio | F03-T01 | CP-001 | EV-003 / código y pruebas CI; [EV-014](../12-revision-visual/fichas/EV-014.html) acredita acceso al dashboard, no publicación |
| RF-002 | Navegar portada, catálogo, colección y ficha en móvil y escritorio; enlaces e idioma coherentes | F05-T01 | CP-002 | EV-003, EV-009, EV-010; evidencia parcial |
| RF-003 | Mostrar productos, variantes, precio y disponibilidad válidos del canal Jovy | F06-T01 | CP-003 | EV-003, EV-004, EV-011 |
| RF-004 | Aplicar visual de producto, herencia familiar y fallback seguro; respetar movimiento reducido | F06-T02 | CP-004 | EV-003; [EV-015](../12-revision-visual/fichas/EV-015.html) y [EV-016](../12-revision-visual/fichas/EV-016.html) acreditan configuración, carga, swap persistido y layered; cobertura parcial |
| RF-005 | Mantener carrito válido para invitado/cliente; líneas, promociones y pedido sin alterar canal | F07-T01 | CP-005 | EV-004, EV-005 |
| RF-006 | Completar checkout y retornar pedido coherente; cubrir total cero y pago LAB | F07-T01 | CP-005 | EV-004, EV-005, EV-012 y [EV-017](../12-revision-visual/fichas/EV-017.html), compra de invitado sin cobro |
| RF-007 | Gestionar direcciones, listas, avisos, preferencias, pedidos y eliminación; impedir acceso cruzado | F07-T02 | CP-006 | EV-005; aceptación integral pendiente |
| RF-008 | Operar inventario, reservas, promociones y ciclo del pedido con stock consistente | F08-T01 | CP-007 | EV-003, EV-004; LAB |
| RF-009 | Confirmar pago externo a partir de estado autorizado, con 3DS, rechazo y recuperación | F09-T01 | CP-008 | EV-005; diferido |
| RF-010 | Calcular y rastrear envío según política autorizada y definir emisión/cancelación fiscal cuando aplique | F09-T02 | CP-009 | EV-003; sin validación externa |
| RNF-001 | Aplicar RBAC server-side y separar permisos de lectura, escritura y administración | F04-T01 | CP-010 | EV-003, EV-004; EV-013 documenta sólo acceso visual |
| RNF-002 | Aplicar límites, validación y protección de sesiones/PII; publicar evidencia sin datos sensibles | F04-T02 | CP-010 | EV-002, EV-003; cobertura parcial |
| RNF-003 | Repetir dos campañas efímeras independientes 14/14, sin skips nuevos ni timeouts alterados | F11-T01 | CP-011 | EV-005; gate abierto |
| RNF-004 | Desplegar solo con autorización, paridad de configuración, TLS, métricas y restore/rollback ensayados | F10-T01, F10-T02 | CP-012 | EV-003; sin staging |
| RNF-005 | Validar teclado, foco, viewport y rendimiento contra umbrales por aprobar | F11-T02 | CP-013 | EV-003; cobertura incompleta |
| RNF-006 | Escanear secretos y dependencias por SHA; justificar visibilidad y excepciones | F04-T02 | CP-014 | EV-002, EV-004, EV-006 |
| RF-011 | Solicitar pedido como invitado y consultarlo mediante enlace/token propio (90 días) con proyección pública sin PII; 404 real ante enlace inválido | F07-T02 | CP-005 | `ACCESO-PEDIDOS-INVITADOS.md`, D34; capturas `pedido-invitado-1440.png` y `pedido-recuperar-1440.png` |
| RF-012 | Enviar correo transaccional con transporte SMTP o Resend, plantillas saneadas y deduplicación; sin proveedor configurado no hay envío | F07-T02 | CP-005, CP-006 | `CORREOS-TRANSACCIONALES.md`, D35; plantillas renderizadas y capturas de laboratorio; entrega real no demostrada |
| RF-013 | Registrar y verificar identidad del cliente; verificación, cookie pendiente, restablecimiento y backfill | F07-T02 | CP-006 | `CICLO-IDENTIDAD-CLIENTE.md`, D36 |
| RF-014 | Exigir familia en alta y edición de producto, con vínculo y compensación del workflow | F06-T01 | CP-003 | `MODELO-COMERCIAL-PRODUCTO.md`, D38 |
| RNF-007 | Autorizar Admin server-side por roles y permisos efectivos; la navegación filtrada no es frontera de seguridad | F04-T01 | CP-010 | `GESTION-ACCESOS-ADMIN.md`, D37; capturas accesos/welcome; usuario restringido nuevo pendiente |
| RNF-008 | Sostener storefront 320–1920 px y Admin desktop-first según la matriz responsive | F11-T02 | CP-013 | `POLITICA-RESPONSIVE.md`; revisión manual a 1440/390; suite E2E responsive y smoke físico pendientes |
