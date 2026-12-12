-- Backfill reproducible de peso de variantes.
--
-- Fuente y validación:
--   1. `metadata.jovy_official_grams` si es entero positivo.
--   2. Título explícito con unidad `g` o `kg`.
--   3. Si ambas fuentes existen, deben coincidir; si no, aborta.
--   4. Las presentaciones por piezas (ej. "10 piezas") NO se convierten:
--      no hay peso por pieza acreditado.
--
-- Unidad de Medusa: gramos. Límite de sanidad: 1 g a 50 kg.
-- Requiere respaldo previo. Idempotente: solo toca weight null o 0.

BEGIN;

DO $$
DECLARE conflicts integer;
BEGIN
  SELECT count(*) INTO conflicts
  FROM (
    SELECT
      v.id,
      CASE WHEN (v.metadata->>'jovy_official_grams') ~ '^[0-9]+$'
           THEN (v.metadata->>'jovy_official_grams')::int END AS meta_grams,
      CASE
        WHEN v.title ~* '^[0-9]+(\.[0-9]+)?\s*kg$'
          THEN round((regexp_replace(lower(v.title), '[^0-9.]', '', 'g'))::numeric * 1000)::int
        WHEN v.title ~* '^[0-9]+(\.[0-9]+)?\s*g$'
          THEN round((regexp_replace(lower(v.title), '[^0-9.]', '', 'g'))::numeric)::int
      END AS title_grams
    FROM product_variant v
    JOIN product p ON p.id = v.product_id
    WHERE p.deleted_at IS NULL
      AND (v.weight IS NULL OR v.weight = 0)
  ) s
  WHERE meta_grams IS NOT NULL
    AND title_grams IS NOT NULL
    AND meta_grams <> title_grams;

  IF conflicts > 0 THEN
    RAISE EXCEPTION 'Backfill abortado: % variantes tienen metadata y título en conflicto', conflicts;
  END IF;
END $$;

WITH candidates AS (
  SELECT
    v.id,
    COALESCE(meta_grams, title_grams) AS grams
  FROM (
    SELECT
      v.id,
      v.title,
      v.metadata,
      CASE WHEN (v.metadata->>'jovy_official_grams') ~ '^[0-9]+$'
           THEN (v.metadata->>'jovy_official_grams')::int END AS meta_grams,
      CASE
        WHEN v.title ~* '^[0-9]+(\.[0-9]+)?\s*kg$'
          THEN round((regexp_replace(lower(v.title), '[^0-9.]', '', 'g'))::numeric * 1000)::int
        WHEN v.title ~* '^[0-9]+(\.[0-9]+)?\s*g$'
          THEN round((regexp_replace(lower(v.title), '[^0-9.]', '', 'g'))::numeric)::int
      END AS title_grams
    FROM product_variant v
    JOIN product p ON p.id = v.product_id
    WHERE p.deleted_at IS NULL
      AND (v.weight IS NULL OR v.weight = 0)
  ) v
)
UPDATE product_variant v
SET weight = c.grams,
    updated_at = now()
FROM candidates c
WHERE v.id = c.id
  AND c.grams BETWEEN 1 AND 50000;

COMMIT;

-- Verificación posterior.
SELECT
  count(*) AS active_variants,
  count(*) FILTER (WHERE v.weight IS NOT NULL AND v.weight > 0) AS with_weight,
  count(*) FILTER (WHERE v.weight IS NULL OR v.weight = 0) AS without_weight,
  count(*) FILTER (WHERE v.title ~* 'piezas?$') AS piece_based_pending
FROM product_variant v
JOIN product p ON p.id = v.product_id
WHERE p.deleted_at IS NULL;
