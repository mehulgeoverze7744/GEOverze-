-- GVRZE username + percentage coupons (no prefix).
-- Code shape: [USERNAME][DISCOUNT_PERCENTAGE], e.g. MEHUL20.
-- Settings are admin-managed. Redemptions are reserved until payment confirms.

CREATE TABLE IF NOT EXISTS public.gvrze_coupon_settings (
  id smallint PRIMARY KEY DEFAULT 1,
  enabled boolean NOT NULL DEFAULT true,
  gstore_enabled boolean NOT NULL DEFAULT true,
  membership_enabled boolean NOT NULL DEFAULT true,
  username_specific_enabled boolean NOT NULL DEFAULT true,
  shared_coupons_enabled boolean NOT NULL DEFAULT false,
  default_discount_percent integer NOT NULL DEFAULT 20,
  allowed_discount_percents integer[] NOT NULL DEFAULT ARRAY[5, 10, 15, 20, 25],
  max_discount_percent integer NOT NULL DEFAULT 50,
  min_purchase_minor integer NOT NULL DEFAULT 0,
  max_discount_minor integer NOT NULL DEFAULT 0,
  starts_at timestamptz,
  expires_at timestamptz,
  max_total_redemptions integer,
  max_redemptions_per_user integer NOT NULL DEFAULT 1,
  customer_eligibility text NOT NULL DEFAULT 'all',
  eligible_checkout_types text[] NOT NULL DEFAULT ARRAY['gstore', 'membership'],
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gvrze_coupon_settings_singleton CHECK (id = 1),
  CONSTRAINT gvrze_coupon_settings_default_pct CHECK (
    default_discount_percent BETWEEN 1 AND 90
  ),
  CONSTRAINT gvrze_coupon_settings_max_pct CHECK (
    max_discount_percent BETWEEN 1 AND 90
  ),
  CONSTRAINT gvrze_coupon_settings_min_purchase CHECK (min_purchase_minor >= 0),
  CONSTRAINT gvrze_coupon_settings_max_discount CHECK (max_discount_minor >= 0),
  CONSTRAINT gvrze_coupon_settings_max_total CHECK (
    max_total_redemptions IS NULL OR max_total_redemptions >= 1
  ),
  CONSTRAINT gvrze_coupon_settings_max_per_user CHECK (max_redemptions_per_user >= 0),
  CONSTRAINT gvrze_coupon_settings_eligibility CHECK (
    customer_eligibility IN ('all', 'new', 'existing')
  )
);

INSERT INTO public.gvrze_coupon_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.gvrze_coupon_user_overrides (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  disabled boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gvrze_coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_code text NOT NULL,
  username_key text NOT NULL,
  discount_percent integer NOT NULL,
  discount_minor integer NOT NULL,
  amount_minor integer NOT NULL,
  checkout_type text NOT NULL,
  status text NOT NULL DEFAULT 'reserved',
  owner_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE RESTRICT,
  redeemer_user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  gstore_order_id uuid REFERENCES public.gstore_orders (id) ON DELETE SET NULL,
  billing_payment_id uuid REFERENCES public.billing_payments (id) ON DELETE SET NULL,
  payment_status text NOT NULL DEFAULT 'pending',
  reserved_at timestamptz NOT NULL DEFAULT now(),
  captured_at timestamptz,
  released_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '45 minutes'),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gvrze_coupon_redemptions_percent CHECK (discount_percent BETWEEN 1 AND 90),
  CONSTRAINT gvrze_coupon_redemptions_discount CHECK (discount_minor >= 0),
  CONSTRAINT gvrze_coupon_redemptions_amount CHECK (amount_minor >= 0),
  CONSTRAINT gvrze_coupon_redemptions_checkout CHECK (checkout_type IN ('gstore', 'membership')),
  CONSTRAINT gvrze_coupon_redemptions_status CHECK (status IN ('reserved', 'captured', 'released'))
);

CREATE UNIQUE INDEX IF NOT EXISTS gvrze_coupon_redemptions_gstore_order_uidx
  ON public.gvrze_coupon_redemptions (gstore_order_id)
  WHERE gstore_order_id IS NOT NULL AND status <> 'released';

