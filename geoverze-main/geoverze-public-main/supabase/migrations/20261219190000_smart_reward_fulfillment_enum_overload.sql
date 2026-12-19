-- Production: store_products.fulfillment_type is store_product_fulfillment_type (enum).
-- evaluate_smart_reward_alerts passes the enum directly; PostgreSQL then reports
-- smart_reward_is_eligible_product(text, boolean, integer, text) does not exist.
-- Add a safe overload that delegates to the existing text implementation (GTA-eligible logic unchanged).

CREATE OR REPLACE FUNCTION public.smart_reward_is_eligible_product(
  p_slug text,
  p_active boolean,
  p_credit_price integer,
  p_fulfillment public.store_product_fulfillment_type
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT public.smart_reward_is_eligible_product(
    p_slug,
    p_active,
    p_credit_price,
    p_fulfillment::text
  );
$$;

COMMENT ON FUNCTION public.smart_reward_is_eligible_product(text, boolean, integer, public.store_product_fulfillment_type) IS
  'Enum overload for store_products.fulfillment_type; delegates to text variant.';