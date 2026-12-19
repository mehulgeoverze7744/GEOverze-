-- Service-role only: confirm captured upgrade after server-side Razorpay verification.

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
  v_grant_id       UUID;
  v_ledger_id      UUID;
  v_grant_key      TEXT;
  v_ledger_key     TEXT;
  v_additional_credits INT;
  v_period_start   TIMESTAMPTZ;
  v_period_end     TIMESTAMPTZ;
  v_expires_at     TIMESTAMPTZ;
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
  v_interval      := v_pay.metadata->>'billing_interval';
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

  UPDATE public.billing_payments
  SET status = 'succeeded',
      paid_at = NOW(),
      provider_payment_id = COALESCE(p_provider_payment_id, provider_payment_id)
  WHERE id = p_upgrade_payment_id;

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

  v_additional_credits := COALESCE(v_target_plan.monthly_credit_grant, 0)
                        - COALESCE(v_current_plan.monthly_credit_grant, 0);

  IF v_additional_credits > 0 THEN
    v_grant_key    := 'rzp_upgrade_grant_'  || p_upgrade_payment_id::TEXT;
    v_ledger_key   := 'rzp_upgrade_ledger_' || p_upgrade_payment_id::TEXT;
    v_period_start := DATE_TRUNC('month', NOW());
    v_period_end   := v_period_start + INTERVAL '1 month' - INTERVAL '1 second';
    v_expires_at   := DATE_TRUNC('month', NOW()) + INTERVAL '2 months' - INTERVAL '1 second';

    INSERT INTO public.membership_credit_grants (
      user_id, subscription_id, plan_tier, rollover_tier_key,
      credit_amount, status, grant_period_start, grant_period_end,
      idempotency_key, metadata
    ) VALUES (
      v_user_id, v_pay.subscription_id, v_to_tier,
      COALESCE(v_target_plan.rollover_tier_key, v_to_tier),
      v_additional_credits, 'completed',
      v_period_start, v_period_end,
      v_grant_key,
      jsonb_build_object(
        'is_mock',        false,
        'payment_type',   'upgrade',
        'from_plan_tier', v_from_tier,
        'to_plan_tier',   v_to_tier,
        'invoice_number', v_inv_number
      )
    )
    ON CONFLICT (idempotency_key) DO NOTHING
    RETURNING id INTO v_grant_id;

    IF v_grant_id IS NOT NULL THEN
      INSERT INTO public.credit_ledger_entries (
        user_id, amount, entry_type, idempotency_key,
        reference_type, reference_id,
        month_key, plan_tier_at_earn,
        remaining_amount, expires_at, metadata
      ) VALUES (
        v_user_id,
        v_additional_credits,
        'membership_grant',
        v_ledger_key,
        'membership_credit_grant',
        v_grant_id,
        DATE_TRUNC('month', NOW())::DATE,
        v_to_tier,
        v_additional_credits,
        v_expires_at,
        jsonb_build_object(
          'is_mock',        false,
          'payment_type',   'upgrade',
          'from_plan_tier', v_from_tier,
          'to_plan_tier',   v_to_tier
        )
      )
      ON CONFLICT (idempotency_key) DO NOTHING
      RETURNING id INTO v_ledger_id;

      IF v_ledger_id IS NOT NULL THEN
        UPDATE public.membership_credit_grants
        SET ledger_entry_id = v_ledger_id
        WHERE id = v_grant_id;
      END IF;

      INSERT INTO public.user_progression (user_id, credits, updated_at)
      VALUES (v_user_id, v_additional_credits, NOW())
      ON CONFLICT (user_id) DO UPDATE
      SET credits    = public.user_progression.credits + v_additional_credits,
          updated_at = NOW();
    END IF;
  END IF;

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