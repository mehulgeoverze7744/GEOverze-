-- ============================================================
-- GVRZE multi-gateway payments: Cashfree primary, Razorpay secondary
-- Additive only. Historical Razorpay rows are preserved.
-- Sandbox/test implementation — live activation is an ops step, not this SQL.
-- ============================================================

-- ── 1. Extend provider CHECK constraints ─────────────────────────────────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_providers_id_check') THEN
    ALTER TABLE public.payment_providers DROP CONSTRAINT payment_providers_id_check;
  END IF;
END $$;
ALTER TABLE public.payment_providers
  ADD CONSTRAINT payment_providers_id_check
  CHECK (id = ANY (ARRAY['razorpay'::text, 'stripe'::text, 'paypal'::text, 'mock'::text, 'cashfree'::text]));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_payments_provider_allowed') THEN
    ALTER TABLE public.billing_payments DROP CONSTRAINT billing_payments_provider_allowed;
  END IF;
END $$;
ALTER TABLE public.billing_payments
  ADD CONSTRAINT billing_payments_provider_allowed
  CHECK (provider = ANY (ARRAY['razorpay'::text, 'stripe'::text, 'mock'::text, 'cashfree'::text]));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_provider_prices_provider_allowed') THEN
    ALTER TABLE public.billing_provider_prices DROP CONSTRAINT billing_provider_prices_provider_allowed;
  END IF;
END $$;
ALTER TABLE public.billing_provider_prices
  ADD CONSTRAINT billing_provider_prices_provider_allowed
  CHECK (provider = ANY (ARRAY['razorpay'::text, 'stripe'::text, 'mock'::text, 'cashfree'::text]));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_provider_plan_instances_provider_allowed') THEN
    ALTER TABLE public.billing_provider_plan_instances DROP CONSTRAINT billing_provider_plan_instances_provider_allowed;
  END IF;
END $$;
ALTER TABLE public.billing_provider_plan_instances
  ADD CONSTRAINT billing_provider_plan_instances_provider_allowed
  CHECK (provider = ANY (ARRAY['razorpay'::text, 'stripe'::text, 'mock'::text, 'cashfree'::text]));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_webhook_events_provider_allowed') THEN
    ALTER TABLE public.billing_webhook_events DROP CONSTRAINT billing_webhook_events_provider_allowed;
  END IF;
END $$;
ALTER TABLE public.billing_webhook_events
  ADD CONSTRAINT billing_webhook_events_provider_allowed
  CHECK (provider = ANY (ARRAY['razorpay'::text, 'stripe'::text, 'mock'::text, 'cashfree'::text]));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'gstore_payments_provider_check') THEN
    ALTER TABLE public.gstore_payments DROP CONSTRAINT gstore_payments_provider_check;
  END IF;
END $$;
ALTER TABLE public.gstore_payments
  ADD CONSTRAINT gstore_payments_provider_check
  CHECK (provider = ANY (ARRAY['razorpay'::text, 'mock'::text, 'credits'::text, 'cashfree'::text]));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_audit_log_provider_check') THEN
    ALTER TABLE public.payment_audit_log DROP CONSTRAINT payment_audit_log_provider_check;
  END IF;
END $$;
ALTER TABLE public.payment_audit_log
  ADD CONSTRAINT payment_audit_log_provider_check
  CHECK (provider = ANY (ARRAY['razorpay'::text, 'stripe'::text, 'paypal'::text, 'mock'::text, 'system'::text, 'cashfree'::text]));

-- ── 2. Additive columns ──────────────────────────────────────────────────

ALTER TABLE public.payment_webhook_events
  ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'razorpay';

ALTER TABLE public.payment_webhook_events
  ADD COLUMN IF NOT EXISTS provider_event_id TEXT;

UPDATE public.payment_webhook_events
SET provider_event_id = razorpay_event_id
WHERE provider_event_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS payment_webhook_events_provider_event_uidx
  ON public.payment_webhook_events (provider, provider_event_id);

ALTER TABLE public.billing_payments
  ADD COLUMN IF NOT EXISTS payment_environment TEXT NOT NULL DEFAULT 'sandbox';

ALTER TABLE public.billing_payments
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;

ALTER TABLE public.gstore_payments
  ADD COLUMN IF NOT EXISTS payment_environment TEXT NOT NULL DEFAULT 'sandbox';

ALTER TABLE public.gstore_payments
  ADD COLUMN IF NOT EXISTS failure_reason TEXT;

ALTER TABLE public.user_subscriptions
  ADD COLUMN IF NOT EXISTS billing_path TEXT NOT NULL DEFAULT 'manual';

UPDATE public.user_subscriptions
SET billing_path = 'automatic'
WHERE provider_name = 'razorpay'
  AND COALESCE(provider_subscription_id, '') LIKE 'sub_%'
  AND billing_path = 'manual';

