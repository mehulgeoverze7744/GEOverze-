-- Successful plan upgrades start a new billing period anchored at captured payment time.

CREATE OR REPLACE FUNCTION public.membership_billing_period_end(
  p_period_start TIMESTAMPTZ,
  p_billing_interval TEXT
)
RETURNS TIMESTAMPTZ
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT p_period_start + CASE
    WHEN p_billing_interval = 'annual' THEN INTERVAL '1 year'
    ELSE INTERVAL '1 month'
  END;
$$;

COMMENT ON FUNCTION public.membership_billing_period_end(timestamptz, text) IS
  'End of the current paid period (exclusive-style anchor used across membership checkout).';

CREATE OR REPLACE FUNCTION public.apply_razorpay_upgrade_billing_period(
  p_subscription_id UUID,
  p_upgrade_payment_id UUID,
  p_period_anchor TIMESTAMPTZ,
  p_billing_interval TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.user_subscriptions%ROWTYPE;
  v_period_end TIMESTAMPTZ;
BEGIN
  IF p_subscription_id IS NULL OR p_upgrade_payment_id IS NULL OR p_period_anchor IS NULL THEN
    RETURN;
  END IF;

  SELECT * INTO v_sub FROM public.user_subscriptions WHERE id = p_subscription_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found for billing period reset' USING ERRCODE = 'P0005';
  END IF;

  IF v_sub.metadata->>'upgrade_period_payment_id' = p_upgrade_payment_id::TEXT THEN
    RETURN;
  END IF;

  v_period_end := public.membership_billing_period_end(p_period_anchor, COALESCE(p_billing_interval, 'monthly'));

  UPDATE public.user_subscriptions
  SET
    current_period_start = p_period_anchor,
    current_period_end   = v_period_end,
    next_billing_at      = v_period_end,
    cancel_at_period_end = false,
    cancelled_at         = NULL,
    updated_at           = NOW(),
    metadata             = metadata || jsonb_build_object(
      'upgrade_period_payment_id', p_upgrade_payment_id::TEXT,
      'upgrade_period_anchor',     p_period_anchor::TEXT,
      'pro_entitlement_started_at', p_period_anchor::TEXT
    )
  WHERE id = p_subscription_id;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_razorpay_upgrade_billing_period(uuid, uuid, timestamptz, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_razorpay_upgrade_billing_period(uuid, uuid, timestamptz, text) TO service_role;

-- Patch confirm paths (shared period reset after payment succeeded).
CREATE OR REPLACE FUNCTION public.confirm_razorpay_upgrade_for_user(
  p_user_id UUID,
  p_upgrade_payment_id UUID,
  p_provider_payment_id TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id        UUID := p_user_id;
  v_pay            RECORD;
  v_sub            RECORD;
  v_current_plan   RECORD;
  v_target_plan    RECORD;
  v_from_tier      TEXT;
  v_to_tier        TEXT;
  v_interval       TEXT;
  v_inv_number     TEXT;
  v_inv_id         UUID;
  v_base_minor     BIGINT;
  v_gst_minor      BIGINT;
  v_charge_minor   BIGINT;
  v_period_anchor  TIMESTAMPTZ;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id required' USING ERRCODE = 'P0001';
  END IF;

  SELECT bp.*
  INTO v_pay
  FROM public.billing_payments bp
  WHERE bp.id      = p_upgrade_payment_id
    AND bp.user_id = v_user_id
    AND bp.provider = 'razorpay'
    AND (bp.metadata->>'payment_type') = 'upgrade';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Upgrade payment not found or not owned by user' USING ERRCODE = 'P0005';
  END IF;

  v_from_tier     := v_pay.metadata->>'from_plan_tier';
  v_to_tier       := v_pay.metadata->>'to_plan_tier';
  v_interval      := COALESCE(v_pay.metadata->>'billing_interval', 'monthly');
  v_base_minor    := (v_pay.metadata->>'base_amount_minor')::BIGINT;
  v_gst_minor     := (v_pay.metadata->>'gst_amount_minor')::BIGINT;
  v_charge_minor  := v_pay.charge_amount_minor;

  IF v_pay.status = 'succeeded' THEN
    SELECT invoice_number INTO v_inv_number
    FROM public.billing_invoices
    WHERE subscription_id = v_pay.subscription_id
      AND (metadata->>'payment_type') = 'upgrade'
    ORDER BY created_at DESC LIMIT 1;
    RETURN json_build_object(
      'success', true,
      'invoice_number', COALESCE(v_inv_number, ''),
      'already_active', true,
      'subscription_id', v_pay.subscription_id
    );
  END IF;

  IF v_pay.status != 'pending' THEN
    RAISE EXCEPTION 'Upgrade payment % is in status %, cannot process', p_upgrade_payment_id, v_pay.status;
  END IF;

  SELECT * INTO v_sub
  FROM public.user_subscriptions
  WHERE id = v_pay.subscription_id
    AND user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found for upgrade payment' USING ERRCODE = 'P0005';
  END IF;

  v_period_anchor := COALESCE(v_pay.paid_at, NOW());

  UPDATE public.billing_payments
  SET status = 'succeeded',
      paid_at = v_period_anchor,
      provider_payment_id = COALESCE(p_provider_payment_id, provider_payment_id)
  WHERE id = p_upgrade_payment_id;

  PERFORM public.apply_razorpay_upgrade_billing_period(
    v_pay.subscription_id,
    p_upgrade_payment_id,
    v_period_anchor,
    v_interval
  );

  UPDATE public.user_subscriptions
  SET
    plan_tier  = v_to_tier,
    updated_at = NOW(),
    metadata   = metadata || jsonb_build_object(
      'upgraded_at',        NOW()::TEXT,
      'upgraded_from',      v_from_tier,
      'upgraded_to',        v_to_tier,
      'upgrade_payment_id', p_upgrade_payment_id::TEXT
    )
  WHERE id = v_pay.subscription_id;

  SELECT * INTO v_current_plan FROM public.subscription_plans WHERE tier = v_from_tier;
  SELECT * INTO v_target_plan  FROM public.subscription_plans WHERE tier = v_to_tier;

  v_inv_number := 'INV' || LPAD(nextval('billing_invoice_seq')::TEXT, 6, '0') || '-UPG';
  INSERT INTO public.billing_invoices (
    user_id, subscription_id, invoice_number, status,
    base_amount_minor, gst_amount_minor, total_amount_minor,
    gst_rate_percent, charge_currency, plan_tier, billing_interval,
    is_mock, metadata
  ) VALUES (
    v_user_id, v_pay.subscription_id, v_inv_number, 'issued',
    v_base_minor, v_gst_minor, v_charge_minor, 18.00, 'INR',
    v_to_tier, v_interval, false,
    jsonb_build_object(
      'is_mock',        false,
      'payment_type',   'upgrade',
      'from_plan_tier', v_from_tier,
      'to_plan_tier',   v_to_tier,
      'credit_rupees',  (v_pay.metadata->>'credit_rupees')::NUMERIC,
      'upgrade_rupees', (v_pay.metadata->>'upgrade_rupees')::NUMERIC,
      'label', 'Upgrade: ' || UPPER(v_from_tier) || ' -> ' || UPPER(v_to_tier)
    )
  ) RETURNING id INTO v_inv_id;

  UPDATE public.billing_payments
  SET provider_invoice_id = v_inv_number,
      metadata = metadata || jsonb_build_object('invoice_id', v_inv_id::TEXT)
  WHERE id = p_upgrade_payment_id;

  PERFORM public.apply_razorpay_upgrade_credit_delta(
    v_user_id,
    v_pay.subscription_id,
    p_upgrade_payment_id,
    v_from_tier,
    v_to_tier,
    v_inv_number,
    COALESCE(v_current_plan.monthly_credit_grant, 0),
    COALESCE(v_target_plan.monthly_credit_grant, 0),
    COALESCE(v_target_plan.rollover_tier_key, v_to_tier)
  );

  RETURN json_build_object(
    'success',        true,
    'invoice_number', v_inv_number,
    'already_active', false,
    'subscription_id', v_pay.subscription_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_razorpay_upgrade_for_user(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_razorpay_upgrade_for_user(uuid, uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.confirm_razorpay_upgrade(
  p_upgrade_payment_id UUID,
  p_provider_payment_id TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id        UUID := auth.uid();
  v_pay            RECORD;
  v_sub            RECORD;
  v_current_plan   RECORD;
  v_target_plan    RECORD;
  v_from_tier      TEXT;
  v_to_tier        TEXT;
  v_interval       TEXT;
  v_inv_number     TEXT;
  v_inv_id         UUID;
  v_base_minor     BIGINT;
  v_gst_minor      BIGINT;
  v_charge_minor   BIGINT;
  v_period_anchor  TIMESTAMPTZ;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  SELECT bp.*
  INTO v_pay
  FROM public.billing_payments bp
  WHERE bp.id      = p_upgrade_payment_id
    AND bp.user_id = v_user_id
    AND bp.provider = 'razorpay'
    AND (bp.metadata->>'payment_type') = 'upgrade';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Upgrade payment not found or not owned by user' USING ERRCODE = 'P0005';
  END IF;

  v_from_tier     := v_pay.metadata->>'from_plan_tier';
  v_to_tier       := v_pay.metadata->>'to_plan_tier';
  v_interval      := COALESCE(v_pay.metadata->>'billing_interval', 'monthly');
  v_base_minor    := (v_pay.metadata->>'base_amount_minor')::BIGINT;
  v_gst_minor     := (v_pay.metadata->>'gst_amount_minor')::BIGINT;
  v_charge_minor  := v_pay.charge_amount_minor;

  IF v_pay.status = 'succeeded' THEN
    SELECT invoice_number INTO v_inv_number
    FROM public.billing_invoices
    WHERE subscription_id = v_pay.subscription_id
      AND (metadata->>'payment_type') = 'upgrade'
    ORDER BY created_at DESC LIMIT 1;
    RETURN json_build_object(
      'success', true,
      'invoice_number', COALESCE(v_inv_number, ''),
      'already_active', true,
      'subscription_id', v_pay.subscription_id
    );
  END IF;

  IF v_pay.status != 'pending' THEN
    RAISE EXCEPTION 'Upgrade payment % is in status %, cannot process', p_upgrade_payment_id, v_pay.status;
  END IF;

  SELECT * INTO v_sub
  FROM public.user_subscriptions
  WHERE id = v_pay.subscription_id
    AND user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found for upgrade payment' USING ERRCODE = 'P0005';
  END IF;

  v_period_anchor := COALESCE(v_pay.paid_at, NOW());

  UPDATE public.billing_payments
  SET status = 'succeeded',
      paid_at = v_period_anchor,
      provider_payment_id = COALESCE(p_provider_payment_id, provider_payment_id)
  WHERE id = p_upgrade_payment_id;

  PERFORM public.apply_razorpay_upgrade_billing_period(
    v_pay.subscription_id,
    p_upgrade_payment_id,
    v_period_anchor,
    v_interval
  );

  UPDATE public.user_subscriptions
  SET
    plan_tier  = v_to_tier,
    updated_at = NOW(),
    metadata   = metadata || jsonb_build_object(
      'upgraded_at',        NOW()::TEXT,
      'upgraded_from',      v_from_tier,
      'upgraded_to',        v_to_tier,
      'upgrade_payment_id', p_upgrade_payment_id::TEXT
    )
  WHERE id = v_pay.subscription_id;

  SELECT * INTO v_current_plan FROM public.subscription_plans WHERE tier = v_from_tier;
  SELECT * INTO v_target_plan  FROM public.subscription_plans WHERE tier = v_to_tier;

  v_inv_number := 'INV' || LPAD(nextval('billing_invoice_seq')::TEXT, 6, '0') || '-UPG';
  INSERT INTO public.billing_invoices (
    user_id, subscription_id, invoice_number, status,
    base_amount_minor, gst_amount_minor, total_amount_minor,
    gst_rate_percent, charge_currency, plan_tier, billing_interval,
    is_mock, metadata
  ) VALUES (
    v_user_id, v_pay.subscription_id, v_inv_number, 'issued',
    v_base_minor, v_gst_minor, v_charge_minor, 18.00, 'INR',
    v_to_tier, v_interval, false,
    jsonb_build_object(
      'is_mock',        false,
      'payment_type',   'upgrade',
      'from_plan_tier', v_from_tier,
      'to_plan_tier',   v_to_tier,
      'credit_rupees',  (v_pay.metadata->>'credit_rupees')::NUMERIC,
      'upgrade_rupees', (v_pay.metadata->>'upgrade_rupees')::NUMERIC,
      'label', 'Upgrade: ' || UPPER(v_from_tier) || ' -> ' || UPPER(v_to_tier)
    )
  ) RETURNING id INTO v_inv_id;

  UPDATE public.billing_payments
  SET provider_invoice_id = v_inv_number,
      metadata = metadata || jsonb_build_object('invoice_id', v_inv_id::TEXT)
  WHERE id = p_upgrade_payment_id;

  PERFORM public.apply_razorpay_upgrade_credit_delta(
    v_user_id,
    v_pay.subscription_id,
    p_upgrade_payment_id,
    v_from_tier,
    v_to_tier,
    v_inv_number,
    COALESCE(v_current_plan.monthly_credit_grant, 0),
    COALESCE(v_target_plan.monthly_credit_grant, 0),
    COALESCE(v_target_plan.rollover_tier_key, v_to_tier)
  );

  RETURN json_build_object(
    'success',        true,
    'invoice_number', v_inv_number,
    'already_active', false,
    'subscription_id', v_pay.subscription_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.confirm_razorpay_upgrade(uuid, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.confirm_razorpay_upgrade(uuid, text) FROM PUBLIC, anon;

-- get_my_membership: show plan monthly allocation (e.g. Pro 25), not only last grant row.
CREATE OR REPLACE FUNCTION public.get_my_membership()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_tier text;
  v_plan public.subscription_plans%ROWTYPE;
  v_sub public.user_subscriptions%ROWTYPE;
  v_usage jsonb;
  v_credits integer := 0;
  v_grant integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_tier := public.resolve_user_subscription_tier(v_uid);
  SELECT * INTO v_plan FROM public.subscription_plans WHERE tier = v_tier;
  SELECT * INTO v_sub
  FROM public.user_subscriptions us
  WHERE us.user_id = v_uid
    AND us.status IN ('trialing', 'active', 'past_due')
    AND (us.current_period_end IS NULL OR us.current_period_end > now())
  ORDER BY us.current_period_start DESC, us.created_at DESC
  LIMIT 1;

  v_usage := public.membership_quiz_usage_snapshot(v_uid);

  SELECT coalesce(up.credits, 0) INTO v_credits
  FROM public.user_progression up
  WHERE up.user_id = v_uid;

  SELECT coalesce(mcg.credit_amount, 0) INTO v_grant
  FROM public.membership_credit_grants mcg
  WHERE mcg.user_id = v_uid AND mcg.status = 'completed'
  ORDER BY mcg.grant_period_start DESC, mcg.created_at DESC
  LIMIT 1;

  RETURN jsonb_build_object(
    'user_id', v_uid,
    'tier', v_tier,
    'plan_name', v_plan.display_name,
    'status', coalesce(v_sub.status, 'active'),
    'started_at', v_sub.started_at,
    'current_period_start', v_sub.current_period_start,
    'current_period_end', v_sub.current_period_end,
    'renewal_date', coalesce(v_sub.next_billing_at, v_sub.current_period_end),
    'cancel_at_period_end', coalesce(v_sub.cancel_at_period_end, false),
    'cancelled_at', v_sub.cancelled_at,
    'billing_interval', v_sub.billing_interval,
    'monthly_quiz_limit', v_plan.monthly_quiz_limit,
    'solo_quiz_limit', v_plan.solo_quiz_limit,
    'pvp_limit', v_plan.pvp_limit,
    'multiplayer_limit', v_plan.multiplayer_limit,
    'monthly_credit_grant', v_plan.monthly_credit_grant,
    'credit_rollover_months', v_plan.credit_rollover_months,
    'available_credits', v_credits,
    'period_grant_amount', coalesce(v_plan.monthly_credit_grant, v_grant, 0),
    'gstore_discount_bps', v_plan.gstore_discount_bps,
    'library_access', CASE
      WHEN public.library_tier_rank(v_tier) >= public.library_tier_rank('pro') THEN 'full'
      WHEN public.library_tier_rank(v_tier) >= public.library_tier_rank('basic') THEN 'limited'
      ELSE 'browse'
    END,
    'pvp_access', (v_plan.pvp_limit IS NULL OR v_plan.pvp_limit > 0),
    'multiplayer_access', (v_plan.multiplayer_limit IS NULL OR v_plan.multiplayer_limit > 0),
    'all_atlases', public.library_tier_rank(v_tier) >= public.library_tier_rank('pro'),
    'advanced_analytics', public.library_tier_rank(v_tier) >= public.library_tier_rank('pro'),
    'member_challenges', public.library_tier_rank(v_tier) >= public.library_tier_rank('pro'),
    'creator_studio', public.library_tier_rank(v_tier) >= public.library_tier_rank('advance'),
    'quiz_usage', v_usage
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_membership() TO authenticated;

-- Correct thegvrze Pro upgrade period (capture-paid_at anchor, idempotent key).
DO $$
DECLARE
  v_pay RECORD;
BEGIN
  SELECT bp.id, bp.subscription_id, bp.paid_at, bp.metadata->>'billing_interval' AS billing_interval
  INTO v_pay
  FROM public.billing_payments bp
  WHERE bp.id = '812e11f3-bfa2-4123-a01f-99b0f24d6e3f'
    AND bp.status = 'succeeded'
    AND bp.user_id = '47a2185d-7c21-43c9-a19d-17d9a2ae6299';

  IF FOUND AND v_pay.paid_at IS NOT NULL THEN
    UPDATE public.user_subscriptions
    SET metadata = metadata - 'upgrade_period_payment_id'
    WHERE id = v_pay.subscription_id
      AND metadata->>'upgrade_period_payment_id' IS NOT NULL
      AND metadata->>'upgrade_period_payment_id' <> v_pay.id::TEXT;

    PERFORM public.apply_razorpay_upgrade_billing_period(
      v_pay.subscription_id,
      v_pay.id,
      v_pay.paid_at,
      COALESCE(v_pay.billing_interval, 'monthly')
    );
  END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';