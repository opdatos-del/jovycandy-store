# Análisis de causa raíz — bloqueo HTTP 504 en campañas E2E

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** causa local cerrada; regresión sobre la línea base vigente pendiente
**Alcance:** runner E2E de `apps/storefront`, no la aplicación desplegada.
**Referencias:** [D19 histórico](../13-refinamiento-v3/diagramas/procesos/D19.svg), [D40 comparativa](../13-refinamiento-v3/diagramas/procesos/D40.svg), [QA](RESULTADOS.md), [continuidad](../../CONTINUIDAD-CONSOLIDACION-JOVYCANDY-3.0.md).
**Limitaciones:** no se afirma un deadlock de PostgreSQL; no se generaliza a todos los HTTP 504 de servidores remotos.

## Hecho observado

El 3 de diciembre de 2026 el checkout respondía `200`, pero la lectura inmediata de pedidos fallaba. Las dos campañas registradas terminaron **11/14** y el BFF devolvió **504 a los 12.5 s y 12.1 s**. El endpoint congelado no fue siempre el mismo:

- `GET /api/account/orders?limit=1`;
- `POST /api/cart/promotions`;
- `POST /store/carts`;
- otras etapas con menos frecuencia.

El patrón no encajaba con un error de regla comercial: el pedido ya existía y el mismo flujo podía completar en otra corrida. La investigación inicial no capturó estado de pool, locks ni workflow durante la espera; por eso **D19 no declara deadlock** y conserva el incidente como observación histórica.

## Investigación

| Línea | Resultado |
|---|---|
| PostgreSQL | 70 muestras sin SQL prolongado ni bloqueos persistentes. |
| Event loop | Una petición registró 36 ms de trabajo y `finish 200` 17.873 s después; sin latidos de 2 s durante la espera. |
| Workflow | No se capturó un workflow comercial concreto bloqueado. |
| Instrumentación | Agregar trazas en la sexta corrida adelantó el fallo del test 12 al 8; el volumen de logs cambiaba el punto de congelamiento. |
| Logs Medusa | 69.083, 69.321 y 70.764 bytes en las corridas cuarta, quinta y sexta, cerca de 64 KiB más salida inicial. |
| Endpoint | Variaba con el volumen de logs, no con una operación SQL concreta. |

## Causa

`run-campaign-e2e.cjs` arrancaba Medusa y Next con `stdout`/`stderr` como `pipe` hacia streams de archivo en el proceso padre. Después ejecutaba Playwright con `spawnSync`, que bloquea el event loop del padre y deja de drenar esos pipes. Al llenarse el buffer del sistema, el hijo se bloqueaba al escribir. La etapa congelada dependía de cuánto log había acumulado.

La corrección está en `apps/storefront/scripts/campaign-logged-process.cjs`: abre el archivo de log, pasa el descriptor directamente a `spawn` para ambos streams y lo cierra en el padre tras arrancar el hijo. No cambia Medusa, checkout, subscribers, aserciones ni timeouts.

## Evidencia de cierre local

- `campaign-logged-process.test.cjs`:
  - un hijo escribe más de 2 MiB mientras el padre ejecuta un `spawnSync`;
  - dos servidores sintéticos atienden tres solicitudes cada uno con más de 6 MiB por archivo;
  - respuestas `200`, hijos terminados y directorio eliminado.
- Tres campañas independientes completas:
  - `bdeda3d1-45b5-475c-aebe-bda911977a6d`: 14/14, 2.5 min.
  - `54f38845-e180-4bf7-a509-d6a3db4d3af4`: 14/14, 1.9 min.
  - `c9b5879d-ad9e-4f21-bd6b-3dfa0dcfee0e`: 14/14, 2.6 min.
- Limpieza verificada: PostgreSQL efímero detenido, puertos cerrados y directorios de ejecución eliminados.
- Informes locales en `LOCALAPPDATA/JovyCandy/integration-runs/reports/<runId>.json`.

## Comparativa

| Antes | Después |
|---|---|
| Hijos escriben a pipes. | Hijos escriben a un descriptor de archivo. |
| Padre bloqueado por `spawnSync`. | Padre ya no depende de drenar pipes. |
| Buffer lleno; hijo bloqueado. | Log directo sin buffer de pipe. |
| 504 variable según volumen. | Campañas estables 14/14. |

La comparación visual está en [D40](../13-refinamiento-v3/diagramas/procesos/D40.svg). D19 se conserva como incidente histórico y no se reescribe.

## Límites y riesgos residuales

- La causa demostrada es del **runner local**; no se extiende a staging, producción ni a un 504 de otro servidor.
- No se repitió una campaña 14/14 sobre la línea base `cf44962` en esta campaña documental; es una regresión pendiente.
- En fallo, el runner conserva logs sin límite de tamaño ni rotación; es un riesgo operativo para laboratorios largos.
- El test de backpressure no mide memoria máxima ni crecimiento de disco a largo plazo.
- No se declara que el 504 post-orden de la aplicación esté cerrado en todos los ambientes.

## Reproducción

```powershell
cd apps/storefront
node --test scripts/campaign-logged-process.test.cjs
pnpm test:e2e:campaign
```

La campaña requiere PostgreSQL efímero, puertos libres y variables de laboratorio. No apuntar a la demo compartida.
