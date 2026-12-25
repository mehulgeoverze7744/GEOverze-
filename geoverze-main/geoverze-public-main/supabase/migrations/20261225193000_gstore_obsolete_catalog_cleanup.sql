-- Gstore obsolete catalogue cleanup (soft deactivation only).
-- Runbook: backs up affected rows, deactivates legacy store_products and gstore_price_entries.
-- Does NOT DELETE store_products (FK RESTRICT from store_order_lines / user_entitlements).
-- Does NOT touch Monogram discovery-hidden colourways or their active prices.
-- Recovery: restore from backup tables created in this migration.

BEGIN;

CREATE TABLE IF NOT EXISTS public._backup_store_products_202612251930 AS
SELECT * FROM public.store_products WHERE false;

INSERT INTO public._backup_store_products_202612251930
SELECT * FROM public.store_products
WHERE slug = ANY (
  ARRAY[
    'frame-bronze-meridian',
    'frame-obsidian-edge'
  ]::text[]
);

CREATE TABLE IF NOT EXISTS public._backup_gstore_price_entries_202612251930 AS
SELECT * FROM public.gstore_price_entries WHERE false;

INSERT INTO public._backup_gstore_price_entries_202612251930
SELECT pe.*
FROM public.gstore_price_entries pe
WHERE pe.is_active = true
  AND pe.currency_code = 'INR'
  AND pe.product_slug NOT IN (
    SELECT slug FROM (
      SELECT unnest(public.gstore_purchasable_physical_shipping_slugs()) AS slug
      UNION
      SELECT unnest(
        ARRAY[
          'different-by-default',
          'off-the-map',
          'main-character-energy',
          'the-random-archive'
        ]::text[]
      )
    ) AS live_slugs
  );

-- Stop credit checkout for retired profile frames; entitlements + order lines stay intact.
UPDATE public.store_products
SET active = false, updated_at = NOW()
WHERE slug = ANY (ARRAY['frame-bronze-meridian', 'frame-obsidian-edge']::text[])
  AND active = true;

-- Align DB INR prices with the live physical + sticker shelf (matches gstore_purchasable_physical_shipping_slugs).
UPDATE public.gstore_price_entries pe
SET is_active = false
WHERE pe.is_active = true
  AND pe.currency_code = 'INR'
  AND pe.product_slug NOT IN (
    SELECT slug FROM (
      SELECT unnest(public.gstore_purchasable_physical_shipping_slugs()) AS slug
      UNION
      SELECT unnest(
        ARRAY[
          'different-by-default',
          'off-the-map',
          'main-character-energy',
          'the-random-archive'
        ]::text[]
      )
    ) AS live_slugs
  );

COMMENT ON TABLE public._backup_store_products_202612251930 IS
  'Pre-cleanup snapshot of store_products rows touched by 20261225193000_gstore_obsolete_catalog_cleanup.sql';

COMMENT ON TABLE public._backup_gstore_price_entries_202612251930 IS
  'Pre-cleanup snapshot of deactivated gstore_price_entries INR rows (202612251930 migration)';

COMMIT;