-- Basic = one-time payment (manual billing_path, no AutoPay). Pro unchanged (recurring).

CREATE OR REPLACE FUNCTION public.begin_razorpay_subscription(
  p_plan_tier TEXT,
  p_billing_interval TEXT,
  p_base_amount_minor BIGINT,
  p_gst_amount_minor BIGINT,
  p_charge_amount_minor BIGINT,
  p_provider_subscription_id TEXT,
  p_provider_plan_id TEXT,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_sub_id UUID;
  v_period_end TIMESTAMPTZ;
  v_price_id UUID;
  v_plan_instance_id UUID;
  v_event_id UUID;
  v_snapshot_id UUID;
  v_billing_path TEXT;
  v_payment_model TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.subscription_plans WHERE tier = p_plan_tier AND active = true) THEN
    RAISE EXCEPTION 'Unknown or inactive plan: %', p_plan_tier USING ERRCODE = 'P0002';
  END IF;
  IF p_billing_interval NOT IN ('monthly', 'annual') THEN
    RAISE EXCEPTION 'Invalid billing interval' USING ERRCODE = 'P0003';
  END IF;
  IF p_charge_amount_minor <= 0 THEN
    RAISE EXCEPTION 'Charge amount must be positive' USING ERRCODE = 'P0004';
  END IF;

  v_payment_model := CASE WHEN p_plan_tier = 'basic' THEN 'one_time' ELSE 'recurring' END;
  v_billing_path := CASE
    WHEN p_plan_tier = 'basic' THEN 'manual'
    WHEN p_provider_subscription_id LIKE 'sub_%' THEN 'automatic'
    ELSE 'manual'
  END;

  SELECT us.id INTO v_sub_id
  FROM public.user_subscriptions us
  WHERE us.user_id = v_user_id
    AND us.status = 'pending'
    AND us.provider_name = 'razorpay'
    AND (us.metadata->>'idempotency_key') = p_idempotency_key
  LIMIT 1;

  IF v_sub_id IS NOT NULL THEN
    UPDATE public.user_subscriptions
    SET provider_subscription_id = p_provider_subscription_id,
        billing_path = v_billing_path,
        updated_at = NOW()
    WHERE id = v_sub_id;
    RETURN jsonb_build_object('subscription_id', v_sub_id, 'idempotent', true);
  END IF;

  PERFORM public.assert_new_membership_allowed();

  SELECT bppi.id, bpp.id
  INTO v_plan_instance_id, v_price_id
  FROM public.billing_provider_plan_instances bppi
  JOIN public.billing_provider_prices bpp ON bpp.id = bppi.billing_provider_price_id
  WHERE bppi.provider = 'razorpay'
    AND bpp.provider = 'razorpay'
    AND bpp.plan_tier = p_plan_tier
    AND bpp.billing_interval = p_billing_interval
    AND bpp.active = true
  LIMIT 1;

  IF v_plan_instance_id IS NULL THEN
    RAISE EXCEPTION 'No Razorpay plan instance for % %', p_plan_tier, p_billing_interval
      USING ERRCODE = 'P0010';
  END IF;

  UPDATE public.user_subscriptions
  SET status = 'cancelled', cancelled_at = NOW(), updated_at = NOW()
  WHERE user_id = v_user_id AND status = 'pending' AND provider_name = 'razorpay';

  v_period_end := NOW() + CASE p_billing_interval
    WHEN 'annual' THEN INTERVAL '1 year'
    ELSE INTERVAL '1 month'
  END;

  INSERT INTO public.user_subscriptions (
    user_id, plan_tier, billing_interval, status, provider_name,
    provider_subscription_id, started_at, current_period_start, current_period_end,
    billing_path, metadata
  ) VALUES (
    v_user_id, p_plan_tier, p_billing_interval, 'pending', 'razorpay',
    p_provider_subscription_id, NOW(), NOW(), v_period_end,
    v_billing_path,
    jsonb_build_object(
      'idempotency_key', p_idempotency_key,
      'provider_plan_id', p_provider_plan_id,
      'payment_model', v_payment_model,
      'billing_path', v_billing_path,
      'is_mock', false
    )
  )
  RETURNING id INTO v_sub_id;

  INSERT INTO public.billing_webhook_events (
    provider, provider_event_id, event_type, normalized_event_type,
    provider_subscription_id, payload, payload_sha256,
    processing_status, subscription_id, metadata
  ) VALUES (
    'razorpay',
    'rzp_pending_' || v_sub_id::TEXT,
    'subscription.pending',
    'subscription_pending',
    p_provider_subscription_id,
    jsonb_build_object('subscription_id', v_sub_id::TEXT),
    encode(sha256(('rzp_pending_' || v_sub_id::TEXT)::bytea), 'hex'),
    'processed',
    v_sub_id,
    jsonb_build_object('bootstrap', true)
  )
  RETURNING id INTO v_event_id;

  INSERT INTO public.billing_price_snapshots (
    subscription_id, user_id,
    billing_provider_price_id, billing_provider_plan_instance_id,
    plan_tier, billing_interval,
    catalog_usd_amount_cents, catalog_usd_currency,
    charge_currency, charge_amount_minor,
    rounding_mode, price_lock_policy, provider_plan_id,
    snapshot_reason, metadata
  ) VALUES (
    v_sub_id, v_user_id,
    v_price_id, v_plan_instance_id,
    p_plan_tier, p_billing_interval,
    0, 'USD',
    'INR', p_charge_amount_minor,
    'half_up_minor_unit', 'locked_at_signup', p_provider_plan_id,
    'initial',
    jsonb_build_object(
      'base_amount_minor', p_base_amount_minor,
      'gst_amount_minor', p_gst_amount_minor,
      'payment_model', v_payment_model
    )
  )
  RETURNING id INTO v_snapshot_id;

  UPDATE public.user_subscriptions
  SET current_price_snapshot_id = v_snapshot_id
  WHERE id = v_sub_id;

  INSERT INTO public.billing_payments (
    user_id, subscription_id, plan_tier, provider,
    price_snapshot_id,
    provider_payment_id, provider_subscription_id,
    status, charge_amount_minor, charge_currency,
    catalog_usd_amount_cents,
    webhook_event_id,
    metadata
  ) VALUES (
    v_user_id, v_sub_id, p_plan_tier, 'razorpay',
    v_snapshot_id,
    'rzp_pending_' || gen_random_uuid()::TEXT,
    p_provider_subscription_id,
    'pending', p_charge_amount_minor, 'INR',
    0,
    v_event_id,
    jsonb_build_object(
      'base_amount_minor', p_base_amount_minor,
      'gst_amount_minor', p_gst_amount_minor,
      'idempotency_key', p_idempotency_key,
      'payment_model', v_payment_model
    )
  );

  RETURN jsonb_build_object('subscription_id', v_sub_id, 'idempotent', false);
