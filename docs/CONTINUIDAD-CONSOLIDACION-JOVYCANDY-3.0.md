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

## Continuación del 2026-12-07 — posterior a `ad1f931`

**Dictamen:** NO-GO comercial. Al registrar este corte, los cambios
descritos abajo no tenían commit ni CI propios; el CI verde de `ad1f931` no
los cubre. Verificar el SHA publicado y sus controles posteriores.
`docs/.obsidian/workspace.json` tiene cambios ajenos y no se tocó.

| Frente | Estado | Evidencia y siguiente paso |
| --- | --- | --- |
| CI de `ad1f931c166e7685742fe3aed792f1e6b38cf6c1` | VALIDADO LOCALMENTE | [Run 47816638347](https://github.com/opdatos-del/jovycandy-store/actions/runs/47816638347) terminó `success`: cinco jobs correctos (integración de módulos, seguridad/dependencias, integración HTTP, tipos/build, tipos/lint/unitarias/scripts). El job de seguridad incluye Gitleaks con `fetch-depth: 0` y `pnpm audit --prod --audit-level high`; no certifica remediación histórica ni los cambios locales posteriores. Gate del SHA cerrado; CI de un candidato futuro pendiente. |
| Seguridad de repositorio | REQUIERE AUTORIZACIÓN | GitHub API confirmó `PUBLIC`; `main` remoto sigue en `c61edc8`, sin el cambio de plantilla `04813d7` presente en `dev`. `docs/proyecto/.obsidian/workspace.json`, versionado en `86b403f`, contiene una ruta absoluta de usuario local. El antiguo hallazgo `generic-api-key` se clasificó compatible con marcador de plantilla, no se acreditó origen ni revocación. Propietario y Seguridad: autorizar o rechazar visibilidad pública, revisar exposición histórica y decidir política de metadatos; no confundir Gitleaks verde, revocación ni permiso para publicar. No se alteró visibilidad, historial, archivos personales ni credenciales. |
| Seguridad comercial | EN PROGRESO | Job HTTP de CI aprobó matriz de seguridad; sin cambios en auth, sesiones, autorización, carrito ni pedidos en este corte. No se repitieron campañas P0 ni suites HTTP sin un cambio en esas fronteras. Quedan pendientes pruebas contra TLS/proxy real, retención PII y decisiones operativas. |
| Stripe | BLOQUEADO | Contrato vigente: proveedor oficial Medusa, `capture: false`, sin fallback de pago positivo y sin captura directa externa. `pnpm --dir apps/backend test:unit -- stripe-sandbox.test.ts`: **28/28**, incluidas firma inválida/vencida, acciones del provider y rechazo de claves live. CLI autenticada en **modo test**, pero faltan variables de checkout/webhook en esta sesión y no está acreditada una base aislada ni identidad de sandbox dedicado para la prueba: **no** se enviaron pagos ni webhooks conectados nuevos. Evidencia conectada anterior de autorización/captura/reembolso y duplicados en `docs/96` y `docs/97`; 3DS visual, rechazo/recuperación end-to-end, retrasos/fuera de orden, conciliación e inventario tras pago fallido siguen sin aceptación integral. Responsable: titular de sandbox y QA/pagos; habilitar laboratorio aislado, secreto webhook de ese listener, tarjeta de prueba y observación del pedido/intent; nunca live. |
| Staging: respaldo de archivos | IMPLEMENTADO SIN VALIDAR | `deploy/staging/backup.sh` apuntaba a volumen **inexistente** `jovycandy-staging_media` en vez de `jovycandy-staging_media-data`; Docker puede crear uno vacío y producir archivo aparentemente válido. Se corrigió el nombre; nueva prueba `deploy/staging/backup-volumes.test.cjs` compara volúmenes de Compose con los archivados y rechaza la grafía anterior. `.github/workflows/ci.yml` ejecutará esa prueba en su gate estático. `node --test deploy/staging/backup-volumes.test.cjs`: **1/1**. `bash -n` sobre contenido normalizado LF: aprobado; el checkout Windows tiene CRLF temporal tras edición, pero `.gitattributes` versiona `*.sh` como LF. **No se ejecutó Docker** por regla de este repositorio; no hay backup/restore, arranque ni rollback comprobado. Responsable: Infraestructura; laboratorio autorizado con volúmenes aislados, restaurar PostgreSQL y archivos, verificar integridad y rollback antes de staging real. |
| B2C | PENDIENTE | P0 prueba recorrido local; no acepta envíos, autoridad de stock, CFDI, captura/reembolso comercial, entrega de correos ni operaciones Admin. Matriz de decisiones existente en `docs/88`; no inventar políticas ni ampliar a B2B. |

`pnpm lint` sobre árbol local: **0 errores**, 44 advertencias backend
(dos en `.test-results` generado) y 36 storefront; ninguna apunta a los
archivos cambiados aquí. `git diff --check` correcto. No se ejecutó build,
integración HTTP ni campaña E2E adicional porque el cambio de comportamiento
es solo el nombre de volumen del respaldo, no checkout.

**Acceso GitHub:** API devolvió `Branch not protected` para `dev` y `main`
y lista de rulesets vacía. Por tanto, el CI verde no se exige como barrera
de incorporación en estas ramas. Propietario debe aprobar e implantar reglas
de protección y revisión antes de promoción; no se modificó configuración
remota en esta sesión.

**Orden de continuación:** (1) propietario/Seguridad deciden PUBLIC y alcance
de exposición histórica; (2) Infraestructura valida backup **y restore**
aislados, incluidos archivos, y prueba smoke/rollback; (3) Pagos/QA
acreditan sandbox independiente y ejecutan 3DS, fallos, reentregas y
conciliación; (4) repetir CI completo sobre cualquier SHA que incorpore
estos cambios; (5) operación B2C y gates finales en entorno aplicable.
Prueba estática y CI de `ad1f931` no equivalen a `VALIDADO EN STAGING`.

## Recuperación local del 2026-12-07 — posterior a `a3c7351`

**NO-GO comercial.** [CI 47821377854](https://github.com/opdatos-del/jovycandy-store/actions/runs/47821377854)
terminó `success` para `a3c7351861c6bff74365f4e4d7348542ebc098c5`:
cinco jobs aprobados (HTTP, módulos, tipos/build, tipos/lint/unitarias/scripts
y Gitleaks/audit); `Validar artefactos de staging` incluyó prueba del nombre
de volumen. Solo acredita ese SHA, no el script local nuevo de esta sesión.

**Backup/restore realmente ejecutados en laboratorio sin Docker:**
`node integration-tests/verify-backup-restore-lab.cjs` desde `apps/backend`.
Ejecuciones `ff91edeb-4cf9-42b5-8290-0d4f857a904f` y final
`64140409-5590-4931-b6b1-3ba5afd38862` (incluye tar corrupto y PNG),
PostgreSQL 18.6 efímero en loopback: `pg_dump` a SQL, gzip,
descompresión y restauración con
`psql -v ON_ERROR_STOP=1` en **otra base** del mismo clúster. Dos filas de
producto/pedido con clave foránea, cantidad 2 y ruta de imagen coherente.
Medios: `tar -czf` y `tar -xzf` a directorio distinto; tres archivos
(PNG pequeño, binario de 128 KiB, ruta Unicode/espacios y oculto), hashes
SHA-256 y rutas iguales, sin archivos extra y legibles.
Rechazos comprobados: gzip/tar corruptos, base fuente inexistente, directorio de
medios inexistente y restauración sobre destino no vacío.
Informe local en `LOCALAPPDATA/JovyCandy/integration-runs/reports/<runId>.json`;
PostgreSQL detenido y directorio del clúster eliminado.
`pnpm --dir apps/backend lint`: 0 errores, 44 advertencias en otros archivos (dos
en resultado generado). Código nuevo sin advertencias; `node --check` aprobó.

**Alcance exacto:** prueba el formato y comandos locales equivalentes
(`pg_dump`, gzip, tar y `psql`), **no** ejecuta `deploy/staging/backup.sh`:
usa zlib para gzip y tar de Windows, sin contenedores, volúmenes ni UID/GID de
la imagen. La base restaurada fue distinta, pero compartió clúster efímero
con origen. No prueba permisos Linux, restore en staging, RPO/RTO ni snapshot
consistente de PostgreSQL y medios ante escrituras concurrentes. El script
`backup.sh` todavía usa nombre fijo `jovycandy-staging_*`: cambiar
`COMPOSE_PROJECT_NAME` podría respaldar otro volumen; Docker puede crear
uno ausente. Antes de habilitar backups reales, Infraestructura debe
confirmar identidad y existencia de volúmenes sin crearlos implícitamente y
definir el bootstrap inicial; después ejecutar backup, restore en recursos
aislados, chequeos de permisos y política de pausa o versionado de escrituras
para un punto consistente. No declarar `VALIDADO EN STAGING`.

**Seguridad GitHub (solo lectura):** sigue `PUBLIC`; `dev` y `main` sin branch
protection, cero rulesets. Actions habilitado con acciones permitidas `all`;
permiso predeterminado de workflows `read`, sin aprobación de PR por Actions.
API reportó cero secretos de **repositorio** y cero environments; no demuestra
ausencia de secretos de organización ni de accesos fuera de GitHub. Propietario
y Seguridad deben decidir visibilidad, reglas de PR/checks/force-push/borrado
y permisos de acciones, además de revisar exposición histórica. Gitleaks
verde no acredita revocación ni aprobación de publicación.

**Stripe:** no hubo nuevo flujo conectado; `capture: false` se mantiene.
Siguen pendientes 3DS, fallos, eventos retrasados/fuera de orden y
conciliación sobre sandbox aislado autorizado. Próximo trabajo independiente:
resolver el nombre de proyecto y el volumen ausente con pruebas de shell
sin Docker; restauración real de Compose exige cambio de política o
autorización específica, sin tocar recursos compartidos. Archivo nuevo:
`apps/backend/integration-tests/verify-backup-restore-lab.cjs`; expediente
actualizado. Al registrar este corte, script y expediente aún no tenían
commit ni CI propios; consultar el SHA publicado y sus controles. No se
tocó `docs/.obsidian/workspace.json`.

## Desarrollo B2C — categorías editoriales (2026-12-07)

**Implementado y probado localmente; CI propio pendiente al registrar este
corte.** El SHA publicado anterior era `5a340fa`; el CI de `a3c7351` no cubre
este trabajo. No atribuir resultados de CI previos al nuevo SHA.

Contraste focalizado: catálogo, búsqueda por texto, facetas, paginación,
variantes, precio mínimo/oferta, carrito, checkout invitado y pedidos de
cuenta ya tienen implementación y pruebas (`catalog-page.tsx`,
`product-purchase.tsx`, `catalog.spec.ts`, `orders-view.tsx`); no se
reimplementan. Tres brechas independientes, ordenadas por impacto:

1. **Categorías editoriales:** la página y los conteos filtraban usando
   exclusivamente `commerce.categories` si había enlace Medusa. La API
   editorial ya entrega `categoryKeys` de productos publicados; ante caída
   parcial de Store Products, la categoría mostraba cero productos pese a
   disponer de catálogo editorial. Cambio: usar pertenencia editorial para
   categorías CMS y conservar la pertenencia comercial para categorías nativas.
   Sin alterar precios ni reglas de publicación.
2. **Gramaje (resuelto en esta entrega):** la ficha ya presentaba `gramaje`
   editorial como respaldo, pero faceta y coincidencia usaban solo variantes
   Medusa. Ahora faceta, búsqueda y coincidencia emplean el gramaje editorial
   únicamente si no existen presentaciones comerciales parseables; con
   variantes válidas, estas siguen siendo la fuente del filtro.
3. **Búsqueda/facetas compartibles:** estado solo en memoria React; recarga y
   enlace no conservan búsqueda ni filtros. Pendiente; requiere integrar
   parámetros de URL y navegación sin modificar el catálogo autoritativo.

Evidencia local: `pnpm --filter storefront typecheck` aprobó; ESLint de
archivos afectados sin errores; `playwright test ... e2e/catalog-data.spec.ts`
aprobó **7/7** casos, incluidos catálogo editorial sin lectura comercial,
categorías nativas, lectura comercial desfasada y gramaje de respaldo.
`playwright test ... e2e/catalog.spec.ts --grep "categoría editorial muestra productos"`
aprobó **1/1** tras corregir un selector ambiguo del test. En la navegación
local a `/es/catalogo?categoria=chamoy` se observaron cinco
productos y faceta de gramaje editorial incluso con errores de identidad
comercial del backend; precios aparecieron «no disponibles». Este escenario
no acredita compra ni subsana la identidad comercial local; no extrapolar
a staging.

Dependencias externas para operación, no para estas mejoras: Infraestructura
necesita staging Docker autorizado y prueba real de restore de sus volúmenes
(desbloqueo: backup/restore aislado, permisos y rollback aprobados);
Pagos/QA necesita sandbox Stripe, secretos y base segregados (desbloqueo:
3DS, fallos, reentregas y conciliación conectada); propietario y Seguridad
deben autorizar visibilidad del repositorio y protecciones de `dev`/`main`
(solicitud: decidir si mantener `PUBLIC` tras revisión de exposición histórica,
exigir PR y checks, impedir force-push y borrado, restringir permisos de
Actions; desbloqueo: políticas aprobadas y aplicadas por responsables).
**NO-GO comercial** permanece.

## Catálogo con URL persistente — 2026-12-07

**VALIDADO localmente; NO-GO comercial.** La ruta existente
`/{locale}/catalogo` conserva selección en parámetros opcionales:
`categoria` (clave CMS o `medusa:<handle>`), `q`, `familia`, `gramaje`,
`certificacion`, `modo` (`SELLABLE`/`CATALOG_ONLY`), `nuevos=1`,
`orden` (`name-asc`, `name-desc`, `newest`; `featured` por defecto)
y `pagina` (entero positivo). Los valores predeterminados se omiten. Se
descartan parámetros desconocidos, duplicados o sintácticamente inválidos;
la categoría inexistente conserva el 404 existente. Selecciones sin
coincidencias conservan la acción «Ver todos los productos». El buscador
actualiza historial tras 400 ms sin escribir por pulsación; la ruta usa
`history.pushState` integrado con App Router para filtros/páginas, y `Link`
para cambios de categoría que requieren nueva selección del servidor.
Atrás/Adelante y recarga leen el mismo contrato, sin nuevo servicio ni
precios calculados en CMS. Limpiar todos vuelve a URL base; quitar una
faceta mantiene las demás. Mismo diseño y filtros móviles.
`generateMetadata` conserva canonical por categoría y marca URLs con
búsqueda/facetas/orden/página `noindex,follow` para evitar páginas
duplicadas en buscadores; enlaces `es`/`en` se mantienen.
En cambios superficiales vía `pushState` el `<head>` conserva el canonical
de la categoría hasta recarga; la carga directa de la URL compartida
calcula sus metadatos de servidor.

**Pruebas locales:** `pnpm --filter storefront typecheck`, lint focalizado
y `pnpm --filter storefront build` aprobados. `catalog-data.spec.ts` **10/10**
(codec, entradas inválidas/duplicadas, categorías CMS/nativas, gramaje y
rechazo de compra sin producto/variante/precio/stock). Navegación Playwright:
búsqueda+faceta con recarga e historial, paginación/estado vacío, cambio de
categoría en móvil y selección editorial **4/4**; el test de paginación
necesitó cerrar la promoción superpuesta antes de pulsar «Ver todos».
Regresión focalizada de pruebas antiguas de catálogo **2/2** (búsqueda,
facetas, paginación, teclado y móvil); la prueba de búsqueda espera
confirmación diferida de URL. La aserción E2E antigua
de variante comercial `100 g` no es reproducible en esta base sin identidad
comercial: se verifica la faceta editorial `1kg`; variante `100 g` sigue
cubierta por prueba de datos y su UI comercial requiere base vendible.

**Identidad comercial, diagnóstico read-only de esta base local:**
`pnpm --dir apps/backend bootstrap:identity:check` rechazó por **cero
publishable keys Jovy activas** con título `JovyCandy DEV storefront`.
Consulta SQL de solo lectura a `store`/`sales_channel` mostró **1 Store,
0 `jovy_sales_channel_id` en metadata, 0 canales activos referenciados**.
`resolveJovyChannel` exige esa metadata y canal habilitado; su error
«Identidad comercial Jovy inválida» no se origina en gramaje, categoría ni
variante. La consulta comercial falla cerrada y fichas editoriales pueden
mostrarse sin precio, inventario ni botón de compra habilitado. No se
ejecutó `bootstrap:identity:init`, seed ni migración sobre esta base.

Para reproducir venta **solo en una base development aislada, autorizada**:
seguir `docs/60-CATALOGO-PRODUCTOS.md` y
`docs/108-CIERRE-SEGURIDAD-COMERCIAL-CI-STRIPE-DEV.md`; preparar
`seed:commerce` con `JOVY_IDENTITY_INIT_AUTHORIZED=1` únicamente tras
verificar entorno/base y canal, importar o publicar productos/variantes
Medusa con precios e inventario de laboratorio, comprobar enlace de la
publishable key al canal y ejecutar `bootstrap:identity:check` (solo
lectura). No usar metadata editorial para inventar precios. Próxima
brecha: acreditar catálogo realmente vendible en base aislada y comprobar
fichas y carrito; Stripe/staging siguen con gates independientes y **NO-GO
comercial**.

## Sesión 2026-12-07 — laboratorio efímero y compra end-to-end

**Corte:** 2026-12-07. **SHA base:** `dc577ac` (`feat(catalog): persist
filters in URL`). **Dictamen de la sesión:** catálogo vendible, checkout y
pedido de laboratorio **VALIDADO**; cobro real **NO VALIDADO** y **NO-GO
comercial** en producción. No hubo commit, push ni despliegue.

Laboratorio: `scripts/ux-lab.mjs`, run
`56cf573a-ece3-4aa0-9db2-625314702e3d`, PostgreSQL efímero en
`127.0.0.1:57384` (base `jovy_ux_56cf573aece34aa09db2`), backend
`http://127.0.0.1:9100` y storefront `http://localhost:3100`. Al detener el
runner se eliminaron el directorio, la base y los procesos; `tsconfig.json`
del storefront quedó restaurado. Stripe sandbox: desactivado. Checkout manual
de laboratorio: `pp_system_default` con `JOVY_MANUAL_CHECKOUT_FOR_E2E=true`.

### Bootstrap e identidad comercial

El seed se ejecutó con `JOVY_IDENTITY_INIT_AUTHORIZED=1` **solo en el proceso
del seed**, después de `ephemeral.validateEnvironment`; el servidor no heredó
esa autorización. Verificación con Admin API y Store API:

- Store `store_01M98B91HY5E6FBNRRHFFDKC4V` con
  `metadata.jovy_sales_channel_id = sc_01M98B91GP6FTEMC2NXNDG48TB`.
- Un solo sales channel, `Default Sales Channel`, habilitado. Las tres
  publishable keys (default, `JovyCandy DEV storefront` y `Jovy E2E campaign`)
  están enlazadas a ese canal.
- Región `Mexico` `reg_01M98B9JZ4X8ZNW3B3W3MNTBJN`, moneda `mxn`, país `mx`,
  metadata `jovy_lab`/`demo_payment`, con `pp_system_default`.
- Opciones de envío estándar (`$99.00`) y express (`$149.00`) disponibles.
- La base heredada también conserva una región `Europe`/EUR y la Store
  mantiene EUR como moneda default (`is_default`), sin fijar
  `default_region_id`, además de un `European Warehouse`. No bloquearon la
  compra mexicana porque el storefront resuelve la región México y el carrito
  fija `mxn`, pero son datos de laboratorio que no deben llegar a producción.

### Datos sintéticos vendibles

Producto `jovy-ositos-surtidos`
(`prod_01M98B9KK76ATJ12A2ANKAYA9S`), publicado, en el canal Jovy, con tres
variantes MXN y stock no gestionado:

| Variante | ID | SKU | Precio MXN |
| --- | --- | --- | --- |
| 170 g | `variant_01M98B9KQQY0MJBM28MX9WDGH1` | `JOVY-JOVY-OSITOS-SURTIDOS-170G` | 45 |
| 250 g | `variant_01M98B9NX6YZ54AZB495T4KHNC` | `JOVY-JOVY-OSITOS-SURTIDOS-250G` | 65 |
| 500 g | `variant_01M98B9NXGAKE05WY4D0JPBY79` | `JOVY-JOVY-OSITOS-SURTIDOS-500G` | 120 |

`manage_inventory=false` y `allow_backorder=true`: el laboratorio demuestra
precio y compra, **no** disponibilidad física. Para el negativo de agotado se
creó un fixture aparte con inventario gestionado y nivel 0; no se usó el
catálogo editorial para inventar stock.

### Compra positiva por API y por UI

**API (BFF del storefront):** carrito
`cart_01M98BHNQ18T57FK8JJEVHQ0EB`. Se agregó 1 unidad de 170 g y luego otras 2;
Medusa fusionó en una sola línea de 3 unidades. Checkout invitado con dirección
México, envío estándar y pago manual. Pedido
`order_01M98BHTH9WXW3BGNJSGXWKY63`, display `#1`, estado `pending`, subtotal de
artículos `$135.00`, envío `$99.00`, total `$234.00`. Reintentar
`POST /api/checkout/complete` devolvió el **mismo** pedido, sin duplicarlo.

**UI (Playwright real):** catálogo verificado por HTML y Store API; recorrido
Playwright desde la ficha `jovy-ositos-surtidos` → variante 250 g (`$65.00`)
→ variante 170 g (`$45.00`) → carrito → checkout → dirección → envío → pago
manual → confirmación. Resultado final: pedido
`order_01M98C85D5MGRBEJ13E9931B3Y`, display `#4`, `Pendiente de
preparación`, 1 × 170 g, total `$144.00`. La prueba temporal terminó **1/1**
contra el laboratorio y se retiró después.

**Límite del pago:** la colección quedó `authorized` por `$234.00`/`$144.00`
con `captured_amount = 0`; no hubo captura, cobro, webhook ni fulfillment. El
proveedor manual permite persistir el pedido y validar el flujo, pero **no es
un pago válido**. Stripe y staging siguen bloqueados.

### Negativos comprobados (todos fallan cerrado)

| Caso | Resultado |
| --- | --- |
| Variante inexistente | `400` «No se pudo validar la disponibilidad del carrito.» |
| Producto CATALOG_ONLY (`jovy-mini-gummy-mix`) | `400` «Uno de los productos del carrito no está disponible para compra.» |
| Variante de un segundo canal no Jovy | `400`, mismo rechazo de disponibilidad |
| Inventario gestionado en 0 | Medusa rechaza el alta: `400` «Some variant does not have the required inventory» |
| Variante publicada sin precio MXN (solo USD) | Medusa rechaza el alta: `400` «Variants with IDs … do not have a price» |
| Cantidad 0, negativa, fraccionaria o 100 | `400` «La cantidad debe ser un entero entre 1 y 99.» |
| Cantidad enviada como cadena `"2"` | Aceptada y normalizada a 2 |
| Doble alta idéntica 1 + 1 | Una línea, cantidad 2, total `$90.00`, sin duplicado |
| Publishable key inválida o ausente | `400` `not_allowed`; no se degrada a acceso público |
| Reintento de confirmación | Devuelve el mismo pedido, no crea otro |

La variante ajena a la ficha no es un vector del BFF: el endpoint solo acepta
`variant_id` y la UI valida pertenencia con `canPurchaseVariant`; no se acepta
`product_id` del cliente. Los mensajes de inventario/precio proceden de Medusa
y se muestran tal cual; conviene envolverlos en el BFF para no exponer texto
técnico al comprador (deuda de UX, no de integridad).

### Correcciones aplicadas

1. `scripts/ux-lab.mjs`: el seed necesitaba
   `JOVY_IDENTITY_INIT_AUTHORIZED=1` para persistir la identidad. Se añadió
   `validateEnvironment` antes de sembrar y la autorización se limita al
   proceso del seed, nunca al servidor.
2. `apps/backend/src/scripts/seed-jovy-catalog.ts`: los demos de Medusa
   (`t-shirt`, `sweatpants`, `sweatshirt`, `shorts`) seguían visibles en una
   base recién migrada porque el seed solo cubría dos handles y omitía la
   ficha si no existía. Ahora cubre los cuatro y crea una ficha `draft`
   idempotente, con aviso y sin abortar si la ficha está borrada lógicamente.
   Al reejecutar el seed se ocultaron los cuatro y el catálogo HTML dejó de
   mostrarlos; persisten categorías vacías (`Shirts`, `Sweatshirts`, `Pants`,
   `Merch`) heredadas. `pnpm --filter @dtc/backend typecheck` pasó.

El Store API directo aún devuelve esos productos demo en borrador editorial:
la ocultación es de catálogo/storefront y la compra queda bloqueada por
`assertVariantsSellable`. No se cambió el estado comercial de Medusa ni se
borraron productos.

### Deuda y próxima brecha

- `apps/storefront/e2e/catalog.spec.ts` está desalineado con la UI actual:
  espera diálogo `Carrito` (hoy el nombre accesible es `1 producto`), título
  `Checkout` (hoy `Finaliza tu compra`), botón `Revisar pedido` (hoy se
  confirma directo), texto `Pedido de prueba` (hoy `Pendiente de
  preparación`) y el producto legacy `jovy-mx-gummi-bears-gummi-bears`
  (`$15.00`/`$25.00`, stock 50), que el seed de `ux-lab` no crea. No se
  reescribió para no alterar su cobertura de stock; la compra de laboratorio
  se validó con una prueba temporal retirada. Corregir los selectores y
  separar el fixture legacy es la siguiente tarea de pruebas.
- Pago real, captura, webhooks, reembolsos, fulfillment, correo, fiscalidad,
  inventario físico y cuenta autenticada siguen fuera de esta evidencia.
- El catálogo de laboratorio conserva datos base (región EUR default, almacén
  europeo, categorías demo vacías). Limpiarlos o aislarlos antes de cualquier
  promoción a staging.
- **NO-GO comercial** se mantiene: hay compra de laboratorio demostrada, no
  una operación cobrable en producción.

## Sesión 2026-12-07 — catálogo E2E, exposición demo y bootstrap reproducible

**Corte:** 2026-12-07. **SHA base:** `a9cc10a` (`fix(lab): validar identidad
aislada y ocultar demos`), rama `dev`. **Dictamen:** catálogo, variantes,
precios, carrito y checkout de laboratorio **VALIDADO**; cobro real **NO
VALIDADO** y **NO-GO comercial**. Sin commit, push ni despliegue.

Laboratorio: `scripts/ux-lab.mjs`, run
`b06769ea-2463-44cf-b87a-659c6cd82f6d`, PostgreSQL efímero en
`127.0.0.1:60522`, backend `127.0.0.1:9100` y storefront
`http://localhost:3100`. Stripe desactivado y checkout manual
(`pp_system_default`). El comparador `scripts/bootstrap-lab.mjs` usó un clúster
independiente (`d126f997-f819-4a9e-8c30…`, puerto `49560`) y lo eliminó al
terminar.

### Exposición de productos demo: causa y corrección

La base tenía **un solo sales channel**. El vínculo
`product_sales_channel` de los demos quedaba con `deleted_at`, pero
`/store/products` seguía devolviendo 29 productos. La causa está en Medusa:
`applyMaybeLinkFilterIfNecessary` elimina el filtro `sales_channel_id` cuando
`salesChannelCount <= 1`, de modo que retirar el producto del canal no lo
oculta; `applyDefaultFilters` solo sirve productos `PUBLISHED`.

Corrección en `seed-jovy-catalog.ts`: los handles demo (`t-shirt`,
`sweatshirt`, `sweatpants`, `shorts`) se actualizan a `ProductStatus.DRAFT`
con `updateProductsWorkflow`. No se borran productos, precios ni vínculos, y
no se añade filtrado personalizado a la Store API.

Verificación en el laboratorio:

- `/store/products?limit=100`: **200**, 25 productos Jovy, **0 demo**.
- `/store/products?handle=t-shirt`: **200**, 0 resultados.
- `/store/jovy/products?limit=100`: **200**, 25 fichas; el handle vive en
  `product.handle` (respuesta anidada), no en la raíz.

### E2E de catálogo alineado a la UI real

`apps/storefront/e2e/catalog.spec.ts` se actualizó sin retirar cobertura:

- fixture vendible `jovy-ositos-surtidos` (170 g `$45`, 250 g `$65`,
  500 g `$120`) en lugar del producto histórico ausente;
- filtros `Aros` y `500 g` (el gramaje se acota a la categoría Chamoy),
  umbral de 20 productos, zoom hover y movimiento reducido;
- carrito con nombre accesible `1 producto`, `Finaliza tu compra`,
  confirmación `Pendiente de preparación` y `Cantidad: 1`;
- ficha con `Gramaje`, `Disponibilidad no verificada` y sin límite de stock
  inventado; galería tolerante a una o varias imágenes;
- cuenta con encabezado real `Hola, Cliente` y selector de contraseña exacto.

El antiguo hover `layered` de Rings se sustituyó por el hover `zoom` que usan
los productos Jovy del laboratorio; la resolución `layered`/`swap` sigue
cubierta por `e2e/card-visual.spec.ts`, y el seed no incluye productos Rings
para probarla en navegador.

Las pruebas revelaron dos defectos reales corregidos:

1. `catalog-page.tsx`: retirar la búsqueda con su chip no vaciaba el borrador;
   el siguiente cambio de faceta reinyectaba el término eliminado. Ahora
   `updateFilter("query", …)` sincroniza `searchDraft`.
2. `account-shell.tsx`: cerrar sesión conservaba la pestaña de registro.
   Ahora vuelve a `login` y limpia credenciales del formulario.

**Resultados:** `catalog.spec.ts` **19/19**; `catalog-data.spec.ts` **11/11**;
suite combinada **30/30**. `pnpm --filter storefront typecheck` y
`pnpm --filter @dtc/backend typecheck` aprobados.

### Regresión comercial

`commerce-operations.spec.ts` sobre PostgreSQL efímero del launcher
(`test:integration:http:ephemeral`): **25/25**. Cubre promociones y cupones
(válidos, inválidos, inactivos, elegibilidad, price list, automáticas, envío
gratis, límite de uso y campaña vencida), inventario y concurrencia,
backorder, reserva/liberación, integridad de finalización, rechazo por total o
monto desactualizado, **no duplicación ante finalización repetida o
concurrente**, catálogo gobernado por Medusa, health checks, bootstrap de
staging y ciclo de pedido DEMO con cancelación. No hubo captura ni cobro.

### Bootstrap reproducible desde entorno limpio

- `scripts/bootstrap-dev.ps1` incorpora `-SeedCatalog`: autoriza
  `JOVY_IDENTITY_INIT_AUTHORIZED=1` **solo durante `seed:commerce`**, restaura
  la variable y ejecuta `seed:catalog` de forma idempotente.
- `scripts/bootstrap-lab.mjs` usa `-SeedCatalog` y registra el estado de los
  demos.
- `check-dev-environment.ts`: la ausencia de niveles de inventario solo es
  crítica si alguna variante **publicada** gestiona inventario; los demos en
  borrador con `manage_inventory:true` ya no bloquean un catálogo vendible sin
  stock físico.

`bootstrap-lab.mjs` ejecutó **dos pasadas completas con código 0**. Conteos
finales: 29 productos (25 Jovy publicados + 4 demos en `draft`), 79 variantes,
6 familias, 29 fichas editoriales, 4 opciones de envío, 2 publishable keys,
1 sales channel y 2 regiones. Identidad estable y metadata ajena preservada;
`bootstrap:check` terminó con `issues: []` (el preset Rings quedó como aviso no
crítico).

Brechas de reproducción que permanecen: la publishable key generada no se
propaga a `apps/storefront/.env.local`, el catálogo Jovy requiere el flag
`-SeedCatalog` y el bootstrap sin `-ApplyLegacy` no crea inventario histórico.

### Requisitos concretos para Stripe sandbox y staging

No se ejecutaron; quedan como gates previos, sin auditoría general nueva:

- Claves **sandbox/test** (`pk_test`, `sk_test`, `whsec`) en el backend,
  `JOVY_STRIPE_SANDBOX_ENABLED=true`, proveedor `pp_stripe_stripe` en la región
  MXN y URL de retorno/webhook apuntando al dominio de staging autorizado.
- Base de staging **aislada** (nunca la compartida), migraciones aplicadas,
  `bootstrap-dev.ps1 -SeedCatalog`, key publicable propagada al storefront y
  Stripe CLI o webhook real para eventos.
- Aceptación mínima: pago con tarjeta de prueba y 3DS, rechazo controlado,
  pedido creado una sola vez, webhook repetido idempotente, captura,
  cancelación/reembolso y fulfillment; sin claves live.
- Mientras eso no se acredite, el cobro real y la promoción a producción siguen
  en **NO-GO comercial**.

## Sesión 2026-12-07 — MVP B2C reproducible y preflight Stripe

**Corte:** 2026-12-07. **SHA base:** `091bc63`, rama `dev`. **Resultado:** MVP
B2C de laboratorio reproducible desde cero; validación financiera conectada
**no iniciada** por dependencia externa de webhook. Sin commit ni push.

### Bootstrap reproducible

`scripts/ux-lab.mjs start` cubre la cadena completa sin editar `.env`:
PostgreSQL efímero → migraciones → Store/región/canal/identidad → catálogo →
publishable key → backend/storefront → verificación. La key, la URL y el
secreto de firma se pasan por entorno al proceso del storefront; el servidor
prioriza `MEDUSA_BACKEND_URL`/`MEDUSA_PUBLISHABLE_API_KEY` sobre los
`NEXT_PUBLIC_*` de compatibilidad. `.env.local` no se modifica.

La verificación automática exige: **25 productos**, demos ausentes, producto
`jovy-ositos-surtidos` con **3 variantes**, catálogo/ficha renderizados y una
publishable key incorrecta rechazada. Comandos nuevos: `verify` y el estado
`catalogVerification`; `resume` recupera la key de forma determinista por Store,
canal Jovy y título, sin elegir el primer registro de una lista.

Evidencia:

| Escenario | Resultado |
| --- | --- |
| `start` limpio, run `a5ca829c-503c-4b46-b258-f07891ea1c12` (PG 50686) | 25 productos, 3 variantes, key inválida HTTP **400** |
| `resume` tras borrar `publishableKey`, run `0625a805-cd00-4445-915e-677adaccc2fb` (PG 53183) | Key recuperada y catálogo re-verificado: 25/3/400 |
| `UX_LAB_STRIPE=true`, run `9b8f6cff-c6be-460c-a292-fb97e393054a` (PG 51347) | Región México con `pp_system_default` + `pp_stripe_stripe`; catálogo verificado |

`seed-campaign-e2e.ts` reutiliza una key activa con título `Jovy E2E campaign`
vinculada al canal Jovy; no crea otra al repetir. `seed-commerce-lab.ts`
incluye `pp_stripe_stripe` en la región solo cuando el sandbox está habilitado.

### Configuración automática y aceptación

`apps/storefront/playwright.lab.config.ts` + `test:e2e:lab` ejecutan E2E contra
el laboratorio ya levantado, sin `webServer` ni base compartida.

Prueba focalizada sobre el run limpio `a5ca829c…`:

- catálogo, búsqueda, limpieza y móvil: **PASS**;
- detalle de producto y variantes: **PASS**;
- compra invitado `jovy-ositos-surtidos` → variante 250 g `$65.00` → carrito →
  checkout manual → pedido confirmado: **PASS**.

Resultado **3/3**. No fue necesario corregir variables del storefront.

### Calidad

- `pnpm --filter @dtc/backend typecheck`: **PASS**.
- `pnpm --filter storefront typecheck`: **PASS**.
- `pnpm --filter storefront build`: **PASS** con backend/key del laboratorio.
- `pnpm --filter storefront lint`: **0 errores**, 36 warnings preexistentes.
- `catalog-data.spec.ts`: **11/11**.
- `commerce-operations.spec.ts` en PostgreSQL efímero: **25/25**.
- `git diff --check`: sin errores.

### Cambios locales pendientes

- `scripts/ux-lab.mjs`: verificación automática, comando `verify`, recuperación
  determinista y estado de catálogo.
- `apps/backend/src/scripts/seed-campaign-e2e.ts`: key idempotente por canal.
- `apps/backend/src/scripts/seed-commerce-lab.ts`: proveedor Stripe en región
  cuando el sandbox está habilitado.
- `apps/storefront/playwright.lab.config.ts` (nuevo) y script
  `test:e2e:lab` en `apps/storefront/package.json`.
- `apps/storefront/src/features/commerce/product-purchase.tsx`: limpieza de
  import sin uso.
- `docs/02-CONFIGURACION-LOCAL.md` y este expediente.
- `docs/.obsidian/workspace.json`: cambio local ajeno, preservado sin commit.

### Stripe: listo para conectar o dependencia

Presente en el entorno local: `STRIPE_API_KEY` con prefijo de pruebas,
`STRIPE_WEBHOOK_SECRET` con formato `whsec_`, publishable `pk_test`,
`JOVY_STRIPE_SANDBOX_ENABLED=true`, PostgreSQL aislado, proveedor en la región
MXN, flujo de checkout Stripe existente y `capture:false`. La CLI `stripe` está
instalada.

**No iniciado:** no hay proceso `stripe listen` activo, por lo que el `whsec`
guardado no está sincronizado con una sesión de reenvío vigente y no se ha
demostrado la entrega de webhooks. Tampoco se ejecutaron pago conectado, 3DS,
rechazo, conciliación, captura ni reembolso.

Dependencia concreta: el responsable del sandbox de Stripe debe iniciar
`stripe listen --forward-to http://127.0.0.1:9100/hooks/payment/stripe_stripe`,
entregar el `whsec` de esa sesión al backend y autorizar las transacciones de
prueba. Desarrollo debe inyectar ese secreto en el proceso sin persistirlo en
Git ni en `.env.local`. Hasta entonces, el cobro real sigue **NO-GO**.

## Sesión 2026-12-07 — Stripe sandbox conectado

**Corte:** 2026-12-07. **SHA base:** `43c748f`, rama `dev`. **Resultado:**
compra conectada, webhook, 3DS, captura y reembolso de laboratorio
**EJECUTADOS**; recuperación incierta e idempotencia de reembolso **PARCIALES**.
Sin commit, push ni despliegue.

Laboratorio: run `f5e10c04-d18f-4548-84d8-55aba9f32202`, PostgreSQL efímero
`127.0.0.1:53957`, backend `9100`, storefront `3100`, Stripe sandbox y listener
habilitados con `UX_LAB_STRIPE_LISTENER=true`.

### Cuenta y sesión Stripe

- Cuenta `acct_1UgF7pGkFPmltmtc`, país `MX`, cuenta de **prueba**; las claves
  usadas son `sk_test_`/`pk_test_` y todos los objetos consultados tienen
  `livemode=false`. No se usaron claves ni datos productivos.
- Stripe CLI `1.55.15`; la sesión de CLI y `STRIPE_API_KEY` resuelven a la
  misma cuenta. `charges_enabled=false` en la cuenta de prueba, sin impacto en
  las autorizaciones de test realizadas.
- Listener opcional en `scripts/ux-lab.mjs`: `UX_LAB_STRIPE_LISTENER=true`
  reenvía solo `payment_intent.*` a
  `http://127.0.0.1:9100/hooks/payment/stripe_stripe`. El `whsec` se obtiene con
  `stripe listen --print-secret` (mismo valor que la sesión de listener) y se
  inyecta solo en el entorno del backend; no queda en `.env.local`, estado ni
  logs. `stop` termina el listener.
- La publishable de Stripe se lee de `STRIPE_PUBLISHABLE_KEY` o de
  `apps/storefront/.env.local` (solo lectura) y se pasa al proceso del
  storefront; no se sobrescribe el archivo.

### Compra conectada

Pedido **#1** `order_01M98KB602V8WAWKAMYPN3CJYM`, total `$144.00` MXN (1 × 170 g
`$45.00` + envío `$99.00`), estado `pending`.

| Objeto | Identificador / estado |
| --- | --- |
| Payment collection | `pay_col_01M98KAX0PEP2QWY55PN9G71J4`; `authorized` con `authorized=144`, `captured=0`; tras captura `captured=144`; tras reembolso `refunded=144`, `completed` |
| Payment | `pay_01M98KB6D12E6WKQA88DEVGYEB`; `captured_at` null → `2026-12-07T15:54:59.706Z` |
| Payment session | `payses_01M98KAX32V4PWCN5DEGT6RBHF`, `authorized` |
| PaymentIntent | `pi_3Uk4DOGkFPmltmtc1CNxvWRN`; `requires_capture` → `succeeded`; `amount=14400`, `amount_received=0` → `14400`; `capture_method=manual`; `livemode=false` |
| Vínculo pedido-pago | `ordpay_01M98KB64947Q89WGDT2TTKFJ4` |
| Captura Medusa | `capt_01M98KE9Q32TMERPVFHDFGDNAA`, `144` |
| Reembolso Medusa | `ref_01M98KEATVHMG4YV0CVV3P689X`, `144` |
| Reembolso Stripe | `re_3Uk4DOGkFPmltmtc1sXGDdIT`, `14400`, `succeeded` |

La captura se ejecutó con `POST /admin/payments/:id/capture` (política
`capture:false` intacta) y el reembolso con `POST /admin/payments/:id/refund`.
Stripe y Medusa coinciden en importe (144.00 MXN) y estado final.

### 3DS, rechazo y webhooks

- **3DS satisfactorio:** pedido **#2** `order_01M98KRB0YSX2KZ0TA15FDM2AQ`;
  PaymentIntent `pi_3Uk4KGGkFPmltmtc0UqYhs6a` (`requires_capture`,
  `amount=14400`, `livemode=false`), collection autorizada por `144`, capturada
  `0`. Se completó el reto en el iframe de test de Stripe y el pedido se creó.
- **Rechazo simple:** tarjeta `4000 0000 0000 0002`; la UI mostró «Tu tarjeta
  ha sido rechazada», no se llamó a `complete` y no se creó pedido.
- **3DS fallido:** reto de test con `FAIL`; `POST /api/checkout/complete`
  respondió **400** y no se creó pedido.
- **Firma inválida:** un evento sintético con `stripe-signature` inválida
  recibió **HTTP 200** (Medusa encola el webhook de forma asíncrona), pero la
  sesión permaneció `pending`, sin cambio financiero.
- **Firma válida:** el mismo tipo de evento con HMAC válido sí procesó y movió
  la sesión a `requires_more`; demuestra verificación de firma en el
  procesamiento asíncrono.
- **Reentrega:** replay de `payment_intent.created` y
  `payment_intent.amount_capturable_updated` reales no cambió los conteos
  (`orders=1`, `payments=1`, `refunds=1`) ni el estado `completed`.
- Eventos reales correlacionados: `evt_3Uk4DOGkFPmltmtc1z2X1ydl`
  (`amount_capturable_updated`) y `evt_3Uk4DOGkFPmltmtc1JsrHZCJ`
  (`succeeded`) para #1; `evt_3Uk4TBGkFPmltmtc1eBm90JI` para #2.
- Observación: un evento sintético válido sobre una sesión pendiente produjo un
  vínculo `order_payment_collection` transitorio con `deleted_at`, sin fila de
  pedido persistida. No se contabilizó como pedido; requiere revisión si se
  usan eventos sintéticos en pruebas de aceptación.

### Reintentos y recuperación incierta

- **Reembolso repetido:** segunda solicitud con el mismo `idempotency_key`
  devolvió **400** «no se puede reembolsar más que lo capturado»; no creó un
  segundo reembolso (`refunds=1`). No se obtuvo una respuesta idempotente
  cacheada; la protección es la validación de Medusa antes del proveedor.
- **Finalización con resultado incierto:** se abortó la respuesta de
  `/api/checkout/complete` después de que el servidor creara el pedido. La UI
  ofreció «Consultar estado del pedido», pero el reintento devolvió **404** «No
  hay un carrito activo». La simulación con `route.fetch` puede haber aplicado
  el `Set-Cookie` de borrado.
- **Cierre posterior en laboratorio nuevo** (run
  `7cfd3d7e-3c1b-4f07-b470-d2df82ce96d6`): se conservó la cookie previa al pago y
  se reenvió `POST /api/checkout/complete` tras recibir la confirmación.
  Resultado **200** con el **mismo** pedido
  `order_01M98PFY0X7D4KH552MYVVJW73`; no se duplicó. El 404 anterior era
  artefacto de la simulación, no un defecto del flujo.
- **Evento retrasado:** sobre una sesión `authorized`, eventos sintéticos
  firmados `payment_intent.created` y `payment_intent.requires_action`
  (estados anteriores) no regresaron la sesión; permaneció `authorized`.
- La simulación creó pedidos de servidor no confirmados en UI (display 5–7) en
  la base efímera; se eliminaron con el laboratorio.

### Calidad

- `stripe-sandbox.test.ts`: **28/28**.
- `scripts/ux-lab.mjs`: `node --check` **PASS**.
- `pnpm --filter storefront typecheck`: **PASS**.
- No se repitió la campaña completa de catálogo ni se cambió código de
  storefront/backend; el trabajo se concentró en `scripts/ux-lab.mjs`.
- El laboratorio, listener, backend, storefront y PostgreSQL efímero se
  detuvieron; no quedó laboratorio registrado.

### Cambios locales pendientes

- `scripts/ux-lab.mjs`: opción `UX_LAB_STRIPE_LISTENER`, lectura del secreto de
  firma, inyección al backend, arranque/parada del listener y lectura de
  `STRIPE_PUBLISHABLE_KEY`.
- `docs/02-CONFIGURACION-LOCAL.md` y este expediente.
- `docs/.obsidian/workspace.json`: cambio local ajeno, preservado sin commit.

### Bloqueos y siguiente paso

- La aceptación conectada queda **PASS local** para compra, 3DS, firma de
  webhook, captura, reembolso y reintento de finalización; la repetición de
  reembolso no duplica pero tampoco devuelve una respuesta idempotente
  cacheada.
- No hay staging autorizado; toda la evidencia es local/efímera.
- Siguiente paso independiente: decidir si se requiere una respuesta cacheada
  para reembolsos repetidos (hoy Medusa rechaza la segunda solicitud). Después,
  repetir la matriz de webhooks y reintentos en staging autorizado.
- **Cobro productivo: NO-GO.**

## Sesión 2026-12-07 — contrato de reembolso, candidato y checklist de staging

**Corte:** 2026-12-07. **Base:** `e512be1`, rama `dev`. Sin cambios de código;
solo documentación. Sin commit, push ni despliegue.

### Contrato de reintentos de reembolso

Origen del HTTP 400: `refundPaymentWorkflow` (`@medusajs/core-flows`)
ejecuta `validateRefundPaymentExceedsCapturedAmountStep` antes de detectar un
replay por `idempotency_key`. La validación es intencional (evita
sobrerreembolso); el orden produce 400 aunque la repetición sea idéntica.
El módulo de pagos ya soporta replay: misma clave + mismo importe reutiliza el
reembolso, clave distinta con importe incompatible falla, y una solicitud
pendiente reciente responde conflicto.

Matriz ejecutada en laboratorio Stripe (`pay_01M98QBN17DNGF67F4PM10A7F3`,
captura y reembolso de 144 MXN):

| Caso | Resultado |
| --- | --- |
| Primer reembolso con clave `K` e importe 144 | **200**, `ref_01M98QCBN7ZQNYG446CZ7CC3NX` |
| Repetición `K` + importe 144 | **400** «not allowed to refund more than the captured amount»; sin reembolso nuevo |
| Repetición `K` sin importe | **200** replay; sigue habiendo un solo reembolso |
| `K` + importe distinto (1) | **400**; sin efecto |
| Clave nueva sin importe | **400** del módulo; sin sobrerreembolso |
| Dos solicitudes concurrentes con `K` | una **200** y otra **409**; un solo reembolso `succeeded` |

Consulta sin repetir efectos (verificada): `GET /admin/payments/:id?fields=*refunds`
devuelve `id`, `status` (`succeeded`), `idempotency_key` e importe. El cliente
debe conciliar por clave y estado antes de reintentar. Un reembolso fallido no
se pudo forzar de forma fiable en sandbox; queda **no ejercitado**.

**Conclusión:** no hay falla en el código del proyecto; el 400 es una guarda
intencional de Medusa. No se modifica el flujo financiero. El contrato de
cliente queda: no reintentar a ciegas, consultar `refunds` por clave, y solo
reintentar sin importe si el reembolso previo consta fallido.

### Candidato técnico

- **Código candidato:** `e512be1` (`feat(lab): connect Stripe sandbox listener
  to the isolated lab`), HEAD de `dev`, CI de ese SHA: run **47864886001**,
  conclusión **success**.
- Cambios locales sin commit: este expediente y `docs/.obsidian/workspace.json`
  (ajeno, preservado). No hay cambios de código pendientes.
- El candidato de staging es el mismo SHA más la actualización documental; no
  se le atribuye otro CI.

### Seguridad de publicación

- Repositorio **PUBLIC**; rama `dev` **sin protección** (HTTP 404 de la API).
  No se aplicaron cambios organizacionales ni de protección.
- Falta autorización explícita para: usar el servidor staging, configurar
  endpoints HTTPS, registrar el webhook de prueba, cargar secretos del
  ambiente y proteger ramas.

### Checklist de staging

| Requisito | Estado |
| --- | --- |
| Servidor Docker autorizado | **Pendiente**: se requiere acceso SSH del responsable; `deploy/staging` ya existe |
| Dominio y TLS | **Pendiente**: staging actual usa IP con CA interna; Stripe exige HTTPS público válido |
| PostgreSQL segregado | Preparado en `deploy/staging/compose.yaml` (PostgreSQL propio); no ejecutado |
| Medusa y storefront | Imágenes GHCR por digest definidas; no desplegadas |
| Publishable key | `bootstrap-key` de staging; debe verificarse su token contra el storefront |
| Canal Jovy | `bootstrap-dev.ps1 -SeedCatalog` sobre base staging aislada, no la compartida |
| Región México/MXN | Seed existente; verificar en staging |
| Credenciales Stripe test | Presentes en local; cargar en staging sin versionar |
| Webhook HTTPS de staging | **Pendiente**: registrar en Stripe y usar su propio `whsec`; no el listener CLI |
| Eventos compatibles con Medusa | `payment_intent.*` documentados en el laboratorio |
| Persistencia de medios | Volumen en compose; S3 diferido |
| Backup y restauración real | `backup.sh` existe; restauración **no probada** |
| Logs y alertas | Pendiente de definir en staging |
| Rollback | `deploy/staging/rollback.sh` por digests; no ejecutado |

### Dependencias externas

1. Acceso al servidor staging y autorización de despliegue.
2. DNS del dominio y certificado TLS público (o túnel HTTPS) aceptado por Stripe.
3. Acceso al Dashboard de Stripe sandbox para registrar el endpoint y obtener
   el `whsec` de staging.
4. Autorización para cargar secretos y proteger la rama `dev`/`main`.

### Procedimiento de aceptación en staging

1. Autorizar y verificar servidor, dominio, TLS y branch protection.
2. Desplegar el SHA candidato con `deploy.sh` (migraciones y bootstrap).
3. Verificar `smoke.sh`, key publicable, canal Jovy, región MXN y proveedor
   `pp_stripe_stripe`.
4. Registrar el webhook HTTPS en Stripe con los eventos `payment_intent.*`;
   cargar su `whsec` solo como secreto del ambiente.
5. Ejecutar compra, 3DS, rechazo, firma inválida, reentrega, evento retrasado,
   captura, reembolso y reintento/consulta.
6. Conservar evidencia y confirmar que no hay pedidos, capturas ni reembolsos
   duplicados.
7. Ante fallo, ejecutar `rollback.sh` y detener la aceptación.

**GO comercial:** no declarado. Requiere validación operativa en staging y
autorización de negocio.

## Sesión 2026-12-07 — Docker local completo, pago Stripe y recuperación

**Corte:** 2026-12-07. **Base:** `e512be1`, rama `dev`. **Resultado:** plataforma
completa en Docker Desktop local, compra Stripe sandbox conectada, persistencia
y restauración verificadas. Sin commit ni push.

### Topología ejecutada

- Docker Desktop `4.101.0`, Engine `29.10.1`, contexto `desktop-linux` (named
  pipe local; no SSH ni servidor compartido).
- Proyecto Compose `jovycandy-local`, archivos `compose.yaml` +
  `compose.local.yaml` (nuevo override local).
- Servicios: `postgres` (único que publica puertos), `backend`, `storefront`,
  one-shots `migrate`, `bootstrap-key`, `seed` y `superadmin` opcional.
- Puertos publicados: `5433` PostgreSQL, `9000` Medusa/Admin, `3000`
  storefront. Sin contenedores ajenos detenidos ni modificados.
- Volúmenes: `jovycandy-local_postgres-data`, `_media-data`, `_demo-data`.
  Los volúmenes previos `jovycandy-demo_*` y los de otros proyectos no se
  tocaron.
- Los servicios de aplicación comparten la red de `postgres` para conservar
  las guardas loopback de Stripe y del checkout; no se relajó ninguna
  validación de seguridad.

### Bootstrap y estado comercial

Ejecutado por los one-shots del Compose existente (`migrate`,
`bootstrap-key`, `seed` con `JOVY_IDENTITY_INIT_AUTHORIZED=1`):

- 25 productos publicados y 4 demos en `draft`.
- Región México `mxn` con `pp_system_default` y `pp_stripe_stripe`.
- Store con `jovy_sales_channel_id = sc_01M98RMFDNEPWBC8YNHNQ7920G`.
- Dos publishable keys activas; el storefront recibe la suya por archivo de
  volumen en runtime, sin sobrescribir `.env.local`.
- Admin disponible en `http://localhost:9000/app`.

### Pago Stripe conectado en Docker

Listener `stripe listen` en el anfitrión → `127.0.0.1:9000/hooks/payment/stripe_stripe`.
El `whsec` se obtuvo con `stripe listen --print-secret` y se pasó solo al
entorno del contenedor; no quedó en archivos ni logs.

Compra representativa con tarjeta de prueba y pedido **#1**:

| Objeto | Identificador / estado |
| --- | --- |
| Order | `order_01M98RV30T8PA56Y0EJANG59TZ`, `pending` |
| Payment collection | `pay_col_01M98RTVBXHN03YZ7255AX6RM1`, `authorized`; `amount=144`, `authorized=144`, `captured=0` |
| Payment | `pay_01M98RV3CZ7HAY900EVM8RGJ34`, `pp_stripe_stripe` |
| Payment session | `payses_01M98RTVF6Y24WWDCF9E1WTTDG`, `authorized` |
| PaymentIntent | `pi_3Uk5iOGkFPmltmtc0bK15vZn`, `requires_capture`, `livemode=false` |
| Vínculo pedido-pago | `order_01M98RV...` ↔ `pay_col_01M98RTV...` |

El webhook del listener llegó al backend Docker desde `172.25.0.1`, respondió
**200** y fue procesado (`payment.webhook_received`). La confirmación HTTP no
se tomó como prueba por sí sola: se contrastaron los estados anteriores en
PostgreSQL.

### Persistencia

Comparado antes y después de cada reinicio; se conservaron el pedido
`order_01M98RV30T8PA56Y0EJANG59TZ`, 25 productos publicados, la colección
`authorized|144|144|0`, las dos keys activas, el manifiesto SHA-256 de medios
`5a26503bda5326da2c8cbb0b6a94ed8eb301db4061cce6ab894651d19e3961de` y el hash
de la publishable key `b64e63c439a91985088f0c8ba92231412652ae145890697fa5ce7b99900c9690`.

| Operación | Resultado |
| --- | --- |
| `restart backend` | Datos y medios intactos; backend y storefront 200 |
| `restart storefront` | Datos intactos; catálogo y ficha 200 |
| `restart postgres` | Datos y medios intactos; errores transitorios de conexión en backend y recuperación posterior a `healthy` |
| `up -d --force-recreate` | Datos, medios y key intactos; seed idempotente |

### Backup y restauración

`scripts/docker-local-backup.ps1` descubre volúmenes por etiqueta Compose (no
por nombre fijo), detiene el backend para congelar escrituras, ejecuta
`pg_dump`, y archiva medios y publishable key. El respaldo quedó en
`%LOCALAPPDATA%\JovyCandy\docker-local-backups\20261207T115945Z`
(`postgres.sql.gz`, `media.tgz`, `demo-data.tgz`, `manifest.json`).

Restauración en recursos nuevos `jovycandy-restore_postgres-data` y
`jovycandy-restore_media-data` (contenedor temporal en `55433`):

- Conteos restaurados idénticos: 29 productos, 1 pedido, 2 api keys, 1 pago.
- SHA-256 de medios restaurado idéntico al original.
- Prueba de escritura en el volumen restaurado: correcta.
- Volumen original no se restauró ni se sobrescribió.
- Los volúmenes desechables de restauración se eliminaron tras la comparación;
  el respaldo válido se conserva.

Negativos: un proyecto inexistente falla con «No existe el volumen
postgres-data»; un dump truncado falla en `gzip -t` (exit 1).

### Errores encontrados y correcciones locales

1. El seed falló porque `DATABASE_URL` con `?sslmode=disable` es rechazada por
   la guarda de Stripe («sin parámetros»). Se eliminó solo el parámetro en los
   servicios con Stripe habilitado; el resto conserva su URL.
2. `CmdletBinding` consumía `-d` de `docker compose up -d`. El helper usa
   `$args` para preservar los argumentos.
3. La comparación de restauración rompía por comillas anidadas; ahora usa un
   archivo SQL copiado a ambos contenedores.
4. Un respaldo fallido dejaba un directorio vacío; la creación se movió después
   de descubrir los volúmenes.

### Calidad y pendientes

- Imágenes backend y storefront construidas correctamente; servicios
  `healthy`.
- No se repitieron 3DS, captura y reembolso dentro de Docker porque no cambió
  código financiero y ya están validados en el laboratorio efímero; sí se
  validó el pago conectado representativo y el webhook.
- Listener Stripe y contenedores se detienen al cerrar la sesión; los volúmenes
  persistentes se conservan.
- Staging remoto sigue bloqueado por autorización, dominio/TLS y webhook
  registrado. Repositorio PUBLIC y rama `dev` sin protección.
- **Cobro productivo: NO-GO.**

## Sesión 2026-12-07 — operación postcompra en Docker local

**Corte:** 2026-12-07. **Base:** `e512be1`, rama `dev`. Sin cambios de código;
solo documentación. Sin commit ni push. El stack `jovycandy-local` y sus
volúmenes se conservaron; el pedido histórico #1 no se modificó.

### Ciclo operativo existente (Medusa Admin)

- Pedido **#2** `order_01M98V8A4PKJ01N15HEBHQ1E4J` (cuenta sintética
  `operator+…@jovy.test`): Admin mostró producto, cantidad, total `$144.00`,
  cliente, dirección y estado financiero **`authorized`** (autorizado, no
  capturado).
