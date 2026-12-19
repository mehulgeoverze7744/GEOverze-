-- Catalogue-wide shipping logistics: allowlist, row ensure, admin list RPC.

CREATE OR REPLACE FUNCTION public.gstore_purchasable_physical_shipping_slugs()
RETURNS text[]
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = public
AS $$
  SELECT ARRAY[
    'cherry-blossom-tshirt',
    'continents-tee',
    'country-silhouette-tee',
    'different-by-default',
    'earthform-obsidian',
    'earthform-umber',
    'eclipse',
    'eden',
    'flux-crimson',
    'flux-obsidian',
    'golden-arc-tshirt',
    'ignite',
    'latitude-longitude-tee',
    'main-character-energy',
    'meridian-tee',
    'monogram-espresso',
    'monogram-starlight',
    'new-age-tshirt',
    'off-the-map',
    'orbit-tshirt',
    'pace',
    'the-random-archive',
    'tshirt-know-the-capital',
    'vanta-midnight',
    'vanta-sage',
    'vertical-bordeaux',
    'vertical-pacific-teal'
  ]::text[];
$$;

COMMENT ON FUNCTION public.gstore_purchasable_physical_shipping_slugs() IS
  'Allowlisted Gstore physical SKUs purchasable on the public storefront (Phase 3A audit).';

CREATE OR REPLACE FUNCTION public.admin_ensure_gstore_fulfillment_catalog_rows()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inserted_count integer;
BEGIN
  PERFORM public.require_admin();

  WITH ins AS (
    INSERT INTO public.gstore_product_fulfillment (product_slug, requires_shipping)
    SELECT slug, true
    FROM unnest(public.gstore_purchasable_physical_shipping_slugs()) AS slug
    ON CONFLICT (product_slug) DO NOTHING
    RETURNING 1
  )
  SELECT COUNT(*)::integer INTO inserted_count FROM ins;

  RETURN inserted_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_gstore_shipping_logistics_catalog()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin();
  PERFORM public.admin_ensure_gstore_fulfillment_catalog_rows();

  RETURN (
    SELECT COALESCE(
      jsonb_agg(to_jsonb(f) ORDER BY f.product_slug),
      '[]'::jsonb
    )
    FROM public.gstore_product_fulfillment f
    WHERE f.product_slug = ANY(public.gstore_purchasable_physical_shipping_slugs())
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gstore_purchasable_physical_shipping_slugs() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gstore_purchasable_physical_shipping_slugs() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_ensure_gstore_fulfillment_catalog_rows() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_list_gstore_shipping_logistics_catalog() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_ensure_gstore_fulfillment_catalog_rows() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_gstore_shipping_logistics_catalog() TO authenticated;

-- Seed allowlisted rows without measurements (safe to re-run).
INSERT INTO public.gstore_product_fulfillment (product_slug, requires_shipping)
SELECT slug, true
FROM unnest(public.gstore_purchasable_physical_shipping_slugs()) AS slug
ON CONFLICT (product_slug) DO NOTHING;