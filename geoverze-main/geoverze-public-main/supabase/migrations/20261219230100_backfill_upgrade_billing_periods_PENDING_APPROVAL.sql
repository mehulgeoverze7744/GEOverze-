-- ============================================================================
-- HISTORICAL BACKFILL — DO NOT APPLY TO PRODUCTION WITHOUT EXPLICIT APPROVAL
-- ============================================================================
-- Idempotent: uses ensure_razorpay_upgrade_billing_period_for_payment per row.
-- Dry-run query (run manually first):
--
-- WITH succeeded_upgrades AS (
--   SELECT bp.id AS upgrade_payment_id, bp.user_id, bp.subscription_id, bp.paid_at,
--          COALESCE(bp.metadata->>'billing_interval','monthly') AS billing_interval
--   FROM billing_payments bp
--   WHERE bp.status = 'succeeded'
--     AND bp.metadata->>'payment_type' = 'upgrade'
--     AND COALESCE(bp.metadata->>'to_plan_tier','') = 'pro'
--     AND bp.paid_at IS NOT NULL
-- )
-- SELECT su.*, us.plan_tier, us.current_period_start, us.current_period_end,
--        us.metadata->>'upgrade_period_payment_id',
--        membership_billing_period_end(su.paid_at, su.billing_interval) AS proposed_end
-- FROM succeeded_upgrades su
-- JOIN user_subscriptions us ON us.id = su.subscription_id
-- WHERE us.plan_tier = 'pro' AND us.status IN ('active','trialing','past_due')
--   AND (us.metadata->>'upgrade_period_payment_id' IS DISTINCT FROM su.upgrade_payment_id::text);
--
-- ============================================================================

DO $$
DECLARE
  v_row RECORD;
  v_result JSONB;
  v_healed INT := 0;
BEGIN
  FOR v_row IN
    SELECT bp.id AS upgrade_payment_id,
           bp.user_id
    FROM public.billing_payments bp
    INNER JOIN public.user_subscriptions us
      ON us.id = bp.subscription_id AND us.user_id = bp.user_id
    WHERE bp.status = 'succeeded'
      AND (bp.metadata->>'payment_type') = 'upgrade'
      AND COALESCE(bp.metadata->>'to_plan_tier', '') = 'pro'
      AND bp.paid_at IS NOT NULL
      AND us.plan_tier = 'pro'
      AND us.status IN ('active', 'trialing', 'past_due')
      AND (us.metadata->>'upgrade_period_payment_id' IS DISTINCT FROM bp.id::TEXT)
    ORDER BY bp.paid_at ASC
  LOOP
    v_result := public.ensure_razorpay_upgrade_billing_period_for_payment(
      v_row.user_id,
      v_row.upgrade_payment_id
    );
    IF COALESCE((v_result->>'healed')::BOOLEAN, false) THEN
      v_healed := v_healed + 1;
    END IF;
  END LOOP;

  RAISE NOTICE 'upgrade billing period backfill healed % subscription(s)', v_healed;
END;
$$;