- Fulfillment con proveedor manual `manual_manual` desde
  `POST /admin/orders/:id/fulfillments` (ubicación `Jovy México Laboratorio`).
- Envío simulado con `POST /admin/orders/:id/fulfillments/:fid/shipments` y
  etiqueta `JOVY-TEST-…` (`tracking_url` de ejemplo). Estado resultante:
  `fulfillment_status = shipped`; no se generó guía real.
- Transiciones inválidas rechazadas: segundo envío **400** «Shipment has
  already been created»; cancelar un pedido enviado **400** «All fulfillments
  must be canceled before canceling an order».

### Estado para el comprador

Con la cuenta autenticada, `/es/cuenta/pedidos` y el detalle muestran
`Pendiente de preparación`, `Pago autorizado` y `Enviado`, con el aviso
correcto de que el importe se cargará al preparar el pedido. El estado usa los
campos oficiales `payment_status` y `fulfillment_status` de Medusa; no se creó
una máquina de estados paralela.

Brecha documentada: la Store API no expone las etiquetas de fulfillment, por
lo que el número de guía no se muestra al comprador. Resolverlo requiere una
decisión logística (transportista/guía) y habilitar campos anidados; no se
implementó.

### Cancelación y casos negativos

Pedido independiente **#3** `order_01M98VFGTJSHFWZZRKH8VV6TY2`, cancelado
desde Admin: pedido `canceled`, `payment_status = canceled`, payment collection
`canceled`. No se ejecutó reembolso porque no había captura. Intentar enviarlo
después: **400** «Order … has been canceled».