CREATE UNIQUE INDEX IF NOT EXISTS gvrze_coupon_redemptions_billing_payment_uidx
  ON public.gvrze_coupon_redemptions (billing_payment_id)
  WHERE billing_payment_id IS NOT NULL AND status <> 'released';

CREATE INDEX IF NOT EXISTS gvrze_coupon_redemptions_code_status_idx
  ON public.gvrze_coupon_redemptions (coupon_code, status);

CREATE INDEX IF NOT EXISTS gvrze_coupon_redemptions_redeemer_idx
  ON public.gvrze_coupon_redemptions (redeemer_user_id, status);

CREATE INDEX IF NOT EXISTS gvrze_coupon_redemptions_owner_idx
  ON public.gvrze_coupon_redemptions (owner_user_id, status);

ALTER TABLE public.gstore_orders
  ADD COLUMN IF NOT EXISTS coupon_code text;

ALTER TABLE public.gstore_orders
  ADD COLUMN IF NOT EXISTS coupon_percent integer;

COMMENT ON COLUMN public.gstore_orders.coupon_code IS
  'Normalised USERNAME+PERCENT coupon applied at order creation. Authoritative discount is discount_minor.';

ALTER TABLE public.gvrze_coupon_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gvrze_coupon_user_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gvrze_coupon_redemptions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.gvrze_coupon_settings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.gvrze_coupon_user_overrides FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.gvrze_coupon_redemptions FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.gvrze_coupon_settings TO authenticated;
GRANT SELECT ON TABLE public.gvrze_coupon_user_overrides TO authenticated;
GRANT SELECT ON TABLE public.gvrze_coupon_redemptions TO authenticated;

DROP POLICY IF EXISTS gvrze_coupon_settings_select_admin ON public.gvrze_coupon_settings;
CREATE POLICY gvrze_coupon_settings_select_admin
  ON public.gvrze_coupon_settings FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS gvrze_coupon_overrides_select_admin ON public.gvrze_coupon_user_overrides;
CREATE POLICY gvrze_coupon_overrides_select_admin
  ON public.gvrze_coupon_user_overrides FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS gvrze_coupon_redemptions_select_admin ON public.gvrze_coupon_redemptions;
CREATE POLICY gvrze_coupon_redemptions_select_admin
  ON public.gvrze_coupon_redemptions FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS gvrze_coupon_redemptions_select_own ON public.gvrze_coupon_redemptions;
