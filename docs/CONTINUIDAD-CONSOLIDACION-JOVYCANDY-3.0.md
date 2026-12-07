# Continuidad de consolidación JovyCandy 3.0

**Corte:** 2026-12-05. **Rama/SHA base:** `dev`,
`86b403f2ab04b8eba42b59f6781b6a0fd69a1e90`.
**Dictamen:** NO-GO comercial. Evidencia recogida en laboratorio local; sin
despliegue ni validación de staging. Estado de publicación/CI: comprobar en
GitHub para el SHA candidato, no inferir de este expediente.

Este expediente registra únicamente novedades de la sesión; consultar
[baseline](109-CIERRE-RELEASE-ECOMMERCE-CORE-DEV.md),
[seguridad](proyecto/06-seguridad/SEGURIDAD.md),
[Stripe](96-PAGOS-SANDBOX-REQUISITOS-Y-CONTRATO.md),
[decisiones comerciales](88-DECISIONES-COMERCIALES-PENDIENTES.md)
y [Docker local](110-DOCKER-PRESENTACION-LOCAL.md) para contratos y contexto.

| Prioridad | Frente | Estado | Evidencia / siguiente paso |
| --- | --- | --- | --- |
| P0 | Lectura de pedidos postcompra y recompra | VALIDADO (local) | Las primeras seis campañas fallaron en distintos endpoints al acumular logs. Después de redirigir los hijos a archivos directos, tres campañas independientes completas **14/14**: `bdeda3d1-45b5-475c-aebe-bda911977a6d`, `54f38845-e180-4bf7-a509-d6a3db4d3af4`, `c9b5879d-ad9e-4f21-bd6b-3dfa0dcfee0e`. Subscribers normales; limpieza verificada. La causa afecta al runner E2E; staging/producción no verificados. |
| P0 | CI y secretos del SHA base | VALIDADO | [CI 47547470384](https://github.com/opdatos-del/jovycandy-store/actions/runs/47547470384): cinco jobs aprobados, incluido Gitleaks y auditoría. **No** es CI de los cambios locales ni cierre de exposición histórica. |
| P0 | Visibilidad pública del repo | REQUIERE AUTORIZACIÓN | GitHub API confirma `PUBLIC` para `opdatos-del/jovycandy-store`; el plan inicial dice privado. Propietario y Seguridad deben autorizar visibilidad y revisión de exposición previa. No modificar configuración ni historial sin decisión. |
| P0 | Stripe conectado y conciliación | BLOQUEADO | Contrato y evidencia anterior en docs/96; ninguna compra conectada nueva en esta sesión. Exige laboratorio, credenciales sandbox vigentes y autorización específica; nunca claves live ni cambio de `capture: false`. |
| P1 | Dependencias | EN PROGRESO | `pnpm audit --prod --audit-level high`: cinco moderadas, ninguna alta o crítica. Evaluar rutas explotables antes de actualizar. |
| P1 | Staging, restore y rollback | BLOQUEADO | `docker compose config --quiet` local y `docker compose --env-file deploy/staging/.env.staging.example -f deploy/staging/compose.yaml config --quiet` aprobaron. No demuestran arranque, recuperación ni servidor remoto. |
| P1 | Reglas B2C | REQUIERE AUTORIZACIÓN | Inventario/ERP, precios y cobertura, logística, fiscal/CFDI, cobro y reembolsos, correo, hosting y responsables operativos: opciones e impacto en docs/88. Negocio, Finanzas, Operación y titular de infraestructura deben aprobar. Continúan pruebas sintéticas sin esas activaciones. |
| P1 | UX/accesibilidad | PENDIENTE | Evidencia visual V3.1 en `docs/proyecto/13-refinamiento-v3/`; no equivale a conformidad WCAG ni Admin completo. |

## Cambios y verificaciones de la sesión

- `apps/storefront/scripts/run-campaign-e2e.cjs`: captura tardía de sesiones al
  fallo y monitor hijo durante Playwright, con parada antes de PostgreSQL.
- `apps/backend/integration-tests/campaign-db-monitor.cjs`: muestrea actividad,
  esperas, bloqueadores y edades de consultas/transacciones en base efímera;
  omite texto SQL, usuarios, cookies y credenciales.
- `apps/storefront/scripts/campaign-logged-process.cjs`: redirección directa
  de logs de servicios; `campaign-logged-process.test.cjs` verifica escritura
  de >2 MiB mientras padre ejecuta proceso síncrono y, en una prueba adicional,
  respuestas HTTP concurrentes de dos servicios sintéticos.
- `apps/storefront/package.json`: incluye nueva regresión en `test:scripts`.
- `docs/109-CIERRE-RELEASE-ECOMMERCE-CORE-DEV.md`: evidencia de las dos campañas
  y CI del SHA base.
- Backend unitarias 552/552; storefront scripts 18/18 tras ampliar prueba;
  lint storefront
  0 errores/36 advertencias. Los dos Compose pasan validación estática.
- `pnpm --filter @dtc/backend typecheck` pasó con ruta temporal y volvió a
  pasar tras añadir middleware diagnóstico. No son pruebas E2E de aceptación.
- Los seis runners fallidos detuvieron backend, storefront y PostgreSQL, y
  conservaron logs en `LOCALAPPDATA/JovyCandy/integration-runs/`.
- Run `482efc28-fd24-4959-94cb-fa9f352e9a1c`: 110 muestras del monitor
  durante Playwright (latido cada 10 s), sin sesión activa o transacción
  prolongada de 3 s ni bloqueadores capturados. `POST /store/carts` quedó
  abierto en Medusa cuando BFF devolvió 504. Una consulta SQL más breve entre
  muestras no queda descartada; el patrón apunta a espera en aplicación/cliente
  antes o después de PostgreSQL. La captura posterior tenía 11 sesiones idle.
- Experimento de avisos: el runner heredó
  `JOVY_E2E_DISABLE_ORDER_NOTICE=1`; el guard temporal en
  `jovy-customer-order-notice.ts` requería además
  `JOVY_EPHEMERAL_POSTGRES=1` (el runner lo define al arrancar su clúster).
  El subscriber se omitió bajo esas condiciones, aunque no hay contador
  directo de invocaciones evitadas. Checkout y lecturas de pedido siguieron
  respondiendo; recompra falló en `POST /store/carts` 504. Por tanto, no
  explica suficientemente este bloqueo. Guard retirado: ruta comercial normal.
- Quinta corrida diagnóstica normal `15967c0a-334e-4d98-a83b-bb2a30a8fb5d`:
  **11/14**, falló antes del pedido de cuenta al avanzar de envío a pago.
  `POST /api/checkout/payment` tardó 15,2 s; `GET /store/carts/:id` quedó
  abierto. Las creaciones de carrito previas terminaron en 128–300 ms dentro
  de la ruta y emitieron `finish 200`, así que esta corrida no reproduce el
  bloqueo en el workflow de creación. Override temporal retirado. Monitor
  PostgreSQL registró 120 muestras, sin esperas prolongadas capturadas.
- Sexta corrida `56453c20-d1b7-492f-9763-2238531d0283`: 7/14,
  error al aplicar cupón de envío, antes de checkout. BFF
  `POST /api/cart/promotions` tardó 16,1 s. En Medusa la solicitud 297
  registró 36 ms de trabajo y `finish 200` **17,873 ms después**; no hubo
  latidos de 2 s del event loop durante esa espera. PostgreSQL: 70 muestras
  sin SQL prolongado. Instrumentación HTTP retirada. Evidencia de proceso
  atascado al escribir respuesta/log, no de un workflow comercial específico.

## Causa del 504 en el laboratorio y corrección validada localmente

`run-campaign-e2e.cjs` arrancaba Medusa y Next con `stdout`/`stderr` como
`pipe` hacia streams de archivo **en el proceso padre**, pero ejecutaba
Playwright con `spawnSync`: el padre deja de leer pipes durante toda la
campaña. La salida acumulada termina llenando el buffer del sistema. El hijo
deja de avanzar al escribir; la etapa que se congela varía con el volumen de
logs. Agregar trazas en la sexta corrida adelantó la falla del test 12 al 8.
Logs Medusa conservados al fallo: 69.083, 69.321 y 70.764 bytes en las
corridas cuarta, quinta y sexta (muy cerca de 64 KiB más salida inicial);
el mismo umbral con diferente número de peticiones refuerza la hipótesis.
El mecanismo explica aumento gradual e independencia de endpoint sin locks
SQL. Tres campañas 14/14 con única corrección en escritura de logs y regresión
de 2 MiB confirman que era causa suficiente del 504 **en este runner local**;
no prueba comportamiento de servidores remotos distintos.

Corrección: `startProcess` pasa un descriptor abierto de archivo
directamente a `spawn` para ambos streams y lo cierra en padre tras arrancar
el hijo. No cambia Medusa, checkout, subscribers, aserciones ni timeouts.
Séptima campaña normal `bdeda3d1-45b5-475c-aebe-bda911977a6d`:
**14/14**, 2,5 min, limpieza verificada. Octava independiente
`54f38845-e180-4bf7-a509-d6a3db4d3af4`: **14/14**, 1,9 min, misma
limpieza; subscribers normales, sin debilitar aserciones. El test de
backpressure pasó con >2 MiB y `test:scripts` quedó **17/17**.
Después de estas corridas se extrajo la función de log a módulo testeable,
sin cambiar su semántica. Novena corrida independiente tras extracción
`c9b5879d-ad9e-4f21-bd6b-3dfa0dcfee0e`: **14/14**, 2,6 min, limpieza
verificada. Unitarias backend **552/552**, typecheck backend aprobado.
Pruebas E2E cubren pedido, lectura, nuevo carrito,
recompra y lectura autorizada; no incluyen verificación explícita de
inventario final para cada pedido. Pruebas HTTP de backend sí contienen
aserciones sobre inventario, pedido único y segundo carrito.

`pnpm --dir apps/backend test:integration:http --runInBand` fue rechazado
por el preflight antes de ejecutar pruebas: exige launcher PostgreSQL efímero.
Un segundo intento solo con nombre de archivo fue rechazado por launcher,
que exige ruta de suite explícita. Se inició
`pnpm --dir apps/backend test:integration:http:ephemeral -- integration-tests/http/commerce-operations.spec.ts`:
**25/25** en clúster `9b2af91d-ea1a-4875-8760-a1277c56557c`, PostgreSQL
detenido y directorio efímero eliminado. Hubo mensajes Knex
`Connection ended unexpectedly` durante limpieza de fixtures; no causaron
fallos en pruebas. `pnpm --dir apps/storefront typecheck` aprobó;
primer lint storefront encontró 10 errores `no-require-imports` en los dos
scripts CJS nuevos. Se aplicó la misma excepción específica que usa el
  runner CJS existente; lint repetido tras ampliar prueba: 0 errores. Las 36 advertencias visuales
eran preexistentes.

`pnpm --filter storefront build`: compilación, TypeScript y 74/74 páginas
estáticas aprobadas. El build avisó que el CMS local no respondió a Novedades;
no es validación de contenido remoto ni staging. Al terminar estas pruebas
todavía no había CI de un SHA candidato. La verificación Gitleaks del SHA
base no cubre estos cambios; consultar el run del SHA publicado.

## Cierre P0 local y controles posteriores

- **Estado inicial:** 504 intermitente en campañas de laboratorio; falta de
  dos 14/14. **Estado actual: VALIDADO (local)**, no liberación comercial.
  Segunda campaña `54f38845-e180-4bf7-a509-d6a3db4d3af4` y tercera
  `c9b5879d-ad9e-4f21-bd6b-3dfa0dcfee0e`: 14/14 cada una, independientes,
  con subscribers normales. Informes locales en
  `LOCALAPPDATA/JovyCandy/integration-runs/reports/<runId>.json` registran
  limpieza aprobada. PostgreSQL y directorios efímeros eliminados; runner
  comprueba cierre de puertos y procesos. Ningún cambio de Medusa o reglas
  comerciales forma parte de la corrección.
- **Volumen y concurrencia:** `node --test
  scripts/campaign-logged-process.test.cjs` desde `apps/storefront`: 2/2.
  Una prueba escribe >2 MiB con `spawnSync`; otra atiende tres solicitudes
  simultáneas por cada uno de dos servidores HTTP sintéticos mientras el
  padre está bloqueado, con >=6 MiB en **cada** archivo. Respuestas 200,
  hijos terminados y directorio de prueba eliminado. El test no mide memoria
  máxima, crecimiento de disco a largo plazo ni equivalencia de tráfico
  simultáneo en Medusa/Next reales. El runner limita cada campaña a 20 min
  de Playwright y borra logs tras éxito; en fallo los preserva **sin límite de
  tamaño ni rotación**, riesgo operativo pendiente para laboratorios largos.
  Medusa y Next reales respondieron durante las tres campañas 14/14; no se
  inyectaron 2 MiB artificiales en esas campañas.
- **Integridad comercial:** E2E comprobó compra, lectura del pedido,
  nuevo carrito, recompra y aviso comercial. La suite HTTP
  `commerce-operations.spec.ts` pasó 25/25 en PostgreSQL efímero: incluye
  idempotencia de finalización (sin pedidos duplicados), concurrencia y
  liberación de reserva, disponibilidad por canal, cancelación y carrito
  posterior. Son escenarios complementarios, no conciliación contable ni
  inventario final auditado de cada campaña E2E. No se tocó base de desarrollo
  ni servicios externos.
- **P1 seguridad/CI:** diff local y `git diff --check` revisados; único cambio
  ajeno visible `docs/.obsidian/workspace.json`, preservado. Escaneo de
  patrones `sk_test_`, `sk_live_`, `whsec_`, bearer, cookie de carrito y URI
  PostgreSQL con contraseña sobre logs de tres campañas fallidas conservadas:
  cero archivos coincidentes; no equivale a detector integral de secretos.
  `pnpm audit --prod --audit-level high`: 5 moderadas, 0 altas/críticas.
  En este corte, CI/Gitleaks solo cubrían el SHA base, no el candidato.
  Repo PUBLIC: propietario y
  Seguridad deben autorizar revisión de exposición y decisión de visibilidad;
  no rotar credenciales ni modificar historial sin plan aprobado.
- **P2 Stripe sandbox:** contrato vigente en `docs/96`; unitarias focalizadas
  `stripe-sandbox.test.ts` 28/28, incluida configuración `capture: false`.
  Sin credenciales/autorización sandbox conectada en esta sesión: pago
  aprobado/rechazado, 3DS, captura, reembolso, webhooks remotos, duplicados,
  retrasos y conciliación permanecen PENDIENTES; no inferirlos de pruebas
  unitarias. Siguiente actividad: ejecución conectada en sandbox aislado
  previa autorización y evidencias de idempotencia/recuperación.
- **P3 staging:** ambos `docker compose ... config --quiet` aprobaron solo
  interpolación/configuración estática. Compose staging declara healthchecks,
  volúmenes y servicios separados; `deploy/staging/backup.sh` advierte que
  respaldo no se valida hasta restauración aislada. Sin servidor/credenciales
  de staging: arranque, migración, backup/restore, rollback, alertas y
  observabilidad reales PENDIENTES. Siguiente actividad local segura: revisar
  procedimientos contra imágenes/volúmenes de prueba cuando Docker y recursos
  aislados estén disponibles, sin desplegar.
- **P4 B2C:** matriz de decisiones sigue en `docs/88`; priorizar
  cancelaciones/reembolsos, administración y accesibilidad tras gates
  anteriores. No avanzar B2B ni declarar reglas comerciales aprobadas.

**Bloqueos/decisiones:** confirmar CI/Gitleaks del SHA candidato tras
publicarlo; Stripe
conectado necesita acceso sandbox; staging necesita infraestructura y permisos;
PUBLIC requiere decisión de propietario y Seguridad. Hasta entonces
**NO-GO comercial**. Archivos editados en este corte: prueba del helper y este
expediente; archivos de runner/helper/monitor/paquete y baseline enumerados
arriba constituyen la corrección preparada para publicación.

**Próxima tarea:** comprobar controles de CI/Gitleaks del SHA publicado,
sin tocar cambio ajeno de Obsidian. Stripe conectado requiere credenciales sandbox/autorización
específica, staging real requiere infraestructura. Si reaparece bloqueo
en otra condición, aislarlo sin SQL prolongado;
no añadir reintentos a
`POST /store/carts`, pues un resultado incierto podría crear carritos
duplicados. Corregir solo al demostrar causa; repetir 14/14 dos veces sin
alterar aserciones.

**Riesgo residual de privacidad:** `docs/proyecto/.obsidian/workspace.json`
versiona una ruta absoluta de usuario local. Revisar política de metadatos
del vault antes de cambiar preferencias compartidas o purgar historial.

**Riesgo técnico independiente:** Node avisa `DEP0190` por `shell: true`
con argumentos en Windows durante el runner. Los argumentos actuales provienen
de comandos internos y puertos numéricos, no de formularios; revisar
endurecimiento del launcher sin mezclarlo con la corrección del 504.
