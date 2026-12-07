# JovyCandy 3.0 — Ecommerce Core DEV Baseline

**Estado: EN IMPLEMENTACIÓN. Dictamen provisional: NO-GO.**

## Verificación local del 2026-12-05

Sobre `dev` en `86b403f2ab04b8eba42b59f6781b6a0fd69a1e90`, antes de
incorporar el diagnóstico local del runner:

- Dos campañas aisladas consecutivas terminaron **11 PASS, 1 FAIL, 2 sin
  ejecutar**. La compra autenticada creó el pedido, pero las lecturas posteriores
  de `/store/orders` quedaron abiertas en el backend y el BFF respondió 504.
  La primera falló en el listado (`limit=6`); la segunda, sin pruebas concurrentes
  de backend, falló ya en el resumen (`limit=1`). Recompra no se alcanzó.
- Run IDs: `de7b9610-8346-460f-a73f-04d652a0b26a` y
  `eaf11490-270a-4f60-9626-60ec5d8711d8`. Ambos runners detuvieron backend,
  storefront y PostgreSQL; conservaron evidencia local de fallo.
- La segunda corrida capturó diez sesiones PostgreSQL `idle/ClientRead`,
  sin bloqueadores ni consultas activas al terminar Playwright. Esta captura
  tardía **no descarta** bloqueos SQL durante la petición; tampoco demuestra
  un deadlock. Falta observación durante el timeout y aislamiento del proceso.
