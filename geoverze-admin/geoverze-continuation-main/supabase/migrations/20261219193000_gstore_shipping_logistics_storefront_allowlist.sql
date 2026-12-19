-- Narrow shipping logistics allowlist to live storefront purchasable physical SKUs.
-- Does not DELETE gstore_product_fulfillment rows; historical fulfillment data is preserved.

CREATE OR REPLACE FUNCTION public.gstore_purchasable_physical_shipping_slugs()
RETURNS text[]
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = public
AS $$
  SELECT ARRAY[
    'cherry-blossom-tshirt',
    'different-by-default',
    'earthform-obsidian',
    'earthform-umber',
    'eclipse',
    'eden',
    'flux-crimson',
    'flux-obsidian',
    'golden-arc-tshirt',
    'ignite',
    'main-character-energy',
    'monogram-espresso',
    'monogram-starlight',
    'new-age-tshirt',
    'off-the-map',
    'orbit-tshirt',
    'pace',
    'the-random-archive',
    'vanta-midnight',
    'vanta-sage',
    'vertical-bordeaux',
    'vertical-pacific-teal'
  ]::text[];
$$;

COMMENT ON FUNCTION public.gstore_purchasable_physical_shipping_slugs() IS
  'Allowlisted Gstore physical SKUs purchasable on the live public storefront (STOREFRONT_TEES + shoppable stickers + ORBIT legacy slug). Excludes legacy price-catalog tees not sold on the storefront.';