END;
$$;

REVOKE ALL ON FUNCTION public.begin_razorpay_subscription FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.begin_razorpay_subscription TO authenticated;

-- Patch begin_provider_subscription: Basic always manual / one_time.
CREATE OR REPLACE FUNCTION public.begin_provider_subscription(
  p_plan_tier TEXT,
  p_billing_interval TEXT,
  p_base_amount_minor BIGINT,
  p_gst_amount_minor BIGINT,
  p_charge_amount_minor BIGINT,
  p_provider TEXT,
  p_provider_subscription_id TEXT,
  p_provider_plan_id TEXT,
  p_idempotency_key TEXT,
  p_billing_path TEXT DEFAULT 'manual',
  p_payment_environment TEXT DEFAULT 'sandbox'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_sub_id UUID;
  v_period_end TIMESTAMPTZ;
  v_price_id UUID;
  v_plan_instance_id UUID;
  v_event_id UUID;
  v_snapshot_id UUID;
  v_path TEXT;
  v_payment_model TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;
  IF p_provider NOT IN ('cashfree', 'razorpay') THEN
    RAISE EXCEPTION 'Unsupported payment provider' USING ERRCODE = 'P0011';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.subscription_plans WHERE tier = p_plan_tier AND active = true) THEN
    RAISE EXCEPTION 'Unknown or inactive plan: %', p_plan_tier USING ERRCODE = 'P0002';
  END IF;
  IF p_billing_interval NOT IN ('monthly', 'annual') THEN
    RAISE EXCEPTION 'Invalid billing interval' USING ERRCODE = 'P0003';
  END IF;
  IF p_charge_amount_minor <= 0 THEN
    RAISE EXCEPTION 'Charge amount must be positive' USING ERRCODE = 'P0004';
  END IF;

  v_payment_model := CASE WHEN p_plan_tier = 'basic' THEN 'one_time' ELSE 'recurring' END;
  v_path := CASE
    WHEN p_plan_tier = 'basic' THEN 'manual'
    ELSE COALESCE(NULLIF(p_billing_path, ''), 'manual')
  END;

  SELECT us.id INTO v_sub_id
  FROM public.user_subscriptions us
  WHERE us.user_id = v_user_id
    AND us.status = 'pending'
    AND us.provider_name = p_provider
    AND (us.metadata->>'idempotency_key') = p_idempotency_key
  LIMIT 1;

  IF v_sub_id IS NOT NULL THEN
    UPDATE public.user_subscriptions
    SET provider_subscription_id = p_provider_subscription_id,
        billing_path = v_path,
        updated_at = NOW()
    WHERE id = v_sub_id;
    RETURN jsonb_build_object('subscription_id', v_sub_id, 'idempotent', true);
  END IF;

  SELECT bppi.id, bpp.id
  INTO v_plan_instance_id, v_price_id
  FROM public.billing_provider_plan_instances bppi
  JOIN public.billing_provider_prices bpp ON bpp.id = bppi.billing_provider_price_id
  WHERE bppi.provider = p_provider
    AND bpp.provider = p_provider
    AND bpp.plan_tier = p_plan_tier
    AND bpp.billing_interval = p_billing_interval
    AND bpp.active = true
  LIMIT 1;

  IF v_plan_instance_id IS NULL THEN
    RAISE EXCEPTION 'No % plan instance for % %', p_provider, p_plan_tier, p_billing_interval
      USING ERRCODE = 'P0010';
  END IF;

  UPDATE public.user_subscriptions
  SET status = 'cancelled', cancelled_at = NOW(), updated_at = NOW()
  WHERE user_id = v_user_id AND status = 'pending';

  v_period_end := NOW() + CASE p_billing_interval
    WHEN 'annual' THEN INTERVAL '1 year'
    ELSE INTERVAL '1 month'
  END;

  INSERT INTO public.user_subscriptions (
    user_id, plan_tier, billing_interval, status, provider_name,
    provider_subscription_id, started_at, current_period_start, current_period_end,
    billing_path, metadata
  ) VALUES (
    v_user_id, p_plan_tier, p_billing_interval, 'pending', p_provider,
    p_provider_subscription_id, NOW(), NOW(), v_period_end,
    v_path,
    jsonb_build_object(
      'idempotency_key', p_idempotency_key,
      'provider_plan_id', p_provider_plan_id,
      'billing_path', v_path,
      'payment_model', v_payment_model,
      'payment_environment', p_payment_environment,
      'is_mock', false
    )
  )
  RETURNING id INTO v_sub_id;

  INSERT INTO public.billing_webhook_events (
    provider, provider_event_id, event_type, normalized_event_type,
    provider_subscription_id, payload, payload_sha256,
    processing_status, subscription_id, metadata
  ) VALUES (
    p_provider,
    p_provider || '_pending_' || v_sub_id::TEXT,
    'subscription.pending',
    'subscription_pending',
    p_provider_subscription_id,
    jsonb_build_object('subscription_id', v_sub_id::TEXT),
    encode(sha256((p_provider || '_pending_' || v_sub_id::TEXT)::bytea), 'hex'),
    'processed',
    v_sub_id,
    jsonb_build_object('bootstrap', true)
  )
  RETURNING id INTO v_event_id;

  INSERT INTO public.billing_price_snapshots (
    subscription_id, user_id,
    billing_provider_price_id, billing_provider_plan_instance_id,
    plan_tier, billing_interval,
    catalog_usd_amount_cents, catalog_usd_currency,
    charge_currency, charge_amount_minor,
    rounding_mode, price_lock_policy, provider_plan_id,
    snapshot_reason, metadata
  ) VALUES (
    v_sub_id, v_user_id,
    v_price_id, v_plan_instance_id,
    p_plan_tier, p_billing_interval,
    0, 'USD',
    'INR', p_charge_amount_minor,
    'half_up_minor_unit', 'locked_at_signup', p_provider_plan_id,
    'initial',
    jsonb_build_object(
      'base_amount_minor', p_base_amount_minor,
      'gst_amount_minor', p_gst_amount_minor,
      'payment_model', v_payment_model
    )
  )
  RETURNING id INTO v_snapshot_id;

  UPDATE public.user_subscriptions
  SET current_price_snapshot_id = v_snapshot_id
  WHERE id = v_sub_id;

  INSERT INTO public.billing_payments (
    user_id, subscription_id, plan_tier, provider,
    price_snapshot_id,
    provider_payment_id, provider_subscription_id,
    status, charge_amount_minor, charge_currency,
    catalog_usd_amount_cents,
    webhook_event_id,
    payment_environment,
    metadata
  ) VALUES (
    v_user_id, v_sub_id, p_plan_tier, p_provider,
    v_snapshot_id,
    p_provider || '_pending_' || gen_random_uuid()::TEXT,
    p_provider_subscription_id,
    'pending', p_charge_amount_minor, 'INR',
    0,
    v_event_id,
    COALESCE(p_payment_environment, 'sandbox'),
    jsonb_build_object(
      'base_amount_minor', p_base_amount_minor,
      'gst_amount_minor', p_gst_amount_minor,
      'idempotency_key', p_idempotency_key,
      'billing_path', v_path,
      'payment_model', v_payment_model
    )
  );

  INSERT INTO public.subscription_provider_mappings (
    subscription_id, provider, provider_subscription_id, billing_path, payment_environment
  ) VALUES (
    v_sub_id, p_provider, p_provider_subscription_id, v_path, COALESCE(p_payment_environment, 'sandbox')
  )
  ON CONFLICT (provider, provider_subscription_id) DO NOTHING;

  RETURN jsonb_build_object('subscription_id', v_sub_id, 'idempotent', false);