### Persistencia

Tras reiniciar solo el backend: pedidos #1/#2/#3, estados de colección,
fulfillment y etiqueta se conservaron; backend y storefront respondieron 200.

### Cambios locales pendientes para revisión

- `compose.local.yaml` (nuevo), `scripts/docker-local.ps1` (nuevo),
  `scripts/docker-local-backup.ps1` (nuevo).
- `docs/02-CONFIGURACION-LOCAL.md` y este expediente.
- `docs/.obsidian/workspace.json`: cambio ajeno, preservado.
- No hay cambios pendientes en backend, storefront ni módulos comerciales.

### Pendiente

- Consulta de pedidos para invitados: la interfaz existente es solo para
  cuentas autenticadas.
- Mostrar guía/seguimiento al comprador cuando exista integración logística.
- Captura manual sigue siendo decisión operativa (`capture:false`); el
  fulfillment de laboratorio funcionó con el pago autorizado.
- Staging remoto y cobro productivo siguen bloqueados; **NO-GO**.

## Sesión 2026-12-07 — postcompra invitado: implementación y bloqueo Docker

**Corte:** 2026-12-07. **Base:** `e512be1`, rama `dev`. Sin commit ni push.
El núcleo Docker validado se conserva; no se borraron volúmenes ni pedidos.

