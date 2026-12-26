-- Temporarily mark EDEN tee as storefront-unlisted (record + assets preserved).
-- Customer-facing gate: catalogAvailability.TEMPORARILY_UNLISTED_PRODUCT_SLUGS (eden).
-- Reactivate: remove slug from that list and clear metadata below.

BEGIN;

UPDATE public.store_products
SET
  metadata = jsonb_set(
    COALESCE(metadata, '{}'::jsonb),
    '{storefront_availability}',
    '"unlisted"'::jsonb,
    true
  ),
  updated_at = NOW()
WHERE slug = 'eden';

COMMIT;