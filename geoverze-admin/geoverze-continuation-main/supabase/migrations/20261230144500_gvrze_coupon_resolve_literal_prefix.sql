-- Usernames may contain underscores. LIKE treats '_' as a wildcard, so prefix
-- matching must use a literal left() comparison.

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
