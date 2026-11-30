-- GTA VI storefront prize: listed at 3,000 credits, explicitly unavailable.
-- Do not activate this SKU until product is intentionally released.
-- Canonical claim path remains place_credit_order; this migration blocks
-- GTA VI even if the row is accidentally marked active.

CREATE OR REPLACE FUNCTION public.store_product_is_coming_soon(p_slug text)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT
    lower(coalesce(p_slug, '')) = ANY (ARRAY['gta-vi'])
    OR EXISTS (
      SELECT 1
      FROM public.store_products sp
      WHERE sp.slug = p_slug
        AND coalesce(sp.metadata->>'availability', '') = 'coming_soon'
    );
$$;

COMMENT ON FUNCTION public.store_product_is_coming_soon(text) IS
  'True for storefront prizes that must not be claimed until availability is flipped off.';

INSERT INTO public.store_products (
  slug,
  name,
  description,
  active,
  credit_price,
  fulfillment_type,
  metadata
)
SELECT
  'gta-vi',
  'GTA VI',
  'Enter the world of Grand Theft Auto VI. An upcoming special reward for GVRZE explorers.',
  false,
  3000,
  'digital',
  jsonb_build_object(
    'availability', 'coming_soon',
    'display_name', 'GTA VI',
    'full_name', 'Grand Theft Auto VI'
  )
WHERE NOT EXISTS (
  SELECT 1 FROM public.store_products WHERE slug = 'gta-vi'
);

UPDATE public.store_products
SET
  active = false,
  credit_price = 3000,
  fulfillment_type = 'digital',
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'availability', 'coming_soon',
    'display_name', 'GTA VI',
    'full_name', 'Grand Theft Auto VI'
  ),
  updated_at = NOW()
WHERE slug = 'gta-vi';

-- Keep smart-reward eligibility on PS5 / iPhone Duo only.
CREATE OR REPLACE FUNCTION public.smart_reward_is_eligible_product(
  p_slug text,
  p_active boolean,
  p_credit_price integer,
  p_fulfillment text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT
    p_active
    AND p_credit_price IS NOT NULL
    AND p_credit_price > 0
    AND lower(coalesce(p_fulfillment, '')) = 'digital'
    AND NOT (lower(coalesce(p_slug, '')) = ANY (ARRAY['gta-vi']))
    AND (
      p_slug = ANY (ARRAY['ps5', 'iphone-duo'])
      OR false
    );
$$;

CREATE OR REPLACE FUNCTION public.trg_block_coming_soon_store_product()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_slug text;
BEGIN
  v_slug := NEW.product_slug;
  IF v_slug IS NULL AND NEW.product_id IS NOT NULL THEN
    SELECT slug INTO v_slug FROM public.store_products WHERE id = NEW.product_id;
  END IF;

  IF public.store_product_is_coming_soon(v_slug) THEN
    RAISE EXCEPTION 'missing or inactive product'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_entitlements_block_coming_soon ON public.user_entitlements;
CREATE TRIGGER user_entitlements_block_coming_soon
  BEFORE INSERT ON public.user_entitlements
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_block_coming_soon_store_product();