### Implementado

- Enlace firmado de pedido invitado (`/[locale]/pedido/:id?token=…`):
  - token opaco `{ pedido, expiración }` + HMAC-SHA256, 90 días;
  - no contiene correo, importes ni dirección;
  - tras el checkout, la confirmación ofrece «Ver estado actualizado».
- Detalle invitado: productos, cantidades, totales, pago y fulfillment; sin
  correo, teléfono ni dirección. Cancelación explicada sin inventar estados.
- Acceso backend: `/store/orders/:id` acepta sesión de cliente titular o
  `x-order-access-token` firmado; sin token válido responde el mismo **404**.
  Allowlist de campos para no filtrar PII ni datos del proveedor.
- Pruebas: `order-access.test.ts` backend **2/2**, `catalog-data.spec.ts` **12/12**
  (token ausente, manipulado, vencido, otro pedido y otro secreto).
- Typecheck backend y storefront: **PASS**.
- E2E `catalog.spec.ts` ampliado para abrir el enlace y comprobar el 404 con
  token manipulado.

### Estado Docker

La validación Docker de la entrega anterior sigue aprobada (pedidos #1–#3,
fulfillment, persistencia, backup/restore). Sin embargo, el **rebuild final de
backend/storefront no pudo completarse**: Docker Desktop dejó de responder a
`docker ps`/`docker version` y los comandos quedaron bloqueados. Se cancelaron
solo los procesos propios; no se detuvo Docker Desktop ni contenedores ajenos.

