-- Anchor initial membership billing periods at verified Razorpay capture time (all tiers/intervals).
-- Idempotent per provider payment id; does not change started_at after first activation.

CREATE OR REPLACE FUNCTION public.apply_membership_checkout_billing_period(
  p_subscription_id UUID,
  p_provider_payment_id TEXT,
  p_period_anchor TIMESTAMPTZ,
  p_billing_interval TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.user_subscriptions%ROWTYPE;
  v_interval TEXT;
  v_period_end TIMESTAMPTZ;
  v_pay TEXT := NULLIF(trim(p_provider_payment_id), '');
BEGIN
  IF p_subscription_id IS NULL OR p_period_anchor IS NULL OR v_pay IS NULL OR v_pay NOT LIKE 'pay_%' THEN
    RETURN;
  END IF;

  SELECT * INTO v_sub FROM public.user_subscriptions WHERE id = p_subscription_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_sub.metadata->>'checkout_period_payment_id' = v_pay THEN
    RETURN;
  END IF;

  v_interval := COALESCE(NULLIF(trim(p_billing_interval), ''), v_sub.billing_interval, 'monthly');
  v_period_end := public.membership_billing_period_end(p_period_anchor, v_interval);

  UPDATE public.user_subscriptions
  SET
    current_period_start = p_period_anchor,
    current_period_end   = v_period_end,
    next_billing_at      = v_period_end,
    started_at = CASE
      WHEN started_at IS NULL THEN p_period_anchor
      WHEN v_sub.status IN ('pending', 'incomplete', 'past_due') THEN COALESCE(started_at, p_period_anchor)
      ELSE started_at
    END,
    updated_at = NOW(),
    metadata = metadata || jsonb_build_object(
      'checkout_period_payment_id', v_pay,
      'checkout_period_anchor', p_period_anchor::TEXT
    )
  WHERE id = p_subscription_id;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_membership_checkout_billing_period(uuid, text, timestamptz, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_membership_checkout_billing_period(uuid, text, timestamptz, text)
  TO service_role;

CREATE OR REPLACE FUNCTION public.ensure_membership_checkout_billing_period_for_payment(
  p_user_id UUID,
  p_subscription_id UUID,
  p_provider_payment_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := COALESCE(p_user_id, auth.uid());
  v_bill RECORD;
  v_interval TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  SELECT bp.paid_at,
         bp.status,
         bp.metadata->>'billing_interval' AS billing_interval
  INTO v_bill
  FROM public.billing_payments bp
  WHERE bp.subscription_id = p_subscription_id
    AND bp.user_id = v_uid
    AND bp.provider = 'razorpay'
    AND bp.provider_payment_id = NULLIF(trim(p_provider_payment_id), '')
    AND bp.status = 'succeeded'
  ORDER BY bp.created_at DESC
  LIMIT 1;

  IF NOT FOUND OR v_bill.paid_at IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'succeeded_payment_not_found');
  END IF;

  v_interval := COALESCE(v_bill.billing_interval, (
    SELECT us.billing_interval FROM public.user_subscriptions us
    WHERE us.id = p_subscription_id AND us.user_id = v_uid
  ), 'monthly');

  PERFORM public.apply_membership_checkout_billing_period(
    p_subscription_id,
    p_provider_payment_id,
    v_bill.paid_at,
    v_interval
  );

  RETURN jsonb_build_object('ok', true, 'period_anchor', v_bill.paid_at);
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_membership_checkout_billing_period_for_payment(uuid, uuid, text)
  TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.ensure_membership_checkout_billing_period_for_payment(uuid, uuid, text)
  FROM PUBLIC, anon;

DROP FUNCTION IF EXISTS public.confirm_razorpay_subscription_for_user(uuid, uuid, text, text);

CREATE OR REPLACE FUNCTION public.confirm_razorpay_subscription_for_user(
  p_user_id UUID,
  p_subscription_id UUID,
  p_provider_payment_id TEXT,
  p_provider_subscription_id TEXT,
  p_capture_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub RECORD;
  v_plan RECORD;
  v_inv_number TEXT;
  v_base_minor BIGINT;
  v_gst_minor BIGINT;
  v_charge_minor BIGINT;
  v_pay TEXT := NULLIF(trim(p_provider_payment_id), '');
  v_anchor TIMESTAMPTZ;
  v_period_key TEXT;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id required' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_sub
  FROM public.user_subscriptions
  WHERE id = p_subscription_id
    AND user_id = p_user_id
    AND provider_name = 'razorpay';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found for user' USING ERRCODE = 'P0005';
  END IF;

  IF v_sub.status = 'active' THEN
    IF v_pay IS NOT NULL AND v_pay LIKE 'pay_%' THEN
      UPDATE public.billing_payments
      SET status = 'succeeded',
          paid_at = COALESCE(paid_at, COALESCE(p_capture_at, NOW())),
          provider_payment_id = v_pay
      WHERE subscription_id = p_subscription_id
        AND status = 'pending';
      PERFORM public.ensure_membership_checkout_billing_period_for_payment(
        p_user_id, p_subscription_id, v_pay
      );
    END IF;
    RETURN jsonb_build_object('success', true, 'idempotent', true);
  END IF;

  IF v_sub.status NOT IN ('pending', 'incomplete', 'past_due') THEN
    RAISE EXCEPTION 'Subscription % cannot be confirmed from status %', p_subscription_id, v_sub.status;
  END IF;

  v_anchor := COALESCE(p_capture_at, NOW());
  IF v_anchor > NOW() + INTERVAL '5 minutes' THEN
    RAISE EXCEPTION 'Capture timestamp cannot be in the future' USING ERRCODE = 'P0001';
  END IF;
  v_period_key := to_char(v_anchor AT TIME ZONE 'UTC', 'YYYY-MM');

  UPDATE public.user_subscriptions
  SET status = 'active',
      provider_subscription_id = COALESCE(p_provider_subscription_id, provider_subscription_id),
      current_period_start = v_anchor,
      cancel_at_period_end = CASE WHEN v_sub.plan_tier = 'basic' THEN true ELSE cancel_at_period_end END,
      started_at = COALESCE(started_at, v_anchor),
      updated_at = NOW()
  WHERE id = p_subscription_id;

  UPDATE public.billing_payments
  SET status = 'succeeded',
      paid_at = v_anchor,
      provider_payment_id = p_provider_payment_id
  WHERE subscription_id = p_subscription_id AND status = 'pending';

  PERFORM public.apply_membership_checkout_billing_period(
    p_subscription_id,
    p_provider_payment_id,
    v_anchor,
    v_sub.billing_interval
  );

  SELECT
    COALESCE((metadata->>'base_amount_minor')::BIGINT, 0),
    COALESCE((metadata->>'gst_amount_minor')::BIGINT, 0),
    charge_amount_minor
  INTO v_base_minor, v_gst_minor, v_charge_minor
  FROM public.billing_payments
  WHERE subscription_id = p_subscription_id
  ORDER BY created_at DESC
  LIMIT 1;

  SELECT * INTO v_plan FROM public.subscription_plans WHERE tier = v_sub.plan_tier;
  v_inv_number := 'INV' || LPAD(nextval('billing_invoice_seq')::TEXT, 6, '0');

  INSERT INTO public.billing_invoices (
    user_id, subscription_id, invoice_number, status,
    base_amount_minor, gst_amount_minor, total_amount_minor,
    gst_rate_percent, charge_currency, plan_tier, billing_interval, is_mock, metadata
  ) VALUES (
    p_user_id, p_subscription_id, v_inv_number, 'issued',
    COALESCE(v_base_minor, 0), COALESCE(v_gst_minor, 0), COALESCE(v_charge_minor, 0),
    18.00, 'INR', v_sub.plan_tier, v_sub.billing_interval, false,
    jsonb_build_object('provider', 'razorpay', 'plan_name', COALESCE(v_plan.display_name, v_sub.plan_tier))
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  PERFORM public.grant_razorpay_membership_credits(
    p_user_id, p_subscription_id, v_sub.plan_tier, v_sub.billing_interval, v_period_key
  );

  RETURN jsonb_build_object('success', true, 'idempotent', false, 'invoice_number', v_inv_number);
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_razorpay_subscription_for_user(uuid, uuid, text, text, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_razorpay_subscription_for_user(uuid, uuid, text, text, timestamptz)
  TO service_role;

DROP FUNCTION IF EXISTS public.confirm_razorpay_subscription(uuid, text, text);

CREATE OR REPLACE FUNCTION public.confirm_razorpay_subscription(
  p_subscription_id UUID,
  p_provider_payment_id TEXT,
  p_provider_subscription_id TEXT,
  p_capture_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  RETURN public.confirm_razorpay_subscription_for_user(
    v_user_id,
    p_subscription_id,
    p_provider_payment_id,
    p_provider_subscription_id,
    p_capture_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_razorpay_subscription(uuid, text, text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_razorpay_subscription(uuid, text, text, timestamptz) TO authenticated;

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
  v_anchor TIMESTAMPTZ;
  v_was_pending BOOLEAN;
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

  v_was_pending := v_sub.status IN ('pending', 'incomplete', 'past_due');
  v_period := COALESCE(p_period_key, to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM'));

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
    v_anchor := NOW();

    IF p_provider_payment_id IS NOT NULL THEN
      UPDATE public.billing_payments
      SET status = 'succeeded',
          paid_at = COALESCE(paid_at, NOW()),
          provider_payment_id = p_provider_payment_id
      WHERE subscription_id = v_sub.id AND status = 'pending';

      SELECT bp.paid_at INTO v_anchor
      FROM public.billing_payments bp
      WHERE bp.subscription_id = v_sub.id
        AND bp.provider_payment_id = p_provider_payment_id
      ORDER BY bp.created_at DESC
      LIMIT 1;
      v_anchor := COALESCE(v_anchor, NOW());
    END IF;

    UPDATE public.user_subscriptions
    SET status = 'active',
        provider_subscription_id = COALESCE(p_provider_subscription_id, provider_subscription_id),
        current_period_start = COALESCE(current_period_start, v_anchor),
        cancel_at_period_end = CASE WHEN p_event_type = 'subscription.charged' THEN false ELSE cancel_at_period_end END,
        started_at = COALESCE(started_at, v_anchor),
        updated_at = NOW()
    WHERE id = v_sub.id
      AND status IN ('pending', 'incomplete', 'past_due', 'active');

    IF p_provider_payment_id IS NOT NULL AND v_was_pending THEN
      PERFORM public.apply_membership_checkout_billing_period(
        v_sub.id,
        p_provider_payment_id,
        v_anchor,
        v_sub.billing_interval
      );
      v_period := to_char(v_anchor AT TIME ZONE 'UTC', 'YYYY-MM');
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