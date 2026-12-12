-- Limpieza segura del demo JovyCandy.
-- Requiere respaldo previo de la base.
-- Idempotente: se puede ejecutar más de una vez.

BEGIN;

-- 1. Vínculos de familia de productos eliminados (demo Medusa).
UPDATE jovy_catalogue_jovy_product_family_product_product l
SET deleted_at = now()
FROM product p
WHERE l.product_id = p.id
  AND p.deleted_at IS NOT NULL
  AND l.deleted_at IS NULL;

-- 2. Fichas editoriales de productos eliminados.
UPDATE jovy_product_editorial e
SET deleted_at = now()
FROM product p
WHERE e.product_id = p.id
  AND p.deleted_at IS NOT NULL
  AND e.deleted_at IS NULL;

-- 3. URLs multimedia internas -> gateway público del demo.
UPDATE product
SET thumbnail = replace(thumbnail, 'http://localhost:9000', 'http://10.110.110.19:8080')
WHERE thumbnail LIKE 'http://localhost:9000/%';

UPDATE image
SET url = replace(url, 'http://localhost:9000', 'http://10.110.110.19:8080')
WHERE url LIKE 'http://localhost:9000/%';

UPDATE cart_line_item
SET thumbnail = replace(thumbnail, 'http://localhost:9000', 'http://10.110.110.19:8080')
WHERE thumbnail LIKE 'http://localhost:9000/%';

UPDATE order_line_item
SET thumbnail = replace(thumbnail, 'http://localhost:9000', 'http://10.110.110.19:8080')
WHERE thumbnail LIKE 'http://localhost:9000/%';

COMMIT;

-- Verificación posterior.
SELECT
  (SELECT count(*) FROM jovy_catalogue_jovy_product_family_product_product l
   JOIN product p ON p.id = l.product_id
   WHERE p.deleted_at IS NOT NULL AND l.deleted_at IS NULL) AS orphan_links,
  (SELECT count(*) FROM jovy_product_editorial e
   JOIN product p ON p.id = e.product_id
   WHERE p.deleted_at IS NOT NULL AND e.deleted_at IS NULL) AS orphan_editorials,
  (SELECT count(*) FROM product WHERE thumbnail LIKE 'http://localhost:9000/%') AS localhost_product_thumbs,
  (SELECT count(*) FROM image WHERE url LIKE 'http://localhost:9000/%') AS localhost_image_urls;
