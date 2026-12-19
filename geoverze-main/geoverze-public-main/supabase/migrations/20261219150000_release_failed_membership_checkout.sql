-- Release checkout when Razorpay (or client) confirms failure — pending subs must not block new payments.

CREATE OR REPLACE FUNCTION public.release_membership_checkout_attempt(
  p_subscription_id UUID,
  p_reason TEXT DEFAULT 'checkout_released'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reason TEXT := LEFT(COALESCE(p_reason, 'checkout_released'), 500);
  v_updated INT;
BEGIN
  UPDATE public.user_subscriptions
  SET status = 'cancelled',
      cancelled_at = COALESCE(cancelled_at, NOW()),
      metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
        'checkout_released', true,
        'release_reason', v_reason,
        'released_at', to_jsonb(NOW())
      ),
      updated_at = NOW()
  WHERE id = p_subscription_id
    AND status IN ('pending', 'incomplete');

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  RETURN jsonb_build_object(
    'success', true,
    'released', v_updated > 0,
    'subscription_id', p_subscription_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.release_membership_checkout_attempt(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.release_membership_checkout_attempt(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_membership_checkout_attempt(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_provider_payment_failed(
  p_subscription_id UUID,
  p_provider TEXT,
  p_failure_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_reason TEXT := LEFT(COALESCE(p_failure_reason, 'payment_failed'), 500);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.billing_payments
  SET status = 'failed',
      failure_reason = v_reason,
      attempted_at = COALESCE(attempted_at, NOW())
  WHERE subscription_id = p_subscription_id
    AND user_id = v_user_id
    AND provider = p_provider
    AND status = 'pending';

  UPDATE public.user_subscriptions
  SET metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
        'last_payment_failed', true,
        'failure_reason', v_reason
      ),
      updated_at = NOW()
  WHERE id = p_subscription_id
    AND user_id = v_user_id
    AND provider_name = p_provider
    AND status IN ('pending', 'incomplete');

  PERFORM public.release_membership_checkout_attempt(p_subscription_id, v_reason);

  RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION public.mark_provider_payment_failed FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_provider_payment_failed TO authenticated;

-- Checkout eligibility: failed terminal billing must not resume a stale pending subscription.
CREATE OR REPLACE FUNCTION public.evaluate_membership_checkout_eligibility(
  p_target_tier text,
  p_target_interval text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sub public.user_subscriptions%ROWTYPE;
  v_latest_pay text;
  v_tier_rank int;
  v_target_rank int;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_sub
  FROM public.user_subscriptions us
  WHERE us.user_id = v_uid
    AND us.status IN ('active', 'trialing', 'past_due', 'pending', 'incomplete')
  ORDER BY
    CASE
      WHEN us.status IN ('active', 'trialing')
           AND (us.current_period_end IS NULL OR us.current_period_end > now()) THEN 0
      WHEN us.status IN ('pending', 'incomplete') THEN 1
      WHEN us.status = 'past_due' THEN 2
      ELSE 3
    END,
    us.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('action', 'create', 'subscription_id', null, 'plan_tier', null);
  END IF;

  IF v_sub.status IN ('pending', 'incomplete') THEN
    SELECT bp.status INTO v_latest_pay
    FROM public.billing_payments bp
    WHERE bp.subscription_id = v_sub.id
      AND bp.user_id = v_uid
    ORDER BY bp.created_at DESC
    LIMIT 1;

    IF v_latest_pay IN ('failed', 'cancelled', 'refunded') THEN
      RETURN jsonb_build_object('action', 'create', 'subscription_id', null, 'plan_tier', null);
    END IF;

    RETURN jsonb_build_object(
      'action', 'resume_pending',
      'subscription_id', v_sub.id,
      'plan_tier', v_sub.plan_tier,
      'status', v_sub.status
    );
  END IF;

  IF v_sub.status = 'past_due' THEN
    RETURN jsonb_build_object('action', 'create', 'subscription_id', v_sub.id, 'plan_tier', v_sub.plan_tier);
  END IF;

  IF v_sub.status IN ('active', 'trialing')
     AND (v_sub.current_period_end IS NULL OR v_sub.current_period_end > now()) THEN
    v_tier_rank := CASE v_sub.plan_tier WHEN 'basic' THEN 1 WHEN 'pro' THEN 2 WHEN 'advance' THEN 3 ELSE 0 END;
    v_target_rank := CASE p_target_tier WHEN 'basic' THEN 1 WHEN 'pro' THEN 2 WHEN 'advance' THEN 3 ELSE 0 END;

    IF v_target_rank > v_tier_rank
       AND v_sub.billing_interval = p_target_interval THEN
      RETURN jsonb_build_object(
        'action', 'upgrade',
        'subscription_id', v_sub.id,
        'plan_tier', v_sub.plan_tier,
        'status', v_sub.status
      );
    END IF;

    RETURN jsonb_build_object(
      'action', 'already_active',
      'subscription_id', v_sub.id,
      'plan_tier', v_sub.plan_tier,
      'status', v_sub.status
    );
  END IF;

  RETURN jsonb_build_object('action', 'create', 'subscription_id', null, 'plan_tier', null);
END;
$$;

REVOKE ALL ON FUNCTION public.evaluate_membership_checkout_eligibility(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.evaluate_membership_checkout_eligibility(text, text) TO authenticated;

-- Narrow production repair: pending checkout rows whose latest payment already failed.
UPDATE public.user_subscriptions us
SET status = 'cancelled',
    cancelled_at = COALESCE(us.cancelled_at, NOW()),
    metadata = COALESCE(us.metadata, '{}'::jsonb) || jsonb_build_object(
      'checkout_released', true,
      'release_reason', 'migration_reconcile_failed_billing'
    ),
    updated_at = NOW()
WHERE us.status IN ('pending', 'incomplete')
  AND EXISTS (
    SELECT 1
    FROM (
      SELECT bp.status
      FROM public.billing_payments bp
      WHERE bp.subscription_id = us.id
      ORDER BY bp.created_at DESC
      LIMIT 1
    ) latest
    WHERE latest.status IN ('failed', 'cancelled')
  );