Por tanto, el código de postcompra invitado **no está validado aún dentro del
contenedor**: los contenedores pueden seguir ejecutando la imagen anterior. No
se declara PASS de la visita invitada en Docker.

### Pendiente inmediato

1. Reiniciar Docker Desktop de forma controlada en la máquina local.
2. `powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 up -d --build backend storefront`.
3. Repetir el recorrido: compra → confirmación → «Ver estado actualizado» →
   abrir en ventana privada → token manipulado 404 → cambio de estado en Admin
   visible al recargar.
4. Revisar que no haya PII en el detalle invitado.

### Decisiones de negocio pendientes (sin implementar)

- Envío con pago autorizado sin captura; momento y responsable de la captura.
- Transportistas, generación de guías y datos de seguimiento al comprador.
- Política de cancelación, devolución y reembolso.
- Proveedor de correo real para notificaciones; el módulo de avisos existente
  solo registra avisos de cuenta y no envía correo.

**GO comercial: NO.**

## Sesión 2026-12-07 — recuperación Docker y Browse: bloqueo

**Estado:** BLOQUEADO. Sin cambios de código en esta sesión.

- Docker Desktop muestra procesos activos y los puertos `3000`, `9000` y `5433`
  aparecen en escucha, pero `docker version`, `docker ps` y las peticiones HTTP a
  `http://127.0.0.1:9000/health` y `http://localhost:3000/es` agotan el tiempo.
