-- Subscription lifecycle reconciliation (production audit follow-up)
-- Non-destructive: status corrections and environment backfill only.

-- ── 1. Expire elapsed subscriptions (mock/test and cancelled-at-period-end) ──

CREATE OR REPLACE FUNCTION public.reconcile_elapsed_subscriptions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE public.user_subscriptions us
  SET status = 'expired',
      updated_at = NOW(),
      metadata = COALESCE(us.metadata, '{}'::jsonb) || jsonb_build_object(
        'reconciled_expired_at', NOW(),
        'reconcile_reason', 'period_ended'
      )
  WHERE us.status IN ('trialing', 'active', 'past_due')
    AND us.current_period_end IS NOT NULL
    AND us.current_period_end < NOW()
    AND (
      us.provider_name = 'mock'
      OR COALESCE((us.metadata->>'is_mock')::boolean, false)
      OR (us.cancel_at_period_end AND us.cancelled_at IS NOT NULL)
    );

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.reconcile_elapsed_subscriptions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_elapsed_subscriptions() TO service_role;

SELECT public.reconcile_elapsed_subscriptions();

-- ── 2. Cancel abandoned pending checkouts (unpaid, no gateway payment id) ───

UPDATE public.user_subscriptions us
SET status = 'cancelled',
    cancelled_at = COALESCE(us.cancelled_at, NOW()),
    updated_at = NOW(),
    metadata = COALESCE(us.metadata, '{}'::jsonb) || jsonb_build_object(
      'reconcile_reason', 'stale_pending_checkout',
      'reconciled_at', NOW()
    )
WHERE us.status = 'pending'
  AND us.provider_name IN ('razorpay', 'cashfree')
  AND COALESCE((us.metadata->>'is_mock')::boolean, false) = false
  AND us.created_at < NOW() - INTERVAL '7 days'
  AND NOT EXISTS (
    SELECT 1 FROM public.billing_payments bp
    WHERE bp.subscription_id = us.id
      AND bp.status = 'succeeded'
      AND bp.provider_payment_id LIKE 'pay_%'
  );

UPDATE public.billing_payments bp
SET status = 'cancelled',
    metadata = COALESCE(bp.metadata, '{}'::jsonb) || jsonb_build_object(
      'reconcile_reason', 'stale_pending_checkout',
      'reconciled_at', NOW()
    )
WHERE bp.status = 'pending'
  AND bp.provider IN ('razorpay', 'cashfree')
  AND (
    bp.provider_payment_id LIKE 'rzp_pending_%'
    OR bp.provider_payment_id LIKE 'razorpay_pending_%'
    OR bp.provider_payment_id LIKE 'cashfree_pending_%'
  )
  AND bp.attempted_at < NOW() - INTERVAL '7 days'
  AND bp.subscription_id IN (
    SELECT id FROM public.user_subscriptions WHERE status = 'cancelled'
  );

-- ── 3. Payment environment classification (membership billing_payments) ───

UPDATE public.billing_payments bp
SET payment_environment = 'sandbox'
WHERE bp.provider = 'mock';

UPDATE public.billing_payments bp
SET payment_environment = 'production',
    verified_at = COALESCE(bp.verified_at, bp.paid_at)
FROM public.user_subscriptions us
WHERE bp.subscription_id = us.id
  AND bp.provider = 'razorpay'
  AND bp.status = 'succeeded'
  AND bp.provider_payment_id LIKE 'pay_%'
  AND COALESCE((us.metadata->>'is_mock')::boolean, false) = false;

UPDATE public.billing_payments bp
SET payment_environment = 'sandbox'
WHERE bp.status = 'pending'
   OR bp.provider_payment_id LIKE 'rzp_pending_%'
   OR bp.provider_payment_id LIKE 'razorpay_pending_%'
   OR bp.provider_payment_id LIKE 'mock_%';

-- Heal mehul_geoverze upgrade attempt left pending on active subscription
UPDATE public.billing_payments
SET status = 'cancelled',
    metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
      'reconcile_reason', 'orphan_upgrade_attempt',
      'reconciled_at', NOW()
    )
WHERE id = '6cd6add1-f8d6-4215-b32f-3608ba2d0c4d'
  AND status = 'pending';