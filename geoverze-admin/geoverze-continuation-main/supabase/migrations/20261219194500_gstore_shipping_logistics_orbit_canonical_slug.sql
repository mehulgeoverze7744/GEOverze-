-- Shipping logistics allowlist: use storefront ORBIT slug only (drop legacy new-age-tshirt row).
-- Does not DELETE gstore_product_fulfillment rows; historical order/fulfillment data is preserved.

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
  'Allowlisted Gstore physical SKUs purchasable on the live public storefront. ORBIT uses orbit-tshirt; legacy new-age-tshirt is excluded from this catalogue only.';