- OpenCode Browse está conectado (Brave, relay `0.3.1`), pero la navegación real
  a `http://localhost:3000/es` quedó en `about:blank` tras 30 s.
- Se cancelaron solo procesos propios; no se reinició Docker Desktop ni se
  detuvieron contenedores ajenos. No se borraron volúmenes.
- No se declara validada la imagen `1ec9ebd` ni el recorrido invitado en Docker.

**Desbloqueo necesario:** reiniciar Docker Desktop manualmente, esperar a que
`docker version` responda y ejecutar
`powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 up -d --build backend storefront`.
Después repetir la navegación real y el recorrido postcompra.

**Reintento 2026-12-08:** tras el reinicio manual de Docker Desktop, el contexto
sigue en `desktop-linux`, pero `docker ps` continúa bloqueado y Browse no pudo
cargar `http://localhost:3000/es` (30 s, `about:blank`). Los puertos siguen en
escucha por el proxy de Docker. Se detuvieron solo procesos propios y la pestaña
de Browse. Sigue **BLOQUEADO**; no se ejecutó rebuild ni se modificó código.

## Sesión 2026-12-08 — Docker recuperado y validación con Browse

**Corte:** 2026-12-08. **Base:** `1ec9ebd`, rama `dev`. Sin commit ni push.
Docker quedó operativo; backend, storefront y PostgreSQL `healthy`.

### Corrección aplicada

La ruta invitada usaba `connection()` para evaluar la caducidad, pero Next 16
respondía 200 y `export const dynamic` rompía el build por incompatibilidad con
`cacheComponents`. Se eliminó la verificación duplicada en la página y se dejó
la autorización/caducidad en el middleware del backend; la página solo renderiza
si la lectura oficial devuelve el pedido. `pnpm --filter storefront typecheck`
y el rebuild de la imagen storefront pasaron.

### Evidencia Browse (Brave real)

- Inicio `/es`: PASS, menú y enlaces visibles.
- Catálogo `/es/catalogo`: PASS, 25 productos, 12 por página.
- Categoría Chamoy: PASS, URL `?categoria=chamoy`, 1 producto.
- Búsqueda `Aros`: PASS, URL `?categoria=chamoy&q=Aros`.
- Ficha `jovy-ositos-surtidos`: PASS; variantes 170/250/500 g, precio y botón.
- Carrito: PASS; `POST /api/cart/items` 200, 2 unidades, drawer coherente.
- Checkout: PASS; datos, envío estándar y pago Stripe test visibles.
- Pago: PASS; confirmación con pedido **#7**
  `order_01M9AVMJH4T6G7MKFYQD2B61QT`, total `$189.00`.
- «Ver estado actualizado»: PASS; abre
  `/es/pedido/:id?token=…`, muestra Pedido #7, productos, pago autorizado y
  total; recarga y pestaña nueva conservan el acceso.
- Seguridad: token válido PASS; ausente, manipulado, de otro pedido y vencido
  muestran la pantalla 404. **Pendiente:** Next responde HTTP 200 con shell 404
  (no expone datos); requiere middleware o ajuste de Next para el código HTTP.
- Cuenta: login, historial, detalle, logout y nuevo login: PASS.
- Admin: login UI **FAIL**. El botón no emite `/auth/user/emailpass`, no hay
  error de consola; API login con `admin@jovy.local` sí funciona y devuelve
  pedido #7 `pending/authorized/not_fulfilled`, total 189 MXN. La UI del Admin
  no se declara validada.