CREATE POLICY gvrze_coupon_redemptions_select_own
  ON public.gvrze_coupon_redemptions FOR SELECT TO authenticated
  USING (redeemer_user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.resolve_gvrze_coupon_owner(_code text)
RETURNS TABLE (user_id uuid, username text, discount_percent integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  code text := upper(btrim(coalesce(_code, '')));
BEGIN
  IF code = '' THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT p.id, p.username, substring(code FROM char_length(p.username) + 1)::integer
  FROM public.profiles p
  WHERE p.username IS NOT NULL
    AND coalesce(p.status, 'active') = 'active'
    AND left(code, char_length(p.username)) = upper(p.username)
    AND char_length(code) > char_length(p.username)
    AND substring(code FROM char_length(p.username) + 1) ~ '^[0-9]{1,3}$'
  ORDER BY char_length(p.username) DESC
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_gvrze_coupon_owner(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_gvrze_coupon_owner(text) TO service_role;

CREATE OR REPLACE FUNCTION public.admin_update_coupon_settings(_patch jsonb)
RETURNS public.gvrze_coupon_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  actor uuid;
  row public.gvrze_coupon_settings;
BEGIN
  actor := public.require_admin();

  UPDATE public.gvrze_coupon_settings
  SET
    enabled = COALESCE((_patch->>'enabled')::boolean, enabled),
    gstore_enabled = COALESCE((_patch->>'gstore_enabled')::boolean, gstore_enabled),
    membership_enabled = COALESCE((_patch->>'membership_enabled')::boolean, membership_enabled),
    username_specific_enabled = COALESCE((_patch->>'username_specific_enabled')::boolean, username_specific_enabled),
    shared_coupons_enabled = COALESCE((_patch->>'shared_coupons_enabled')::boolean, shared_coupons_enabled),
    default_discount_percent = COALESCE((_patch->>'default_discount_percent')::integer, default_discount_percent),
    allowed_discount_percents = CASE
      WHEN _patch ? 'allowed_discount_percents'
        THEN ARRAY(SELECT jsonb_array_elements_text(_patch->'allowed_discount_percents')::integer)
      ELSE allowed_discount_percents
    END,
    max_discount_percent = COALESCE((_patch->>'max_discount_percent')::integer, max_discount_percent),
    min_purchase_minor = COALESCE((_patch->>'min_purchase_minor')::integer, min_purchase_minor),
    max_discount_minor = COALESCE((_patch->>'max_discount_minor')::integer, max_discount_minor),
    starts_at = CASE
      WHEN _patch ? 'starts_at' THEN NULLIF(_patch->>'starts_at', '')::timestamptz
      ELSE starts_at
    END,
    expires_at = CASE
      WHEN _patch ? 'expires_at' THEN NULLIF(_patch->>'expires_at', '')::timestamptz
      ELSE expires_at
    END,
    max_total_redemptions = CASE
      WHEN _patch ? 'max_total_redemptions' THEN NULLIF(_patch->>'max_total_redemptions', '')::integer
      ELSE max_total_redemptions
    END,
    max_redemptions_per_user = COALESCE((_patch->>'max_redemptions_per_user')::integer, max_redemptions_per_user),
    customer_eligibility = COALESCE(_patch->>'customer_eligibility', customer_eligibility),
    eligible_checkout_types = CASE
      WHEN _patch ? 'eligible_checkout_types'
        THEN ARRAY(SELECT jsonb_array_elements_text(_patch->'eligible_checkout_types'))
      ELSE eligible_checkout_types
    END,
    updated_by = actor,
    updated_at = now()
  WHERE id = 1
  RETURNING * INTO row;

  PERFORM public.admin_write_audit_log(
    'coupon.settings_updated',
    'gvrze_coupon_settings',
    '1',
    _patch,
    'success'
  );

  RETURN row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_coupon_settings(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_coupon_settings(jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_coupon_user_override(
  _user_id uuid,
  _disabled boolean,
  _notes text DEFAULT ''
)
RETURNS public.gvrze_coupon_user_overrides
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  actor uuid;
  row public.gvrze_coupon_user_overrides;
BEGIN
  actor := public.require_admin();
  INSERT INTO public.gvrze_coupon_user_overrides (user_id, disabled, notes, updated_by, updated_at)
  VALUES (_user_id, _disabled, coalesce(_notes, ''), actor, now())
  ON CONFLICT (user_id) DO UPDATE
  SET disabled = excluded.disabled,
      notes = excluded.notes,
      updated_by = excluded.updated_by,
      updated_at = now()
  RETURNING * INTO row;
  RETURN row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_coupon_user_override(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_coupon_user_override(uuid, boolean, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.reserve_gvrze_coupon(
  _coupon_code text,
  _username_key text,
  _discount_percent integer,
  _discount_minor integer,
  _amount_minor integer,
  _checkout_type text,
  _owner_user_id uuid,
  _redeemer_user_id uuid,
  _gstore_order_id uuid DEFAULT NULL,
  _billing_payment_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  new_id uuid;
  active_total integer;
  active_user integer;
  settings public.gvrze_coupon_settings;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('gvrze_coupon:' || lower(_username_key)));

  UPDATE public.gvrze_coupon_redemptions
  SET status = 'released',
      released_at = now(),
      payment_status = 'expired'
  WHERE status = 'reserved'
    AND expires_at < now();

  SELECT * INTO settings FROM public.gvrze_coupon_settings WHERE id = 1;
  IF settings IS NULL OR settings.enabled IS NOT TRUE THEN
    RAISE EXCEPTION 'Coupons are currently disabled.';
  END IF;

  SELECT count(*) INTO active_total
  FROM public.gvrze_coupon_redemptions
  WHERE coupon_code = upper(_coupon_code)
    AND (
      status = 'captured'
      OR (status = 'reserved' AND expires_at > now())
    );

  IF settings.max_total_redemptions IS NOT NULL AND active_total >= settings.max_total_redemptions THEN
    RAISE EXCEPTION 'This coupon has reached its redemption limit.';
  END IF;

  IF _redeemer_user_id IS NOT NULL AND settings.max_redemptions_per_user > 0 THEN
    SELECT count(*) INTO active_user
    FROM public.gvrze_coupon_redemptions
    WHERE coupon_code = upper(_coupon_code)
      AND redeemer_user_id = _redeemer_user_id
      AND (
        status = 'captured'
        OR (status = 'reserved' AND expires_at > now())
      );
    IF active_user >= settings.max_redemptions_per_user THEN
      RAISE EXCEPTION 'You have already used this coupon.';
    END IF;
  END IF;

  INSERT INTO public.gvrze_coupon_redemptions (
    coupon_code,
    username_key,
    discount_percent,
    discount_minor,
    amount_minor,
    checkout_type,
    status,
    owner_user_id,
    redeemer_user_id,
    gstore_order_id,
    billing_payment_id,
    payment_status
  )
  VALUES (
    upper(_coupon_code),
    lower(_username_key),
    _discount_percent,
    _discount_minor,
    _amount_minor,
    _checkout_type,
    'reserved',
    _owner_user_id,
    _redeemer_user_id,
    _gstore_order_id,
    _billing_payment_id,
    'pending'
  )
  RETURNING id INTO new_id;

  RETURN new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_gvrze_coupon(
  text, text, integer, integer, integer, text, uuid, uuid, uuid, uuid
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_gvrze_coupon(
  text, text, integer, integer, integer, text, uuid, uuid, uuid, uuid
) TO service_role;

CREATE OR REPLACE FUNCTION public.capture_gvrze_coupon_for_gstore_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
BEGIN
  IF NEW.payment_status = 'paid' AND OLD.payment_status IS DISTINCT FROM 'paid' THEN
    UPDATE public.gvrze_coupon_redemptions
    SET status = 'captured',
        captured_at = now(),
        payment_status = 'paid'
    WHERE gstore_order_id = NEW.id
      AND status = 'reserved';
  ELSIF NEW.payment_status IN ('failed', 'cancelled') THEN
    UPDATE public.gvrze_coupon_redemptions
    SET status = 'released',
        released_at = now(),
        payment_status = NEW.payment_status
    WHERE gstore_order_id = NEW.id
      AND status = 'reserved';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS gvrze_coupon_capture_on_gstore_paid ON public.gstore_orders;
CREATE TRIGGER gvrze_coupon_capture_on_gstore_paid
  AFTER UPDATE OF payment_status ON public.gstore_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.capture_gvrze_coupon_for_gstore_order();

CREATE OR REPLACE FUNCTION public.capture_gvrze_coupon_for_billing_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
BEGIN
  IF NEW.status IN ('paid', 'captured', 'success') AND OLD.status IS DISTINCT FROM NEW.status THEN
    UPDATE public.gvrze_coupon_redemptions
    SET status = 'captured',
        captured_at = now(),
        payment_status = NEW.status
    WHERE billing_payment_id = NEW.id
      AND status = 'reserved';
  ELSIF NEW.status IN ('failed', 'cancelled', 'canceled', 'expired') THEN
    UPDATE public.gvrze_coupon_redemptions
    SET status = 'released',
        released_at = now(),
        payment_status = NEW.status
    WHERE billing_payment_id = NEW.id
      AND status = 'reserved';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS gvrze_coupon_capture_on_billing_paid ON public.billing_payments;
CREATE TRIGGER gvrze_coupon_capture_on_billing_paid
  AFTER UPDATE OF status ON public.billing_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.capture_gvrze_coupon_for_billing_payment();
