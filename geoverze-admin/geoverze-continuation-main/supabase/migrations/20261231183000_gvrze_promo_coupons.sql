-- Explicit promo / test coupons (e.g. MEHUL10) alongside username+percentage codes.

CREATE TABLE IF NOT EXISTS public.gvrze_promo_coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  discount_percent integer NOT NULL,
  active boolean NOT NULL DEFAULT true,
  checkout_types text[] NOT NULL DEFAULT ARRAY['gstore', 'membership']::text[],
  username_key text NOT NULL DEFAULT 'promo',
  owner_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE RESTRICT,
  label text,
  success_message text,
  max_total_redemptions integer,
  max_redemptions_per_user integer,
  starts_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  CONSTRAINT gvrze_promo_coupons_code_normalized CHECK (code = upper(btrim(code))),
  CONSTRAINT gvrze_promo_coupons_code_len CHECK (char_length(code) BETWEEN 2 AND 64),
  CONSTRAINT gvrze_promo_coupons_percent CHECK (discount_percent BETWEEN 1 AND 90),
  CONSTRAINT gvrze_promo_coupons_checkout_types CHECK (
    checkout_types <@ ARRAY['gstore', 'membership']::text[]
    AND cardinality(checkout_types) >= 1
  ),
  CONSTRAINT gvrze_promo_coupons_max_total CHECK (
    max_total_redemptions IS NULL OR max_total_redemptions > 0
  ),
  CONSTRAINT gvrze_promo_coupons_max_user CHECK (
    max_redemptions_per_user IS NULL OR max_redemptions_per_user > 0
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS gvrze_promo_coupons_code_uidx
  ON public.gvrze_promo_coupons (code);

ALTER TABLE public.gvrze_promo_coupons ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.gvrze_promo_coupons FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.gvrze_promo_coupons TO authenticated;

DROP POLICY IF EXISTS gvrze_promo_coupons_select_admin ON public.gvrze_promo_coupons;
CREATE POLICY gvrze_promo_coupons_select_admin
  ON public.gvrze_promo_coupons FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

CREATE OR REPLACE FUNCTION public.admin_list_promo_coupons()
RETURNS SETOF public.gvrze_promo_coupons
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
BEGIN
  PERFORM public.require_admin();
  RETURN QUERY
  SELECT *
  FROM public.gvrze_promo_coupons
  ORDER BY upper(code);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_upsert_promo_coupon(_patch jsonb)
RETURNS public.gvrze_promo_coupons
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  actor uuid;
  row public.gvrze_promo_coupons;
  promo_id uuid;
  promo_code text := upper(btrim(coalesce(_patch->>'code', '')));
  owner_id uuid;
BEGIN
  actor := public.require_admin();

  IF promo_code = '' THEN
    RAISE EXCEPTION 'Coupon code is required.';
  END IF;

  promo_id := NULLIF(_patch->>'id', '')::uuid;

  owner_id := COALESCE(
    NULLIF(_patch->>'owner_user_id', '')::uuid,
    (SELECT p.id FROM public.profiles p WHERE lower(p.username) = lower(coalesce(_patch->>'username_key', 'promo')) LIMIT 1),
    (SELECT p.id FROM public.profiles p WHERE lower(p.username) = 'mehul' LIMIT 1),
    (
      SELECT ur.user_id
      FROM public.user_roles ur
      WHERE ur.role IN ('admin', 'super_admin')
      LIMIT 1
    )
  );

  IF owner_id IS NULL THEN
    RAISE EXCEPTION 'Could not resolve owner_user_id for promo coupon.';
  END IF;

  IF promo_id IS NULL THEN
    INSERT INTO public.gvrze_promo_coupons (
      code,
      discount_percent,
      active,
      checkout_types,
      username_key,
      owner_user_id,
      label,
      success_message,
      max_total_redemptions,
      max_redemptions_per_user,
      starts_at,
      expires_at,
      updated_by,
      updated_at
    )
    VALUES (
      promo_code,
      coalesce((_patch->>'discount_percent')::integer, 10),
      coalesce((_patch->>'active')::boolean, true),
      CASE
        WHEN _patch ? 'checkout_types' THEN
          ARRAY(SELECT jsonb_array_elements_text(_patch->'checkout_types'))
        ELSE ARRAY['gstore', 'membership']::text[]
      END,
      lower(coalesce(nullif(_patch->>'username_key', ''), 'promo')),
      owner_id,
      nullif(_patch->>'label', ''),
      nullif(_patch->>'success_message', ''),
      nullif(_patch->>'max_total_redemptions', '')::integer,
      nullif(_patch->>'max_redemptions_per_user', '')::integer,
      nullif(_patch->>'starts_at', '')::timestamptz,
      nullif(_patch->>'expires_at', '')::timestamptz,
      actor,
      now()
    )
    ON CONFLICT (code) DO UPDATE
    SET
      discount_percent = EXCLUDED.discount_percent,
      active = EXCLUDED.active,
      checkout_types = EXCLUDED.checkout_types,
      username_key = EXCLUDED.username_key,
      owner_user_id = EXCLUDED.owner_user_id,
      label = EXCLUDED.label,
      success_message = EXCLUDED.success_message,
      max_total_redemptions = EXCLUDED.max_total_redemptions,
      max_redemptions_per_user = EXCLUDED.max_redemptions_per_user,
      starts_at = EXCLUDED.starts_at,
      expires_at = EXCLUDED.expires_at,
      updated_by = actor,
      updated_at = now()
  RETURNING * INTO row;
  ELSE
    UPDATE public.gvrze_promo_coupons
    SET
      code = COALESCE(promo_code, code),
      discount_percent = COALESCE((_patch->>'discount_percent')::integer, discount_percent),
      active = COALESCE((_patch->>'active')::boolean, active),
      checkout_types = CASE
        WHEN _patch ? 'checkout_types' THEN
          ARRAY(SELECT jsonb_array_elements_text(_patch->'checkout_types'))
        ELSE checkout_types
      END,
      username_key = lower(COALESCE(nullif(_patch->>'username_key', ''), username_key)),
      owner_user_id = COALESCE(NULLIF(_patch->>'owner_user_id', '')::uuid, owner_user_id),
      label = CASE WHEN _patch ? 'label' THEN nullif(_patch->>'label', '') ELSE label END,
      success_message = CASE
        WHEN _patch ? 'success_message' THEN nullif(_patch->>'success_message', '')
        ELSE success_message
      END,
      max_total_redemptions = CASE
        WHEN _patch ? 'max_total_redemptions' THEN nullif(_patch->>'max_total_redemptions', '')::integer
        ELSE max_total_redemptions
      END,
      max_redemptions_per_user = CASE
        WHEN _patch ? 'max_redemptions_per_user' THEN nullif(_patch->>'max_redemptions_per_user', '')::integer
        ELSE max_redemptions_per_user
      END,
      starts_at = CASE
        WHEN _patch ? 'starts_at' THEN nullif(_patch->>'starts_at', '')::timestamptz
        ELSE starts_at
      END,
      expires_at = CASE
        WHEN _patch ? 'expires_at' THEN nullif(_patch->>'expires_at', '')::timestamptz
        ELSE expires_at
      END,
      updated_by = actor,
      updated_at = now()
    WHERE id = promo_id
    RETURNING * INTO row;
  END IF;

  RETURN row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_promo_coupons() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_promo_coupons() TO authenticated;

REVOKE ALL ON FUNCTION public.admin_upsert_promo_coupon(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_promo_coupon(jsonb) TO authenticated;

-- MEHUL10 test coupon (requires an owner account — prefers username "mehul", else first admin).
DO $$
DECLARE
  owner_id uuid;
BEGIN
  SELECT p.id INTO owner_id
  FROM public.profiles p
  WHERE lower(p.username) = 'mehul'
  ORDER BY p.created_at
  LIMIT 1;

  IF owner_id IS NULL THEN
    SELECT ur.user_id INTO owner_id
    FROM public.user_roles ur
    WHERE ur.role IN ('admin', 'super_admin')
    LIMIT 1;
  END IF;

  IF owner_id IS NULL THEN
    RAISE NOTICE 'MEHUL10 seed skipped: no mehul profile or admin profile found.';
    RETURN;
  END IF;

  INSERT INTO public.gvrze_promo_coupons (
    code,
    discount_percent,
    active,
    checkout_types,
    username_key,
    owner_user_id,
    label,
    success_message
  )
  VALUES (
    'MEHUL10',
    10,
    true,
    ARRAY['gstore', 'membership']::text[],
    coalesce((SELECT lower(username) FROM public.profiles WHERE id = owner_id), 'promo'),
    owner_id,
    'MEHUL10 test coupon',
    'MEHUL10 applied – 10% discount unlocked!'
  )
  ON CONFLICT (code) DO UPDATE
  SET
    discount_percent = EXCLUDED.discount_percent,
    active = EXCLUDED.active,
    checkout_types = EXCLUDED.checkout_types,
    success_message = EXCLUDED.success_message,
    label = EXCLUDED.label,
    updated_at = now();

  UPDATE public.gvrze_coupon_settings
  SET
    enabled = true,
    gstore_enabled = true,
    membership_enabled = true,
    allowed_discount_percents = (
      SELECT array_agg(DISTINCT v ORDER BY v)
      FROM unnest(allowed_discount_percents || ARRAY[10]::integer[]) AS v
    )
  WHERE id = 1;
END;
$$;