Capturas en `%TEMP%\jovy-validation\`: `catalog.png`, `catalog-mobile.png`,
`guest-order.png`, `checkout-payment.png`, `account.png`, `admin-login.png`.

### Pendientes concretos

1. Admin UI: diagnosticar por qué el formulario no hidrata el submit; API y
   datos son correctos.
2. Código HTTP 404 en la ruta invitada: la pantalla es 404, el status no.
3. Filtro de gramaje en móvil no se repitió tras la navegación de categoría.
4. Staging y cobro productivo siguen fuera de alcance. **NO-GO.**

## Sesión 2026-12-08 — acceso al Admin: causa y corrección pendiente de despliegue

**Causa 1 — correo inválido para el formulario:** el Admin usa
`z.string().email()`; `admin@jovy.local` y `admin@jovy.test` no pasan esa
validación, por lo que el submit no emite petición. Se cambió el default de
`compose.yaml` a `admin@jovy.mx` y se creó el superadmin
`admin@jovy.mx` en la base local. La API `/auth/user/emailpass` responde 200.

**Causa 2 — cookie de sesión:** con `NODE_ENV=production` y
`DEPLOYMENT_ENV=development`, `secureSessionCookie` era `true`; `/auth/session`
respondía 200 sin `Set-Cookie` y `/admin/modules`/`/admin/users/me` devolvían
401. Se corrigió `runtime-configuration.ts` para usar cookie segura solo fuera
de `development`:

```ts
secureSessionCookie: isProduction && deploymentEnvironment !== "development"
```

Se añadió regresión en `runtime-configuration.test.ts` (14/14 PASS) y
typecheck backend PASS.

**Bloqueo de despliegue:** el rebuild de backend falló con
`ERR_SQLITE_ERROR: disk I/O error`; C: quedó con **0 bytes libres**. Se
liberaron artefactos generados (`.next` ~1.1 GB, `.medusa`, `.test-results`);
quedaron ~1.8 GB libres, pero Docker Desktop respondió
`Docker Desktop is unable to start`. No se borraron volúmenes ni contenedores
ajenos. La corrección de Admin **no está desplegada** todavía.

**Acción necesaria:** liberar espacio en C: (mínimo varios GB), reiniciar
Docker Desktop y ejecutar:
`powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 up -d --build backend`.
Después repetir login Admin y verificar que `/auth/session` emite cookie y
`/admin/users/me` responde 200.

## Sesión 2026-12-08 — migración a Docker Engine en WSL y Admin operativo

**Corte:** 2026-12-08. Sin commit ni push. Docker Desktop fue retirado; el
proyecto corre en **Docker Engine 26.1.5 dentro de WSL2 Debian**.

### Migración

- Se montó el VHDX de Docker Desktop en solo lectura y se copiaron **todos los
  volúmenes** (23 reales; los otros dos eran metadatos) al Docker de WSL:
  JovyCandy, `jovyweb*`, `otel*`, `phishing*`, etc.
- La base migrada se arrancó en un contenedor temporal y se verificaron los
  **7 pedidos** (`#1`–`#7`), incluido el cancelado.
- Respaldo adicional:
  `C:\Users\opdatos\AppData\Local\JovyCandy\migration-backup-20261208.tar.gz`.
- Solo existían contenedores de `jovycandy-local`; sus imágenes se
  reconstruyeron. Docker Desktop se desinstaló y se liberaron ~63 GB (C: pasó
  de 0 a ~60 GB libres).

### Operación

- Proyecto `jovycandy-local` sobre volúmenes migrados.
- Puertos originales restaurados: storefront `3000`, Medusa/Admin `9000`,
  PostgreSQL `5433`. Se publican en `0.0.0.0` para que respondan también la
  IP de WSL y la LAN; la URL canónica sigue siendo `localhost`.
- Backend, storefront y PostgreSQL `healthy`.
- `scripts/docker-local.ps1` ahora ejecuta Compose en WSL Debian.
- Keepalive con `jovy-keepalive.service` (systemd en Debian).
- `~/.docker/config.json` de Debian apuntaba a `desktop.exe` como credential
  store (residuo de Docker Desktop) y rompía `docker build`; se reemplazó por
  `{}` con respaldo en `config.json.desktop-backup`.

### Admin

Causa raíz doble:

1. El formulario usa `z.string().email()`; `admin@jovy.local` y
   `admin@jovy.test` son rechazados sin emitir petición. Se cambió el default a
   `admin@jovy.mx` y se creó el superadmin.
2. `secureSessionCookie` era `true` con `NODE_ENV=production` aunque
   `DEPLOYMENT_ENV=development`; `/auth/session` no emitía cookie y
   `/admin/users/me` devolvía 401. Se corrigió a
   `isProduction && deploymentEnvironment !== "development"` con regresión
   14/14.

**Validación Browse:** login Admin `admin@jovy.mx` **PASS**, lista con **7
pedidos**, detalle `#7` con pago **Autorizado**, fulfillment **No cumplido** y
total 189 MXN. Storefront `3000` carga catálogo con 25 productos.

### Ruta invitada y checkout (2026-12-08)

- `apps/storefront/src/proxy.ts` valida el enlace invitado **antes** del
  streaming: sin token, ID malformado o token rechazado por Medusa responde
  **404 real**; un token válido responde 200. Con `cacheComponents` el
  `notFound()` de la página ya no puede cambiar el estado.
- Checkout E2E validado con Stripe test: pedido **#8** por $144.00
  ($45 producto + $99 envío). Webhooks `payment_intent.*` y `charge.succeeded`
  reenviados con 200 por `stripe listen --all-snapshot`.
- Admin muestra el pedido #8 **Autorizado**, **No cumplido**, capturado
  $0.00 y pendiente $144.00 (capture desactivado).
- Bug corregido: el detalle invitado omitía `shipping_total`, mostraba
  "Envío Gratis" y total $144. Se agregó `shipping_total` y `discount_total`
  al allowlist del backend y a `GUEST_ORDER_FIELDS`.

### Recuperación de pedidos invitados (2026-12-08)

Decisión de producto: **no** se exige cuenta para comprar. Se conserva el
checkout invitado y se agrega recuperación del enlace por correo.

- `POST /store/jovy/orders/recover` acepta folio (`#8`, `8`) o ID opaco más el
  correo de la compra. Responde **202 genérico** exista o no el pedido, para no
  filtrar datos; en `DEPLOYMENT_ENV=development` sin proveedor de correo
  devuelve `previewUrl` para probar.
- Envío con Resend si existen `RESEND_API_KEY` y `JOVY_MAIL_FROM`. Límite en
  memoria: 3 solicitudes por IP cada 15 min y 60 s por pedido (pendiente un
  almacén compartido antes de producción).
- Storefront: `/es/pedido/recuperar` y `/api/orders/recover`; enlaces desde la
  confirmación y desde el detalle invitado. El Proxy excluye el segmento
  `recuperar` de la validación de pedidos.

### Desarrollo nativo con PostgreSQL en Docker (2026-12-08)

- Reconstruir imágenes por cada cambio era el cuello de botella. El flujo diario
  queda: `pnpm dev:db` (solo PostgreSQL en 5433) + `pnpm dev` (Medusa y Next.js
  nativos con hot reload). `pnpm dev:db:stop` apaga la base.
- `apps/backend/.env` local apunta a `127.0.0.1:5433/jovycandy_demo`; la
  publishable key del storefront debe ser la activa del backend y
  `JOVY_COMMERCE_SECRET` debe coincidir en ambos.
- `allowedDevOrigins` incluye `localhost` y `127.0.0.1` para que HMR y las
  peticiones RSC no se bloqueen al abrir el sitio desde cualquiera de los dos.
- Los `ERR_EMPTY_RESPONSE` y el 503 de `/api/cart` ocurrían cuando el navegador
  pedía datos mientras los contenedores se reiniciaban o recompilaban. Con los
  procesos nativos estables, `/en`, `/en/cuenta`, `/es/cuenta`, `/api/cart` y
  `/api/account` responden 200; login y registro EN/ES renderizan sin errores
  de consola.
- El primer hit de `/en/cuenta` tras un arranque en frío puede registrar un
  `SyntaxError` transitorio de compilación; las siguientes solicitudes
  responden 200.

### Correos transaccionales (2026-12-08)

- Nuevo subscriber `order.placed` (`jovy-guest-order-confirmation`) envía la
  confirmación del pedido con el enlace firmado de seguimiento. Marca
  `metadata.jovy_confirmation_email_at` antes de enviar para no duplicar
  correos en reintentos del evento.
- `mailer.ts` usa SMTP si existe `SMTP_HOST` y cae a Resend con
  `RESEND_API_KEY`. Sin ambos devuelve `delivered: false`; la recuperación en
  desarrollo expone `previewUrl` solo en ese caso.
- Mailpit local (`pnpm dev:mail`): SMTP `127.0.0.1:1025`, bandeja
  `http://localhost:8025`; no requiere cuenta ni envía correo real.
  Mailtrap y proveedores reales usan las mismas variables SMTP.
- E2E verificado: recuperación del pedido #8 y confirmación del pedido #10
  llegaron a Mailpit con remitente `pedidos@jovycandy.mx`; el enlace del correo
  abre el detalle invitado con pago autorizado.
- Backend unit: 564/564 en 63 suites.

### P0 de diseño aplicado (2026-12-08)

- 404 con marca dentro del locale (`[locale]/not-found.tsx`) y catch-all
  `[locale]/[...rest]` para rutas inexistentes. Los enlaces de pedido
  inválidos se reescriben a `[locale]/pedido/no-disponible` con estado **404**.
- Pie con fondo `#007f7b` y texto blanco sólido: contraste 4.86:1 (antes 2.72).
- Home con pre-roll del logo reducido de 150 a 130svh. El titular y CTA del
  primer viewport los enviará el CMS de Medusa; no se hardcodean en el
  componente.
- Confirmación de invitado muestra “Recuperar mi pedido” en vez de “Ver mis
  pedidos” cuando no hay sesión.
- `id="contenido"` + `tabIndex={-1}` en carrito, checkout, cuenta,
  confirmación, pedido y recuperación; el enlace “Saltar al contenido” mueve el
  foco correctamente.

### Migración de PostgreSQL local a Docker (2026-12-08)

La base con el trabajo histórico estaba en el PostgreSQL nativo de Windows
(18.6, `jovycandy_prototipo_medusa`) y el stack usaba el dataset demo migrado
desde Docker Desktop (29 productos, 11 pedidos).

- Destino: PostgreSQL 16.10 del contenedor WSL. La base anterior se renombró a
  `jovycandy_demo_previous` y se creó `jovycandy_demo` para la restauración.
- `pg_dump` 18 + restauración en 16 eliminando `\restrict`, `\unrestrict` y
  `SET transaction_timeout` (no soportados en 16).
- Conteos verificados: **147 productos, 38 pedidos, 38 clientes,
  344 categorías, 7 opciones de envío**, 206 migraciones (misma última).
- Medios: `apps/backend/static` (2,566 archivos, 247 MB) copiado al volumen
  `jovycandy-local_media-data`; el contenido anterior quedó respaldado.
- Publishable key histórica restaurada (`pk_3a1d7b…`) en el storefront y en
  `demo-data/publishable-key.txt`.
- Superadmin recreado: `admin@jovy.mx` (contraseña fuera de logs).
- El catálogo público muestra **49 productos**: solo 64 de los 132 publicados
  están vinculados al canal de ventas. No se alteró esa visibilidad.
- Respaldos: `%LOCALAPPDATA%\JovyCandy\migration-20261208-local-to-docker`
  (dump limpio, dump de la base demo anterior y medios previos).
- Tras restaurar, la metadata de la tienda venía vacía y los endpoints Store
  devolvían 500 (“Identidad comercial Jovy inválida”). Se ejecutó
  `bootstrap:identity:init` con la publishable key histórica
  (`apk_01M75V7V…`) y el canal `sc_01M75V7V…`; quedó
  `jovy_sales_channel_id` persistido y la key vinculada al canal.
