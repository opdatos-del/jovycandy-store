# Manuales técnicos y operativos

> **Actualización 2026-12-12:** operación Docker/WSL/LAN y recuperación en [OPERACION-DOCKER-WSL-LAN.md](../07-infraestructura-devops/OPERACION-DOCKER-WSL-LAN.md) y [VALIDACION-BACKUP-RESTORE.md](../07-infraestructura-devops/VALIDACION-BACKUP-RESTORE.md).

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** guía local; procesos futuros marcados
**Alcance:** desarrollo, Admin y soporte de laboratorio.
**Referencias:** [evidencias](../10-evidencias/INDICE-EVIDENCIAS.md), [configuración](../../02-CONFIGURACION-LOCAL.md), [QA](../08-pruebas-calidad/QA.md).
**Limitaciones:** no es un manual operativo aprobado de producción.
**Historial:** 1.0 — procedimientos base y enlaces.

1. **Instalación local.** Verificar `node -v`, `pnpm -v` y PostgreSQL. Instalar desde el lockfile con `pnpm install --frozen-lockfile`. Configurar desde `.env.example` en cada workspace; nunca copiar credenciales de históricos. Confirmar base y puertos antes de iniciar.
2. **Configuración.** Usar `development`, DB de laboratorio y orígenes exactos. Para una base nueva y autorizada, aplicar el procedimiento de [configuración local](../../02-CONFIGURACION-LOCAL.md). Para QA preferir el [launcher aislado](../../91-POSTGRES-INTEGRACION-AISLADO.md). Iniciar backend y storefront con los scripts de README. Comprobar `/health`, `/app` y `/es`.
3. **Arquitectura para desarrollo.** Leer [arquitectura](../03-arquitectura/ARQUITECTURA.md), ubicar página/handler en `apps/storefront`, API/workflow/módulo en `apps/backend`. Usar los límites native/extension y migraciones nuevas append-only. Verificar localmente antes de solicitar revisión.
4. **Administración Medusa.** Entrar en `/app` con identidad de laboratorio autorizada. Elegir menú nativo para comercio y menú Jovy para CMS. Si falta una acción, verificar permisos y registrar denegación; no elevar permisos para resolver un flujo.
5. **Contenido.** Abrir sección de [CMS](../../15-ARQUITECTURA-CMS.md), editar borrador, revisar assets, publicar con permiso y comparar el contenido público. Si la revalidación está habilitada, verificar su resultado; si falla, tratarlo como condición operativa independiente.
6. **Catálogo y alta.** En Productos, crear borrador, asociar variantes/presentaciones, moneda/precio y stock autorizado. Vincular canal Jovy, familia/editorial donde corresponde y comprobar visibilidad con una consulta de Store. Revisar [productos e inventario](../../66-INTEGRACION-PRODUCTOS-PRECIOS-INVENTARIO.md).
7. **Imágenes y animaciones.** Abrir ficha Admin → Presentación visual del catálogo → elegir familia/preset/efecto → cargar imagen por control dedicado → previa normal/hover → guardar → comprobar tarjeta y fallback. Revisar [banco visual](../04-diseno-ux-ui/UX-UI.md) y [procedimiento histórico detallado](../../74-PRODUCT-CARD-VISUAL-MANAGER.md).
8. **Usuarios, roles y permisos.** En Settings → Acceso, con un administrador autorizado, revisar roles → asignar mínimo acceso → comprobar con usuario DEMO lo permitido y la denegación. Consultar [matriz de roles](../../37-MATRIZ-ROLES-PERMISOS.md); registrar cambios.
9. **Pedidos LAB.** Buscar pedido en Orders, contrastar importe, estado de pago y líneas, revisar reserva y ejecutar únicamente acciones de negocio autorizadas en el entorno. Confirmar estado final y registrar excepciones. No tratar el envío ni el pago manual como reales.
10. **Pruebas.** Ejecutar scripts por workspace de [QA](../08-pruebas-calidad/QA.md), elegir una suite explícita por launcher, comparar salida con conteo y verificar limpieza. Los E2E base asumen servicios/fixtures propios; confirmar antes de arrancar.
11. **Mantenimiento e incidencias.** Identificar SHA y ambiente; preservar contexto sin PII. Reunir estado de health, métricas y trazas; en post-orden distinguir socket/latencia, espera SQL, pool y workflow antes de etiquetar deadlock. Correlacionar confirmación de pago en incidentes sin reintentar operaciones de escritura. Escalar según dominio y revalidar en laboratorio.
12. **Propuesta:** restauración, rollback productivo, conciliación externa y operación logística/fiscal requieren aceptación y ensayo documentado; seguir el [plan de staging](../07-infraestructura-devops/INFRAESTRUCTURA.md) solo tras autorización.
