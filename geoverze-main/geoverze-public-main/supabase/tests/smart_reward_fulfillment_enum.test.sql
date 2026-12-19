-- Regression: membership credit grants fire user_progression trigger → evaluate_smart_reward_alerts.
BEGIN;
SELECT plan(2);

SELECT lives_ok(
  $$SELECT public.smart_reward_is_eligible_product('ps5'::text, true, 100, 'digital'::text)$$,
  'text fulfillment overload'
);

SELECT lives_ok(
  $$SELECT public.smart_reward_is_eligible_product(
      sp.slug, sp.active, sp.credit_price, sp.fulfillment_type
    )
    FROM public.store_products sp
    LIMIT 1$$,
  'enum fulfillment from store_products'
);

SELECT finish();
ROLLBACK;