END;
$$;

REVOKE ALL ON FUNCTION public.begin_provider_subscription FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.begin_provider_subscription TO authenticated;

-- One-time Basic: no scheduled renewal after activation.
CREATE OR REPLACE FUNCTION public.confirm_razorpay_subscription(
  p_subscription_id UUID,
  p_provider_payment_id TEXT,
  p_provider_subscription_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_sub RECORD;
  v_plan RECORD;
  v_inv_number TEXT;
  v_base_minor BIGINT;
  v_gst_minor BIGINT;
  v_charge_minor BIGINT;
  v_pay TEXT := NULLIF(trim(p_provider_payment_id), '');
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_sub
  FROM public.user_subscriptions
  WHERE id = p_subscription_id
    AND user_id = v_user_id
    AND provider_name = 'razorpay';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found' USING ERRCODE = 'P0005';
  END IF;

  IF v_sub.status = 'active' THEN
    IF v_pay IS NOT NULL AND v_pay LIKE 'pay_%' THEN
      UPDATE public.billing_payments
      SET status = 'succeeded',
          paid_at = COALESCE(paid_at, NOW()),
          provider_payment_id = v_pay
      WHERE subscription_id = p_subscription_id
        AND status = 'pending';
    END IF;
    RETURN jsonb_build_object('success', true, 'idempotent', true);
  END IF;

  IF v_sub.status NOT IN ('pending', 'incomplete', 'past_due') THEN
    RAISE EXCEPTION 'Subscription % cannot be confirmed from status %', p_subscription_id, v_sub.status;
  END IF;

  UPDATE public.user_subscriptions
  SET status = 'active',
      provider_subscription_id = COALESCE(p_provider_subscription_id, provider_subscription_id),
      current_period_start = NOW(),
      cancel_at_period_end = CASE WHEN v_sub.plan_tier = 'basic' THEN true ELSE cancel_at_period_end END,
      updated_at = NOW()
  WHERE id = p_subscription_id;

  UPDATE public.billing_payments
  SET status = 'succeeded',
      paid_at = NOW(),
      provider_payment_id = p_provider_payment_id
  WHERE subscription_id = p_subscription_id AND status = 'pending';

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
    v_user_id, p_subscription_id, v_inv_number, 'issued',
    COALESCE(v_base_minor, 0), COALESCE(v_gst_minor, 0), COALESCE(v_charge_minor, 0),
    18.00, 'INR', v_sub.plan_tier, v_sub.billing_interval, false,
    jsonb_build_object('provider', 'razorpay', 'plan_name', COALESCE(v_plan.display_name, v_sub.plan_tier))
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  PERFORM public.grant_razorpay_membership_credits(
    v_user_id, p_subscription_id, v_sub.plan_tier, v_sub.billing_interval, to_char(NOW(), 'YYYY-MM')
  );

  RETURN jsonb_build_object('success', true, 'idempotent', false, 'invoice_number', v_inv_number);
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_razorpay_subscription FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_razorpay_subscription TO authenticated;

CREATE OR REPLACE FUNCTION public.confirm_provider_subscription(
  p_subscription_id UUID,
  p_provider TEXT,
  p_provider_payment_id TEXT,
  p_provider_subscription_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_sub RECORD;
  v_plan RECORD;
  v_inv_number TEXT;
  v_base_minor BIGINT;
  v_gst_minor BIGINT;
  v_charge_minor BIGINT;
  v_pay TEXT := NULLIF(trim(p_provider_payment_id), '');
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_sub
  FROM public.user_subscriptions
  WHERE id = p_subscription_id
    AND user_id = v_user_id
    AND provider_name = p_provider;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found' USING ERRCODE = 'P0005';
  END IF;

  IF v_sub.status = 'active' THEN
    IF v_pay IS NOT NULL THEN
      UPDATE public.billing_payments
      SET status = 'succeeded',
          paid_at = COALESCE(paid_at, NOW()),
          verified_at = COALESCE(verified_at, NOW()),
          provider_payment_id = v_pay
      WHERE subscription_id = p_subscription_id
        AND status = 'pending';
    END IF;
    RETURN jsonb_build_object('success', true, 'idempotent', true);
  END IF;

  IF v_sub.status NOT IN ('pending', 'incomplete', 'past_due') THEN
    RAISE EXCEPTION 'Subscription % cannot be confirmed from status %', p_subscription_id, v_sub.status;
  END IF;

  UPDATE public.user_subscriptions
  SET status = 'active',
      provider_subscription_id = COALESCE(p_provider_subscription_id, provider_subscription_id),
      current_period_start = NOW(),
      last_provider_payment_id = p_provider_payment_id,
      cancel_at_period_end = CASE WHEN v_sub.plan_tier = 'basic' THEN true ELSE cancel_at_period_end END,
      updated_at = NOW()
  WHERE id = p_subscription_id;

  UPDATE public.billing_payments
  SET status = 'succeeded',
      paid_at = NOW(),
      verified_at = NOW(),
      provider_payment_id = p_provider_payment_id
  WHERE subscription_id = p_subscription_id AND status = 'pending';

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
    v_user_id, p_subscription_id, v_inv_number, 'issued',
    COALESCE(v_base_minor, 0), COALESCE(v_gst_minor, 0), COALESCE(v_charge_minor, 0),
    18.00, 'INR', v_sub.plan_tier, v_sub.billing_interval, false,
    jsonb_build_object('provider', p_provider, 'plan_name', COALESCE(v_plan.display_name, v_sub.plan_tier))
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  PERFORM public.grant_razorpay_membership_credits(
    v_user_id, p_subscription_id, v_sub.plan_tier, v_sub.billing_interval, to_char(NOW(), 'YYYY-MM')
  );

  INSERT INTO public.subscription_renewal_records (
    subscription_id, provider, billing_path, provider_payment_id, period_key, status, amount_minor
  ) VALUES (
    p_subscription_id,
    p_provider,
    COALESCE(v_sub.billing_path, 'manual'),
    p_provider_payment_id,
    to_char(NOW(), 'YYYY-MM'),
    'succeeded',
    COALESCE(v_charge_minor, 0)
  )
  ON CONFLICT (subscription_id, period_key, billing_path) DO NOTHING;

  RETURN jsonb_build_object('success', true, 'idempotent', false, 'invoice_number', v_inv_number);
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_provider_subscription FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_provider_subscription TO authenticated;