- `test:unit` backend: 552/552; `test:scripts` storefront: 16/16; lint
  storefront: 0 errores y 36 advertencias. Auditoría `pnpm audit --prod
  --audit-level high`: 5 moderadas, sin críticas ni altas. Gitleaks no está
  disponible localmente. El run CI
  [47547470384](https://github.com/opdatos-del/jovycandy-store/actions/runs/47547470384)
  del SHA `86b403f` aprobó cinco jobs, incluidos Gitleaks, auditoría,
  integración HTTP, módulos, build y unitarias. No incluye campaña E2E ni
  valida staging; tampoco cierra por sí mismo el incidente histórico.

Este corte registra el fallo previo a la corrección del runner. La causa
identificada y las tres campañas locales posteriores de 14/14 están en el
[expediente de continuidad](CONTINUIDAD-CONSOLIDACION-JOVYCANDY-3.0.md).
Ese resultado de laboratorio no acepta la release ni valida staging/producción.

**Pre-release / Development Baseline — Not Production Ready.** El alcance propuesto
no autoriza ventas públicas, pagos reales, despliegue ni certificación de seguridad.
La inclusión de Stripe Sandbox continúa siendo obligatoria; su exclusión requiere
aceptación explícita, que todavía no existe.

## Referencia y gobierno

**Incremento local del 2026-12-02 sobre `1190f5e`:** se bloquean cambios
efectivos del canal de un carrito mediante el hook de validación de Medusa.
La prueba HTTP focalizada confirmó el rechazo y que el canal persistido no
cambió; la suite comercial total sigue fallando 8/9 por aislamiento entre
canales. La identidad comercial, cobertura completa y Entrega A permanecen
pendientes. Ver documento 108.

**Prototipo posterior sobre `c32f9d8`:** resolver experimental de identidad
probado solo con dobles unitarios; sin integración ni cambio de política.
El canal independiente y la Entrega A siguen pendientes. Ver documento 108.

Una prueba posterior en PostgreSQL efímero verificó lectura de metadata Store
y rechazo de un canal inexistente. No verifica autorización administrativa ni
aplica aún el resolver a la política comercial. Ver documento 108.

El middleware de preparación de pago comprueba en cambios locales que la key
incluya el canal persistido del carrito. Pruebas HTTP focalizadas de key
incorrecta y pago manual elegible aprobaron; no autentica al comprador ni
resuelve el aislamiento multicanal. Ver documento 108.

Un incremento local reserva la escritura HTTP de metadata de Store al
administrador global; la prueba HTTP focalizada pasó. No es una solución de
visibilidad multicanal ni cubre invocaciones internas. Ver documento 108.

- Rama inicial: `dev`; commit base local y remoto comprobado:
  `3355a3cb675fa2a9551dbe609b414fc5e53f1c56`.
- Referencia publicada verificada el 2026-12-02: `dev` y `origin/dev` apuntaban
  a `1190f5ed0db3376da52fb78bfce1ef9774ea29a1`. No está aceptado como baseline.
- Tag propuesto: `v3.0.0-dev.1`. No se encontraron tags locales ni remotos en la
  consulta inicial. No creado; debe apuntar al commit aprobado y probado.
- CI inicial: [46886972539](https://github.com/opdatos-del/jovycandy-store/actions/runs/46886972539),
  fallido en auditoría de dependencias. Integración HTTP, módulos, build y tipos
  Medusa, y tipos/lint/unitarias aprobaron en esa ejecución. No es evidencia del
  candidato local.
- CI de `1190f5e`: [46901474725](https://github.com/opdatos-del/jovycandy-store/actions/runs/46901474725)
  terminó con fallo. Secretos y dependencias, tipos/build, módulos y
  tipos/lint/unitarias aprobaron; HTTP terminó con 1 prueba fallida,
  115 aprobadas y 3 omitidas. La prueba de canal independiente esperaba 200
  en el detalle de producto y recibió 404.
- GitHub devolvió «Branch not protected» para la protección clásica de `main` y
  `dev`, y lista vacía de rulesets del repositorio. No se verificaron posibles
  reglas heredadas de organización ni permisos efectivos de merge o despliegue.
  Recomendar checks requeridos, PR y revisión, bloqueo de force-push y control
  de despliegues; cualquier cambio administrativo requiere autorización.

## Alcance propuesto y arquitectura

Monorepo pnpm con Medusa v2, Admin y módulos editoriales propios, storefront
Next.js y PostgreSQL. Comercio, inventario y pedidos permanecen en Medusa; CMS
administra contenido y decisiones editoriales. No se incluye rediseño, B2B,
facturación, transportista real ni infraestructura productiva.

La siguiente tabla no sustituye la aceptación final: «parcial» indica funcionalidad
existente sin cobertura final de esta release; «pendiente» no significa inexistente.

| Área | Estado para la release | Evidencia o gate pendiente |
| --- | --- | --- |
| Productos, variantes, categorías, colecciones, MXN, Price Lists y promociones | Parcial | Regresión final de catálogo y precios |
| Inventario, reservas y cancelaciones | Parcial | Última unidad, concurrencia y liberación aisladas |
| Carrito, checkout y pedidos | Parcial | Campaña completa y pedido único |
| Cuenta, direcciones, favoritos, listas, avisos y reposición | Parcial | Campaña y comprobación final |
| Hero, banners, Casa Jovy, eventos, novedades y lanzamientos | Parcial | Matriz CMS y estados de publicación |
| Logos, categorías editoriales, fichas, imágenes y efectos | Parcial | Relaciones y paridad editorial; refinamiento visual fuera de alcance |
| PostgreSQL, migraciones y bootstrap | Parcial | Reconstrucción e idempotencia en base efímera |
| Medusa API/Admin y storefront | Parcial | Smoke tests y builds del candidato |
| Health checks, revalidación y CI | Parcial | Revalidación HMAC y CI remoto del commit candidato |

## Bloqueos de seguridad comercial y pagos

El middleware experimental filtra las rutas nativas de listado y detalle antes de
paginar; la suite HTTP anterior comprobó siete casos en PostgreSQL efímero. No se
demostró cobertura de `/store/search`, relaciones, aislamiento por canal,
concurrencia ni escalabilidad. Afecta actualmente a todas las claves Store. No
representa privacidad comercial completa; ver [documento 108](108-CIERRE-SEGURIDAD-COMERCIAL-CI-STRIPE-DEV.md).
Una prueba nueva en base efímera confirmó que el segundo canal recibe 200 antes
de la restricción y 404 después; la prueba queda fallando hasta corregir el
aislamiento. La solución final y las métricas de carga siguen pendientes.

Incremento posterior: con `JOVY_SALES_CHANNEL_ID` configurado, un cambio
experimental usa los canales autorizados por la clave para distinguir el canal
independiente; suite HTTP 8/8 en base efímera. Falta validar que el ID configurado
sea realmente el canal Jovy: una configuración incorrecta puede provocar fuga.
No se cubren búsqueda ni relaciones y la enumeración por petición permanece.
Una comprobación posterior evita omitir el filtro si el ID configurado no existe;
prueba focalizada aprobada. Un ID erróneo que sí exista sigue sin detectarse.
Integración del módulo de catálogo: 6/6 en PostgreSQL efímero.

El bypass por canal se retiró posteriormente porque la existencia del ID no
prueba que sea el canal Jovy. Se conserva el filtro restrictivo global, con
impacto conocido en otros canales; aislamiento por canal y prueba asociada
siguen pendientes. No se declara privacidad comercial completa.

La validación de carrito en middleware de pagos no demuestra atomicidad con
Stripe ni protección de invocaciones directas de workflows. No cancelar ni
duplicar autorizaciones inciertas. Compra conectada, webhook genuino, rechazo,
3DS, conciliación y pedido único siguen pendientes en Stripe test mode con
`capture: false` y base efímera. Pago manual es una herramienta de laboratorio.

## Dependencias y validación local inicial

Sobre el commit base más el cambio local de lockfile generado por pnpm:

- `pnpm update -r --depth 99 --lockfile-only cross-spawn minimatch zod`:
  `cross-spawn` 7.0.6 → 7.1.2, `minimatch` 11.0.5 → 11.0.10 y `zod`
  4.2.0 → 4.6.7 en la rama afectada. No se modificó `pnpm-workspace.yaml`.
- `pnpm install --frozen-lockfile`: aprobado.
- Auditoría completa: **3 altas y 10 moderadas**; auditoría de producción:
  **3 altas y 7 moderadas**. Las tres altas restantes son de `react-router`
  7.18.2, transitivo de `@medusajs/dashboard@2.22.6`. No hay excepción aceptada.
  Las moderadas requieren evaluación; el alcance real de explotación no se ha
  establecido. Auditorías fallan por las altas.
- Unitarias backend: 54 suites y 505 pruebas aprobadas; Jest terminó con
  `--forceExit`. Typecheck backend y storefront aprobados.
- Build backend y Admin: aprobado, con 46 advertencias de lint. Build storefront:
  aprobado; durante la generación se registró que no se pudo consultar
  Novedades. Esto no valida CMS conectado.

Estas comprobaciones son parciales y no sustituyen integración, campañas,
revisión de seguridad ni CI del commit candidato.
La integración HTTP posterior a instalación frozen falló al cargar un validador
Admin por resolución de `zod`; `NODE_PATH` temporal permitió ejecutar la prueba
del canal, pero no constituye una solución reproducible. La actualización
coordinada a Medusa/Dashboard 2.23.x y su compatibilidad con React 19 no han sido
validadas; las tres altas siguen abiertas.

Posteriormente, agregar `zod@4.6.7` como dependencia raíz permitió ejecutar la
suite HTTP sin `NODE_PATH`; instalación frozen también pasó. No se modificó
`pnpm-workspace.yaml`. El resultado no valida la compatibilidad de Admin con una
versión corregida de React Router.

La dependencia directa `react-router-dom` del backend se actualizó a 7.18.5;
Dashboard sigue trayendo 7.18.2 y la auditoría real conserva tres altas. Un
experimento en copia aislada con override de Dashboard reportó cero críticas y
altas; build backend/Admin y typecheck pasaron en esa copia, pero la interacción
funcional con Admin no se probó ni se aplicó el override protegido al repositorio.
La autorización y validación funcional continúan pendientes; ver documento 108.

**Actualización posterior:** el usuario autorizó el override acotado para
Dashboard y se aplicó en el workspace real. Auditoría completa: 0 críticas,
0 altas, 7 moderadas; producción: 0 críticas, 0 altas, 4 moderadas. Builds,
typechecks, 505 unitarias backend e integración focalizada de catálogo 6/6
pasaron. El Admin interactivo, los conflictos de peer dependencies y el CI
remoto del candidato siguen pendientes; ver documento 108.
La integración HTTP comercial posterior al override terminó 7/8: falla el
aislamiento del canal independiente, problema de visibilidad aún abierto.

## Gates de aceptación pendientes

1. Visibilidad y pagos seguros para el canal Jovy, sin rutas públicas conocidas
   que eludan la política y con recuperación documentada de resultados inciertos.
2. Auditorías sin críticas o altas no resueltas, o excepción explícita y
   fundamentada del responsable; moderadas evaluadas.
3. Integraciones HTTP y módulos, campaña comercial 14/14 repetida en laboratorios
   limpios, inventario, CMS, revalidación y Stripe incluidos.
4. Builds, typechecks, lint, escaneo de secretos, accesibilidad prioritaria,
   mediciones representativas y revisión del diff del candidato.
5. Bootstrap repetible, capturas visuales reproducibles y documentación final.
6. Commit autorizado, CI verde sobre ese SHA y aprobación antes del tag.

Los resultados de campañas, capturas, métricas y accesibilidad de este candidato
están pendientes. No inferir percentiles de producción de mediciones locales.

## Límites DEV y decisiones futuras

CFDI, transportistas, ERP/WMS definitivo, Redis/S3 productivos, correo real,
observabilidad desplegada, analítica, fidelización y Kubernetes no forman parte
de este baseline. Su exclusión no implica preparación productiva. Autoridad
definitiva de inventario y diseño visual se decidirán en etapas posteriores.

Tras aprobación y publicación del marcador se propone la rama
`design/storefront-refinement` desde el SHA aceptado. Debe conservar contratos,
precios, inventario, carrito, pagos, pedidos y autenticación.

## Notas de versión provisionales

- **Consolidado propuesto:** base ecommerce Medusa, CMS y storefront DEV.
- **Seguridad:** controles comerciales y de pagos existentes; cobertura completa
  y auditoría de dependencias aún pendientes.
- **Pruebas:** ver gates anteriores; ningún recorrido conectado Stripe se declara
  aceptado.
- **Limitaciones:** uso DEV aislado; no lista para producción ni cobros.

Commit previsto: `chore(release): stabilize ecommerce core dev baseline`.
No ejecutar commit, push, tag ni GitHub Release sin autorización explícita.

## Incremento 2026-12-02 — Identidad Jovy y gate multicanal

**Estado: PARCIAL. Dictamen: NO-GO.**

- Identidad Jovy inicializada por bootstrap efímero e idempotente (run `e058c109-086b-44e5-a61e-6dde963cfab0`), con `bootstrap:identity:check` read-only.
- Gate multicanal y superficies públicas: suite comercial 12/12; búsqueda, etiquetas, tipos, colecciones, categorías y variantes cubiertas; `commerce-operations` 21/21; `authz` 18/18; catálogo 6/6; unitarias focalizadas 68/68.
- Typecheck y build backend OK; auditoría sin nuevas críticas ni altas (7 moderadas, 4 de producción).
- Criterios abiertos: bootstrap completo sin legacy, validación funcional del Admin, Stripe Sandbox, campaña 14/14, CI remoto del SHA final y decisión del marcador `v3.0.0-dev.1`.
- Sin commit, push, tag ni despliegue.
## Consolidación Entrega A — 2026-12-02

**SHA publicado: `c25b7c6d1b524bac6c54e81775fbdb4684fa3da1`. Dictamen: ENTREGA A APROBABLE.**

- CI remoto verde en run `46934235259`: cinco jobs aprobados. HTTP 121 aprobadas, 3 omitidas, 124 totales; módulos 47/47; unitarias 546/546.
- La corrección `test(ci): authorize Jovy identity init in ephemeral legacy suites` limita la autorización a PostgreSQL efímero o servicio CI descartable y restaura el entorno.
- Controles aprobados: identidad/multicanal 12/12; operaciones comerciales 21/21; autorización 18/18; catálogo 6/6; unitarias focalizadas 68/68; Admin E2E 6/6; build y typecheck OK.
- Dependencias: 4 moderadas de producción, 0 críticas y 0 altas; peers conocidos sin impacto demostrado en build/typecheck.
- Rendimiento: con 1.000 productos restringidos, helper ~330 ms y listado ~72 ms; sin bloqueo para la baseline actual.
- Entrega B (Stripe conectado, atomicidad, campaña 14/14) y Entrega C (CMS, capturas, bootstrap de release, marcador) permanecen fuera de este dictamen.
## Incremento Entrega B — 2026-12-02

**Estado: ENTREGA B PARCIAL. Release completa: NO-GO.**

- Integridad de pago implementada en el hook de finalización y probada: 6/6 unitarias, `commerce-operations` 23/23, comercial 12/12.
- Finalización repetida y concurrente: un solo pedido por carrito. Inventario concurrente: 2 unidades reservadas de 3 solicitudes.
- Stripe test mode: credencial válida (`livemode=false`) y `capture:false`; faltan PaymentIntent conectado, webhook firmado, 3DS, rechazo y resultado incierto.
- Campaña comercial: 11/14; bloqueo en notificaciones de cuenta después de la orden. Dos escenarios no se ejecutaron por el modo serial.
- Typechecks y builds backend/storefront OK; scripts storefront 16/16; auditoría 4 moderadas de producción, 0 críticas/altas.
- Sin commit/push: CI remoto de Entrega B pendiente.
## Incremento B1 — notificaciones post-orden (2026-12-02)

**Estado: ENTREGA B1 PARCIAL. Release completa: NO-GO.**

- Causa raíz: el workflow de aviso dentro del evento `order.placed` bloqueaba consultas posteriores de pedidos/carrito ~19 s.
- Corrección local: subscriber con servicios de módulo, sin lock transaccional, idempotencia por `event_key`, respuesta GET explícita y cachés breves de cuenta.
- Evidencia: aviso insertado en 14–28 ms; GET de avisos 200 con el aviso; campaña aún 11/14 por esperas en creación/lectura de carrito, no por notificaciones.
- No se alcanzaron dos ejecuciones 14/14. Sin commit/push; CI de B1 pendiente.
## Incremento B1.1 — bloqueo post-orden en carrito (2026-12-03)

**Estado: ENTREGA B1 PARCIAL. Release completa: NO-GO.**

- Avisos post-orden corregidos y GET operativo; el fallo restante es independiente.
- `POST /store/carts` no completa tras la orden y el storefront devuelve 504; también se observaron esperas en carrito/región.
- Campaña: 11/14; no se alcanzaron dos ejecuciones 14/14.
- Sin commit/push; CI de B1.1 pendiente.
