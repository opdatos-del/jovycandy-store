# Validación de backup y restauración

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** laboratorio local validado; staging no ejecutado
**Alcance:** PostgreSQL, medios y datos de demo; restauración en destino aislado.
**Referencias:** [backup local](../../../scripts/docker-local-backup.ps1), [backup staging](../../../deploy/staging/backup.sh), [prueba de laboratorio](../../../apps/backend/integration-tests/verify-backup-restore-lab.cjs).
**Limitaciones:** no se declaran RPO/RTO; no se restauró la demo compartida.

## Componentes

| Componente | Origen | Validación |
|---|---|---|
| PostgreSQL | `pg_dump` + gzip | `gzip -t`, restauración en base aislada y conteos. |
| Medios | `media-data` | `tar -tzf`, extracción, SHA-256 de manifiesto. |
| Demo data | `demo-data` | Incluye publishable key; no se publica. |
| Staging | `postgres`, `media-data`, `redis-data`, `staging-data` | Script y prueba de composición; no ejecución remota. |

## Corrección del volumen multimedia

El backup de staging usa `jovycandy-staging_media-data`, no un volumen inexistente. `backup-volumes.test.cjs` compara los volúmenes declarados en `compose.yaml` con los archivados por `backup.sh`; falla si falta `media-data`, `redis-data` o `staging-data`. La prueba se ejecuta en CI dentro de “Validar artefactos de staging”.

## Laboratorio local

`verify-backup-restore-lab.cjs` crea un clúster PostgreSQL 18 local en Windows, un directorio de medios con nombres Unicode/espacios, un `pg_dump` comprimido, un `tar` y una base de restauración separada. Comprueba:

- gzip/tar válidos y corrupción rechazada;
- base faltante rechazada;
- destino no vacío rechazado;
- archivos restaurados con el mismo SHA-256;
- filas restauradas (`lab_product` + `lab_order`);
- clúster detenido y raíz eliminada.

Resultado histórico: **3 archivos, 2 filas, PostgreSQL detenido y directorio eliminado**. No es una ejecución de `backup.sh` de staging.

## Backup local Docker

`scripts/docker-local-backup.ps1`:

1. descubre volúmenes por etiqueta Compose (o nombre determinista migrado);
2. detiene el backend para congelar escrituras;
3. ejecuta `pg_dump | gzip`;
4. archiva medios y `demo-data`;
5. calcula SHA-256 del manifiesto de medios;
6. reinicia el backend;
7. restaura en un proyecto/volúmenes desechables y compara conteos de `product`, `order`, `api_key` y `payment`.

No sobrescribe los volúmenes originales. La restauración usa `restore-only-password` y recursos con prefijo `jovycandy-restore`.

## Staging

`deploy/staging/backup.sh` archiva PostgreSQL, medios, Redis y `staging-data`, con `umask 077` y `gzip -t`. No incluye restauración, cifrado, off-site, retención ni prueba de escritura concurrente. El propio script advierte que no se declara validado hasta restaurarlo en una base/volumen aislado.

## Separación de alcances

| Alcance | Estado |
|---|---|
| Restauración local del laboratorio | Validada con PostgreSQL 18 y archivos sintéticos. |
| Backup/restore Docker local | Implementado; no se ejecutó de nuevo en esta campaña. |
| Staging | Script preparado; no desplegado ni restaurado. |
| Producción | No definido. |

## Pendientes

- Cifrado en reposo y en tránsito.
- Copia off-site y retención.
- Restauración en staging y rollback operativo.
- Consistencia durante escrituras concurrentes.
- RPO/RTO medidos.
- Prueba de restore con los cuatro volúmenes de staging.

## Límites

- No se afirma que las pruebas de `pg_dump`, `psql`, `gzip` y `tar` ejecutaran `backup.sh` completo.
- No se realizaron nuevas restauraciones sobre la demo compartida.
- No se declara recuperación garantizada ni tiempos medidos.
- El backup local detiene el backend; no es un respaldo online sin ventana.