-- ── 3. Gateway settings + ledgers ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.payment_gateway_settings (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  primary_gateway TEXT NOT NULL DEFAULT 'cashfree'
    CHECK (primary_gateway IN ('cashfree', 'razorpay')),
  secondary_gateway TEXT NOT NULL DEFAULT 'razorpay'
    CHECK (secondary_gateway IN ('cashfree', 'razorpay')),
  cashfree_enabled BOOLEAN NOT NULL DEFAULT true,
  razorpay_enabled BOOLEAN NOT NULL DEFAULT true,
  payment_environment TEXT NOT NULL DEFAULT 'sandbox'
    CHECK (payment_environment IN ('sandbox', 'production')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT
);

ALTER TABLE public.payment_gateway_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_gateway_settings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.payment_gateway_settings TO service_role;

INSERT INTO public.payment_gateway_settings (id, primary_gateway, secondary_gateway, cashfree_enabled, razorpay_enabled, payment_environment)
VALUES ('default', 'cashfree', 'razorpay', true, true, 'sandbox')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.payment_refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL CHECK (provider IN ('cashfree', 'razorpay', 'mock')),
  internal_payment_id UUID,
  provider_order_id TEXT,
  provider_payment_id TEXT,
  provider_refund_id TEXT,
  amount_minor BIGINT NOT NULL CHECK (amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  reason TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  payment_environment TEXT NOT NULL DEFAULT 'sandbox',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

ALTER TABLE public.payment_refunds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_refunds FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.payment_refunds TO service_role;

CREATE TABLE IF NOT EXISTS public.payment_reconciliation_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  internal_id UUID,
  provider_order_id TEXT,
  provider_payment_id TEXT,
  provider_subscription_id TEXT,
  outcome TEXT NOT NULL,
  raw_status TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS payment_reconciliation_attempts_internal_idx
  ON public.payment_reconciliation_attempts (internal_id, created_at DESC);

ALTER TABLE public.payment_reconciliation_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_reconciliation_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.payment_reconciliation_attempts TO service_role;

CREATE TABLE IF NOT EXISTS public.subscription_provider_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.user_subscriptions(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('cashfree', 'razorpay', 'mock')),
  provider_subscription_id TEXT,
  provider_customer_id TEXT,
  billing_path TEXT NOT NULL DEFAULT 'manual' CHECK (billing_path IN ('automatic', 'manual')),
  payment_environment TEXT NOT NULL DEFAULT 'sandbox',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, provider_subscription_id)
);

ALTER TABLE public.subscription_provider_mappings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.subscription_provider_mappings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.subscription_provider_mappings TO service_role;

CREATE TABLE IF NOT EXISTS public.subscription_renewal_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.user_subscriptions(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  billing_path TEXT NOT NULL CHECK (billing_path IN ('automatic', 'manual')),
  provider_payment_id TEXT,
  period_key TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed')),
  amount_minor BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subscription_id, period_key, billing_path)
);

ALTER TABLE public.subscription_renewal_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.subscription_renewal_records FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.subscription_renewal_records TO service_role;

-- ── 4. Seed Cashfree as primary provider + catalog rows ───────────────────

INSERT INTO public.payment_providers (
  id, name, enabled, supports_one_time, supports_subscriptions,
  supported_countries, supported_currencies, priority, admin_note
) VALUES (
  'cashfree', 'Cashfree', true, true, true,
  ARRAY['IN'], ARRAY['INR'], 1,
  'PRIMARY sandbox gateway. Live payments require explicit approval.'
)
ON CONFLICT (id) DO UPDATE
SET enabled = EXCLUDED.enabled,
    priority = EXCLUDED.priority,
    admin_note = EXCLUDED.admin_note,
    updated_at = NOW();

UPDATE public.payment_providers
SET priority = 2,
    admin_note = 'SECONDARY sandbox gateway. Historical Razorpay transactions are retained.',
    updated_at = NOW()
WHERE id = 'razorpay';

INSERT INTO public.billing_provider_prices
  (id, provider, plan_tier, billing_interval, currency,
   pricing_mode, price_lock_policy, rounding_mode, active, metadata)
