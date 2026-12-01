-- Razorpay subscription.authenticated: persist provider id, do not activate or grant credits.

CREATE OR REPLACE FUNCTION public.apply_razorpay_subscription_event(
  p_event_type TEXT,
  p_provider_subscription_id TEXT,
  p_provider_payment_id TEXT DEFAULT NULL,
  p_internal_subscription_id UUID DEFAULT NULL,
  p_period_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub RECORD;
  v_status TEXT;
  v_period TEXT;
BEGIN
  IF p_internal_subscription_id IS NOT NULL THEN
    SELECT * INTO v_sub FROM public.user_subscriptions WHERE id = p_internal_subscription_id;
  END IF;
  IF v_sub.id IS NULL AND p_provider_subscription_id IS NOT NULL THEN
    SELECT * INTO v_sub
    FROM public.user_subscriptions
    WHERE provider_subscription_id = p_provider_subscription_id
    ORDER BY created_at DESC
    LIMIT 1;
  END IF;
  IF v_sub.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'reason', 'subscription_not_found');
  END IF;

  v_period := COALESCE(p_period_key, to_char(NOW(), 'YYYY-MM'));

  IF p_event_type = 'subscription.authenticated' THEN
    UPDATE public.user_subscriptions
    SET provider_subscription_id = COALESCE(p_provider_subscription_id, provider_subscription_id),
        updated_at = NOW()
    WHERE id = v_sub.id
      AND status IN ('pending', 'incomplete', 'past_due');

    IF p_provider_payment_id IS NOT NULL THEN
      UPDATE public.billing_payments
      SET provider_payment_id = COALESCE(provider_payment_id, p_provider_payment_id)
      WHERE subscription_id = v_sub.id AND status = 'pending';
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'status', v_sub.status,
      'subscription_id', v_sub.id,
      'authenticated', true
    );
  END IF;

  IF p_event_type IN ('subscription.activated', 'subscription.charged') THEN
    UPDATE public.user_subscriptions
    SET status = 'active',
        provider_subscription_id = COALESCE(p_provider_subscription_id, provider_subscription_id),
        current_period_start = COALESCE(current_period_start, NOW()),
        cancel_at_period_end = CASE WHEN p_event_type = 'subscription.charged' THEN false ELSE cancel_at_period_end END,
        updated_at = NOW()
    WHERE id = v_sub.id
      AND status IN ('pending', 'incomplete', 'past_due', 'active');

    IF p_provider_payment_id IS NOT NULL THEN
      UPDATE public.billing_payments
      SET status = 'succeeded',
          paid_at = COALESCE(paid_at, NOW()),
          provider_payment_id = p_provider_payment_id
      WHERE subscription_id = v_sub.id AND status = 'pending';
    END IF;

    PERFORM public.grant_razorpay_membership_credits(
      v_sub.user_id, v_sub.id, v_sub.plan_tier, v_sub.billing_interval, v_period
    );

    RETURN jsonb_build_object('success', true, 'status', 'active', 'subscription_id', v_sub.id);
  END IF;

  IF p_event_type = 'subscription.pending' THEN
    v_status := 'pending';
  ELSIF p_event_type = 'subscription.halted' THEN
    v_status := 'past_due';
  ELSIF p_event_type IN ('subscription.cancelled', 'subscription.completed') THEN
    v_status := CASE WHEN p_event_type = 'subscription.completed' THEN 'expired' ELSE 'cancelled' END;
  ELSE
    RETURN jsonb_build_object('success', true, 'ignored', true, 'event', p_event_type);
  END IF;

  UPDATE public.user_subscriptions
  SET status = v_status,
      cancelled_at = CASE WHEN v_status IN ('cancelled', 'expired') THEN COALESCE(cancelled_at, NOW()) ELSE cancelled_at END,
      updated_at = NOW()
  WHERE id = v_sub.id;

  RETURN jsonb_build_object('success', true, 'status', v_status, 'subscription_id', v_sub.id);
END;
$$;