-- Service-role only: confirm membership for a specific user after server-side Razorpay verification.
-- Mirrors confirm_razorpay_subscription but binds p_user_id instead of auth.uid().

CREATE OR REPLACE FUNCTION public.confirm_razorpay_subscription_for_user(
  p_user_id UUID,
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
  v_sub RECORD;
  v_plan RECORD;
  v_inv_number TEXT;
  v_base_minor BIGINT;
  v_gst_minor BIGINT;
  v_charge_minor BIGINT;
  v_pay TEXT := NULLIF(trim(p_provider_payment_id), '');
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
    p_user_id, p_subscription_id, v_inv_number, 'issued',
    COALESCE(v_base_minor, 0), COALESCE(v_gst_minor, 0), COALESCE(v_charge_minor, 0),
    18.00, 'INR', v_sub.plan_tier, v_sub.billing_interval, false,
    jsonb_build_object('provider', 'razorpay', 'plan_name', COALESCE(v_plan.display_name, v_sub.plan_tier))
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  PERFORM public.grant_razorpay_membership_credits(
    p_user_id, p_subscription_id, v_sub.plan_tier, v_sub.billing_interval, to_char(NOW(), 'YYYY-MM')
  );

  RETURN jsonb_build_object('success', true, 'idempotent', false, 'invoice_number', v_inv_number);
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_razorpay_subscription_for_user FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_razorpay_subscription_for_user TO service_role;