VALUES
  ('c0ffee00-0000-4000-8000-000000000001', 'cashfree', 'basic', 'monthly', 'INR',
   'fixed', 'locked_at_signup', 'half_up_minor_unit', true, '{"sandbox":true}'),
  ('c0ffee00-0000-4000-8000-000000000002', 'cashfree', 'basic', 'annual', 'INR',
   'fixed', 'locked_at_signup', 'half_up_minor_unit', true, '{"sandbox":true}'),
  ('c0ffee00-0000-4000-8000-000000000003', 'cashfree', 'pro', 'monthly', 'INR',
   'fixed', 'locked_at_signup', 'half_up_minor_unit', true, '{"sandbox":true}'),
  ('c0ffee00-0000-4000-8000-000000000004', 'cashfree', 'pro', 'annual', 'INR',
   'fixed', 'locked_at_signup', 'half_up_minor_unit', true, '{"sandbox":true}'),
  ('c0ffee00-0000-4000-8000-000000000005', 'cashfree', 'advance', 'monthly', 'INR',
   'fixed', 'locked_at_signup', 'half_up_minor_unit', true, '{"sandbox":true}'),
  ('c0ffee00-0000-4000-8000-000000000006', 'cashfree', 'advance', 'annual', 'INR',
   'fixed', 'locked_at_signup', 'half_up_minor_unit', true, '{"sandbox":true}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.billing_provider_plan_instances
  (id, provider, provider_plan_id, billing_provider_price_id,
   charge_currency, charge_amount_minor, billing_interval,
   catalog_usd_amount_cents, metadata)
VALUES
  ('c0ffee00-0000-4000-8000-000000000011', 'cashfree', 'cashfree_basic_monthly',
   'c0ffee00-0000-4000-8000-000000000001', 'INR', 9900, 'monthly', 0, '{"plan_tier":"basic"}'),
  ('c0ffee00-0000-4000-8000-000000000012', 'cashfree', 'cashfree_basic_annual',
   'c0ffee00-0000-4000-8000-000000000002', 'INR', 99900, 'annual', 0, '{"plan_tier":"basic"}'),
  ('c0ffee00-0000-4000-8000-000000000013', 'cashfree', 'cashfree_pro_monthly',
   'c0ffee00-0000-4000-8000-000000000003', 'INR', 39900, 'monthly', 0, '{"plan_tier":"pro"}'),
  ('c0ffee00-0000-4000-8000-000000000014', 'cashfree', 'cashfree_pro_annual',
   'c0ffee00-0000-4000-8000-000000000004', 'INR', 399900, 'annual', 0, '{"plan_tier":"pro"}'),
  ('c0ffee00-0000-4000-8000-000000000015', 'cashfree', 'cashfree_advance_monthly',
   'c0ffee00-0000-4000-8000-000000000005', 'INR', 99900, 'monthly', 0, '{"plan_tier":"advance"}'),
  ('c0ffee00-0000-4000-8000-000000000016', 'cashfree', 'cashfree_advance_annual',
   'c0ffee00-0000-4000-8000-000000000006', 'INR', 800000, 'annual', 0, '{"plan_tier":"advance"}')
ON CONFLICT (id) DO NOTHING;

-- ── 5. Webhook claim (provider-aware, keeps Razorpay function) ───────────

CREATE OR REPLACE FUNCTION public.claim_provider_webhook_event(
  p_provider TEXT,
  p_provider_event_id TEXT,
  p_event_type TEXT,
  p_payload JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.payment_webhook_events;
  v_id UUID;
  v_namespaced TEXT := p_provider || ':' || p_provider_event_id;
BEGIN
  SELECT * INTO v_existing
  FROM public.payment_webhook_events
  WHERE razorpay_event_id = v_namespaced
     OR (provider = p_provider AND provider_event_id = p_provider_event_id);

  IF FOUND THEN
    RETURN jsonb_build_object(
      'id', v_existing.id,
      'duplicate', true,
      'processed', v_existing.processed
    );
  END IF;

  INSERT INTO public.payment_webhook_events (
    razorpay_event_id, event_type, payload, processed, provider, provider_event_id
  ) VALUES (
    v_namespaced, p_event_type, COALESCE(p_payload, '{}'::jsonb), false, p_provider, p_provider_event_id
  )
  ON CONFLICT (razorpay_event_id) DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    SELECT * INTO v_existing
    FROM public.payment_webhook_events
    WHERE razorpay_event_id = v_namespaced;
    RETURN jsonb_build_object(
      'id', v_existing.id,
      'duplicate', true,
      'processed', v_existing.processed
    );
  END IF;

  RETURN jsonb_build_object('id', v_id, 'duplicate', false, 'processed', false);
END;
$$;

REVOKE ALL ON FUNCTION public.claim_provider_webhook_event FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_provider_webhook_event TO service_role;

-- ── 6. Provider-agnostic membership begin/confirm ────────────────────────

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
  v_path TEXT := COALESCE(NULLIF(p_billing_path, ''), 'manual');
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
      'gst_amount_minor', p_gst_amount_minor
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
      'billing_path', v_path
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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.billing_payments
  SET status = 'failed',
      failure_reason = p_failure_reason
  WHERE subscription_id = p_subscription_id
    AND user_id = v_user_id
    AND provider = p_provider
    AND status = 'pending';

  UPDATE public.user_subscriptions
  SET metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('last_payment_failed', true, 'failure_reason', p_failure_reason),
      updated_at = NOW()
  WHERE id = p_subscription_id
    AND user_id = v_user_id
    AND provider_name = p_provider
    AND status IN ('pending', 'incomplete');

  RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION public.mark_provider_payment_failed FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_provider_payment_failed TO authenticated;

CREATE OR REPLACE FUNCTION public.attach_gstore_provider_order(
  p_order_id UUID,
  p_payment_id UUID,
  p_provider TEXT,
  p_provider_order_id TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.gstore_payments
  SET provider = p_provider,
      provider_order_id = p_provider_order_id,
      updated_at = NOW()
  WHERE id = p_payment_id
    AND order_id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.attach_gstore_provider_order FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.attach_gstore_provider_order TO authenticated;
GRANT EXECUTE ON FUNCTION public.attach_gstore_provider_order TO service_role;
