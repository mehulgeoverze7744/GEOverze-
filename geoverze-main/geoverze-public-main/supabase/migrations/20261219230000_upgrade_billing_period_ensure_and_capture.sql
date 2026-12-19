-- System-wide: every captured Basic→Pro upgrade anchors billing period at capture time.
-- Idempotent heal for upgrades confirmed before period reset existed.

CREATE OR REPLACE FUNCTION public.ensure_razorpay_upgrade_billing_period_for_payment(
  p_user_id UUID,
  p_upgrade_payment_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid            UUID := COALESCE(p_user_id, auth.uid());
  v_pay            RECORD;
  v_interval       TEXT;
  v_applied        BOOLEAN := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  SELECT bp.id,
         bp.subscription_id,
         bp.paid_at,
         bp.status,
         bp.metadata->>'to_plan_tier'     AS to_tier,
         bp.metadata->>'billing_interval' AS billing_interval
  INTO v_pay
  FROM public.billing_payments bp
  WHERE bp.id = p_upgrade_payment_id
    AND bp.user_id = v_uid
    AND bp.provider = 'razorpay'
    AND (bp.metadata->>'payment_type') = 'upgrade';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'payment_not_found');
  END IF;

  IF v_pay.status <> 'succeeded' OR v_pay.paid_at IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'payment_not_succeeded');
  END IF;

  IF COALESCE(v_pay.to_tier, '') <> 'pro' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_pro_upgrade');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.user_subscriptions us
    WHERE us.id = v_pay.subscription_id
      AND us.user_id = v_uid
      AND us.plan_tier = 'pro'
      AND us.status IN ('active', 'trialing', 'past_due')
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'subscription_not_pro');
  END IF;

  v_interval := COALESCE(v_pay.billing_interval, 'monthly');

  PERFORM public.apply_razorpay_upgrade_billing_period(
    v_pay.subscription_id,
    p_upgrade_payment_id,
    v_pay.paid_at,
    v_interval
  );

  SELECT (us.metadata->>'upgrade_period_payment_id' = p_upgrade_payment_id::TEXT)
  INTO v_applied
  FROM public.user_subscriptions us
  WHERE us.id = v_pay.subscription_id;

  RETURN jsonb_build_object(
    'ok', true,
    'healed', COALESCE(v_applied, false),
    'subscription_id', v_pay.subscription_id,
    'period_anchor', v_pay.paid_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_razorpay_upgrade_billing_period_for_payment(uuid, uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.ensure_razorpay_upgrade_billing_period_for_payment(uuid, uuid) FROM PUBLIC, anon;

CREATE OR REPLACE FUNCTION public.heal_missing_upgrade_billing_periods_for_user(p_user_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid   UUID := COALESCE(p_user_id, auth.uid());
  v_row   RECORD;
  v_count INT := 0;
  v_result JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  FOR v_row IN
    SELECT bp.id AS upgrade_payment_id
    FROM public.billing_payments bp
    INNER JOIN public.user_subscriptions us ON us.id = bp.subscription_id AND us.user_id = v_uid
    WHERE bp.user_id = v_uid
      AND bp.status = 'succeeded'
      AND (bp.metadata->>'payment_type') = 'upgrade'
      AND COALESCE(bp.metadata->>'to_plan_tier', '') = 'pro'
      AND bp.paid_at IS NOT NULL
      AND us.plan_tier = 'pro'
      AND us.status IN ('active', 'trialing', 'past_due')
      AND (us.metadata->>'upgrade_period_payment_id' IS DISTINCT FROM bp.id::TEXT)
  LOOP
    v_result := public.ensure_razorpay_upgrade_billing_period_for_payment(v_uid, v_row.upgrade_payment_id);
    IF COALESCE((v_result->>'healed')::BOOLEAN, false) THEN
      v_count := v_count + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'healed_count', v_count);
END;
$$;

GRANT EXECUTE ON FUNCTION public.heal_missing_upgrade_billing_periods_for_user(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.heal_missing_upgrade_billing_periods_for_user(uuid) FROM PUBLIC, anon;

-- Drop old 2-arg overloads so we can add optional capture timestamp (backward compatible default).
DROP FUNCTION IF EXISTS public.confirm_razorpay_upgrade_for_user(uuid, uuid, text);
DROP FUNCTION IF EXISTS public.confirm_razorpay_upgrade(uuid, text);

CREATE OR REPLACE FUNCTION public.confirm_razorpay_upgrade_for_user(
  p_user_id UUID,
  p_upgrade_payment_id UUID,
  p_provider_payment_id TEXT,
  p_capture_at TIMESTAMPTZ DEFAULT NULL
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
  v_heal           JSONB;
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
    v_heal := public.ensure_razorpay_upgrade_billing_period_for_payment(v_user_id, p_upgrade_payment_id);
    SELECT invoice_number INTO v_inv_number
    FROM public.billing_invoices
    WHERE subscription_id = v_pay.subscription_id
      AND (metadata->>'payment_type') = 'upgrade'
    ORDER BY created_at DESC LIMIT 1;
    RETURN json_build_object(
      'success', true,
      'invoice_number', COALESCE(v_inv_number, ''),
      'already_active', true,
      'subscription_id', v_pay.subscription_id,
      'period_heal', v_heal
    );
  END IF;

  IF v_pay.status != 'pending' THEN
    RAISE EXCEPTION 'Upgrade payment % is in status %, cannot process', p_upgrade_payment_id, v_pay.status;
  END IF;

  IF COALESCE(v_to_tier, '') <> 'pro' THEN
    RAISE EXCEPTION 'Upgrade target must be pro, got %', COALESCE(v_to_tier, '');
  END IF;

  SELECT * INTO v_sub
  FROM public.user_subscriptions
  WHERE id = v_pay.subscription_id
    AND user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found for upgrade payment' USING ERRCODE = 'P0005';
  END IF;

  v_period_anchor := COALESCE(p_capture_at, v_pay.paid_at, NOW());
  IF v_period_anchor > NOW() + INTERVAL '5 minutes' THEN
    RAISE EXCEPTION 'Capture timestamp cannot be in the future' USING ERRCODE = 'P0001';
  END IF;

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
      'is_mock', false, 'payment_type', 'upgrade',
      'from_plan_tier', v_from_tier, 'to_plan_tier', v_to_tier,
      'credit_rupees', (v_pay.metadata->>'credit_rupees')::NUMERIC,
      'upgrade_rupees', (v_pay.metadata->>'upgrade_rupees')::NUMERIC,
      'label', 'Upgrade: ' || UPPER(v_from_tier) || ' -> ' || UPPER(v_to_tier)
    )
  ) RETURNING id INTO v_inv_id;

  UPDATE public.billing_payments
  SET provider_invoice_id = v_inv_number,
      metadata = metadata || jsonb_build_object('invoice_id', v_inv_id::TEXT)
  WHERE id = p_upgrade_payment_id;

  PERFORM public.apply_razorpay_upgrade_credit_delta(
    v_user_id, v_pay.subscription_id, p_upgrade_payment_id,
    v_from_tier, v_to_tier, v_inv_number,
    COALESCE(v_current_plan.monthly_credit_grant, 0),
    COALESCE(v_target_plan.monthly_credit_grant, 0),
    COALESCE(v_target_plan.rollover_tier_key, v_to_tier)
  );

  RETURN json_build_object(
    'success', true,
    'invoice_number', v_inv_number,
    'already_active', false,
    'subscription_id', v_pay.subscription_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_razorpay_upgrade_for_user(uuid, uuid, text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_razorpay_upgrade_for_user(uuid, uuid, text, timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.confirm_razorpay_upgrade(
  p_upgrade_payment_id UUID,
  p_provider_payment_id TEXT,
  p_capture_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSON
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
  RETURN public.confirm_razorpay_upgrade_for_user(
    v_user_id,
    p_upgrade_payment_id,
    p_provider_payment_id,
    p_capture_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.confirm_razorpay_upgrade(uuid, text, timestamptz) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.confirm_razorpay_upgrade(uuid, text, timestamptz) FROM PUBLIC, anon;

NOTIFY pgrst, 'reload schema';