- WSL volvió a detenerse por inactividad cuando terminó el keepalive externo.
  Mientras no exista una tarea programada de Windows, mantener
  `wsl -d Debian -- sleep infinity` activo o relanzar Docker y `pnpm dev`.

### Identidad del login del Admin (2026-12-08)

- Widgets oficiales `login.before` y `login.after` añaden logo, claim y cierre
  de marca; el formulario, la sesión, MFA y SSO siguen siendo de Medusa.
- `login-brand.css` se aplica solo con `body:has(.jovy-login-brand)` y define
  fondo, tarjeta, campos y botón en modo claro y oscuro.
- El avatar y el titular nativos se ocultan por CSS para evitar dos encabezados;
  es la parte más sensible a upgrades de `@medusajs/dashboard`.
- Logo en `src/admin/assets/jovy-logo.png` (PNG transparente).
- Verificado en 1440 y 390 px, modo claro/oscuro, login correcto y error de
  credenciales. Contraste: botón 4.86:1, acento 4.96:1, texto 12.39:1.
- `/reset-password` no expone widgets; se adaptó con el mismo CSS global,
  detectando la pantalla por su enlace a `/login`: cubre solicitud de
  instrucciones, enlace inválido y captura de nueva contraseña. El logo se
  inyecta como data URI para no depender de un asset con hash.

### Correo de restablecimiento del Admin (2026-12-09)

- Medusa **no envía** el correo por sí sola: `generateResetPasswordTokenWorkflow`
  emite `auth.password_reset` con `entity_id`, `actor_type`, `token` y deja el
  envío al proyecto. El Notification Module solo tenía el provider `local`
  (canal feed), así que el reset respondía 201 sin correo.
- Nuevo subscriber `jovy-password-reset`: para `actor_type=user` arma el enlace
  `PUBLIC_MEDUSA_URL/app/reset-password?token=…`, lo envía con el mailer SMTP o
  Resend y avisa si no se entregó. Los actores de tienda se omiten porque el
  storefront aún no tiene ruta de restablecimiento.
- Verificado con Mailpit: el correo llega a `admin@jovy.mx`, el enlace abre la
  pantalla de nueva contraseña con token válido y caduca en 15 minutos.
- Plantilla compartida `renderAdminEmail` (tablas e inline CSS, logo del
  storefront, CTA teal y versión texto) reutilizada por reset e invitaciones.
- Nuevo subscriber `jovy-invite-email` para `invite.created` e `invite.resent`:
  consulta la invitación, arma `/app/invite?token=…` y envía el correo de
  “Crear mi cuenta”. Probado creando y borrando una invitación real.

### Verificación de correo de clientes de tienda (2026-12-09)

- `medusa-config.ts` activa `http.authVerificationsPerActor.customer` para
  `emailpass` + `email`. El Admin (actor `user`) no cambia su acceso.
- El login de un cliente sin verificar responde `verification_required: true`
  con un token **sin actor**; ese token solo autoriza
  `/auth/verification/request` y `/auth/verification/confirm`, nunca una sesión.
- El registro siempre devuelve un token sin actor; el storefront crea el
  cliente con él y luego inicia sesión, que es donde aparece el estado pendiente.
- Nuevo subscriber `jovy-customer-verification`: escucha
  `auth.verification_requested`, omite identidades del Admin y envía el correo
  con la plantilla de marca. El código del provider `token` es un valor
  aleatorio largo (base64url), no un OTP de 6 dígitos.
- El correo prioriza un botón “Confirmar mi correo” hacia
  `/es/verificar?token=…`; el enlace no se consume al abrirlo porque la página
  exige un `POST` explícito (evita que un escáner de correo use el token).
- Storefront:
  - `customer.ts` tipa la respuesta de autenticación y expone
    `requestCustomerVerification` / `confirmCustomerVerification`.
  - `customer-session.ts` guarda el token pendiente en una cookie HttpOnly de
    15 minutos (`jovy_verification`).
  - Rutas nuevas `/api/account/verification/request`,
    `/api/account/verification/confirm` y
    `/api/account/verification/confirm-link`, con límites de intentos.
  - La pantalla de cuenta mantiene la opción de pegar el código, reenviar y
    cambiar correo; si se recarga sin contraseña, tras verificar pide iniciar
    sesión.
  - La página `/verificar` confirma desde el botón y luego enlaza a la cuenta.
- Relleno previo obligatorio: `migration-scripts/backfill-customer-email-verification.ts`
  marcó 34 identidades históricas como verificadas antes de activar la regla;
  sin él, esos clientes habrían quedado bloqueados en el siguiente login.
- Verificado: flujo directo de login → código → confirmación → login con actor,
  correo en Mailpit y E2E de registro con código pegado y con el botón del enlace.

### Correos P0 de cuenta y pagos (2026-12-09)

- **Reset de cliente**: `jovy-password-reset` ya no omite al actor
  `customer`; envía a `PUBLIC_STOREFRONT_URL/es/restablecer?token=…` con la
  plantilla compartida `customer-email.ts`.
- Storefront:
  - `/es/restablecer` pide el correo o, con token, la nueva contraseña.
  - `/api/account/password/request` responde igual exista o no la cuenta.
  - `/api/account/password/reset` valida el token de un solo uso contra Medusa,
    cambia la contraseña, vuelve a iniciar sesión y notifica el cambio.
  - La pantalla de acceso enlaza “¿Olvidaste tu contraseña?”.
- **Confirmación de contraseña cambiada**: ruta de tienda
  `/store/jovy/security/password-changed`, autenticada por la sesión del cliente,
  que solo envía al correo del propio cliente.
- **Pago fallido**: `jovy-payment-failed` escucha `payment.webhook_received`
  (Medusa ignora los fallos), resuelve el carrito por
  `cart_payment_collection`, envía el aviso con enlace al carrito y marca la
  sesión con `metadata.jovy_failure_email_at` para no duplicar en reintentos.
- Verificado con Mailpit: enlace de reset, cambio de contraseña, sesión
  automática y confirmación posterior. E2E de cuenta ampliado con este flujo.
- El aviso de pago fallido depende de un webhook real de Stripe; quedó cubierto
  con pruebas unitarias de plantilla y typecheck, no con E2E.

### Acceso al Admin (2026-12-09)

- `authorizeJovyAdmin` ahora exige al menos un permiso efectivo incluso para
  las lecturas mínimas del shell: una sesión autenticada sin roles recibe 403
  en vez de cargar un panel vacío.
- Auditoría local: 3 usuarios. `admin@jovy.mx` y un usuario histórico tienen
  `superadmin`; `admin@local.test` no tiene ningún rol y queda bloqueado.
- No se activó `authVerificationsPerActor.user`: el formulario email/password
  del dashboard no maneja `verification_required` (solo los flujos SSO/cloud),
  así que activarlo rompería el login del Admin.
- La verificación de identidad del Admin se apoya en la invitación enviada al
  correo (el alta exige el token) más la asignación explícita de rol. Un OTP
  adicional después del login requeriría una página propia dentro del Admin.
- Fase 0 de la gestión por módulos:
  - `PUT /admin/jovy/authz/users/:id` ya no borra las políticas directas si el
    cuerpo omite `policies`; un arreglo vacío sí las elimina.
  - El catálogo agrupa cada recurso en `cms`, `contacts`, `commerce` o
    `settings` para la futura matriz de módulos.
  - Nuevo `GET /admin/jovy/authz/users/:id/effective`: roles, políticas,
    permisos y módulos con sus operaciones permitidas.
  - Verificado con pruebas unitarias de authz (34) y de integración del módulo
    (11), incluida la conservación de un `deny` directo.
- `authorizeJovyAdmin` permite `POST /admin/invites/accept`, la única ruta
  administrativa pública de Medusa además de feature flags. Sin esta excepción,
  una persona invitada no podía aceptar la invitación.
- E2E con navegador real y un usuario temporal con un rol CMS de solo lectura:
  - El sidebar nativo sigue mostrando Pedidos, Productos, Inventario,
    Clientes, Promociones, Precios y Configuraciones; la navegación aún no se
    filtra por permisos.
  - El backend sí bloquea: `/app/products` y `/app/orders` muestran
    “Acceso Denegado”.
  - `/app/jovy/dashboard` carga con el permiso CMS.
  - El usuario temporal y el rol de prueba se eliminaron al terminar.
- E2E con un usuario sin roles: el login responde 200, pero
  `/admin/users/me` responde 403 (“Tu usuario no tiene permisos asignados”) y
  la lectura pública de feature flags sigue en 200. El dashboard no entra.
- MFA TOTP se probó con `admin@jovy.mx` y se desactivó a pedido: no hay
  factores activos y el login vuelve a ser solo correo y contraseña.
  `AUTH_MFA_ENCRYPTION_KEY` queda documentado en `.env.example` para cuando se
  decida activarlo.
- E2E de roles del sistema: la edición directa responde 403, la matriz queda
  deshabilitada, “Restaurar plantilla” solo se habilita con deriva y la
  restauración queda en la auditoría.
- Sidebar filtrado por permisos con el widget `sidebar-permissions` (zona
  `topbar`): consulta `/admin/jovy/authz/navigation` y oculta los enlaces sin
  acceso, conservando grupos padre. El superadministrador sigue viendo todo.
  Es una mejora de UX sobre el DOM del Admin; el backend sigue siendo la
  frontera de seguridad.
- El widget también guarda la última ruta permitida y, cuando la ruta de
  entrada no está autorizada, redirige antes de mostrar el contenido:
  - a la última ruta válida si existe;
  - a `/app/welcome`, una página de bienvenida con los módulos permitidos.
- E2E con usuario restringido: `/app/orders` redirigió a `/app/welcome` sin
  última ruta; después de visitar el dashboard, volver a `/app/orders` regresó
  a `/app/jovy/dashboard` sin mostrar “Acceso Denegado”.
- E2E con un usuario de un solo permiso (`jovy_dashboard:read`): el sidebar
  quedó reducido a “JovyCandy CMS → Dashboard” (18 enlaces ocultos) y el
  superadministrador no perdió ninguna entrada.
- Hallazgo y corrección: los roles del sistema se habían desviado de sus
  plantillas. `cms_viewer` (“Consulta CMS”) tenía 108 permisos, incluidos
  escritura, pedidos y gestión de accesos; `product_viewer` y
  `product_manager` daban `medusa_settings:read` en vez de
  `medusa_sales_channels:read`.
  - Las políticas de los roles del sistema ya no se editan: el servicio las
    rechaza y la UI deshabilita la matriz.
  - `POST /admin/jovy/authz/roles/:id/restore` restaura la plantilla; solo lo
    puede ejecutar un superadministrador y queda auditado como `role_restore`.
  - La UI muestra “Plantilla modificada” por comparación exacta de permisos.
  - Los tres roles se restauraron y hoy los roles del sistema coinciden con
    sus plantillas.

### Pendientes

- Stripe CLI debe apuntar a `http://127.0.0.1:9000/hooks/payment/stripe_stripe`
  con `--all-snapshot` (la CLI 1.55 exige `--events` o `--all-*`).
- Staging y cobro productivo **NO-GO**.

### Resueltos después del corte

- Keepalive permanente con `jovy-keepalive.service` en Debian.
- `docker-local-backup.ps1` adaptado a WSL; backup y restore verificados con
  conteos y SHA-256 coincidentes.
- Puertos originales restaurados (`3000/9000/5433`) publicados en `0.0.0.0`.
- Credential store `desktop.exe` eliminado de `~/.docker/config.json`.
