-- Grant Super Admin to gthegvrze@gmail.com using existing public.user_roles.
-- The Auth user does not exist yet. Do not create a password identity.
-- When this confirmed email signs in via OAuth (or any confirmed Auth path),
-- the trigger assigns admin + super_admin. Existing admins are unchanged.

CREATE TABLE IF NOT EXISTS public.admin_email_role_grants (
  email text PRIMARY KEY,
  role public.app_role NOT NULL,
  granted_user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  granted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admin_email_role_grants_email_format
    CHECK (
      email = lower(email)
      AND email ~ '^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$'
    ),
  CONSTRAINT admin_email_role_grants_privileged_role
    CHECK (role IN ('admin', 'super_admin'))
);

COMMENT ON TABLE public.admin_email_role_grants IS
  'Pending privileged role grants keyed by confirmed Auth email. Applied only after auth.users.email_confirmed_at is set. Not a public signup allowlist.';

ALTER TABLE public.admin_email_role_grants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_email_role_grants_select_super_admin ON public.admin_email_role_grants;
CREATE POLICY admin_email_role_grants_select_super_admin
  ON public.admin_email_role_grants
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

REVOKE ALL ON TABLE public.admin_email_role_grants FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.admin_email_role_grants TO authenticated;

CREATE OR REPLACE FUNCTION public.apply_admin_email_role_grants_for_user(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  target_email text;
  target_role public.app_role;
  confirmed_at timestamptz;
  did_grant boolean := false;
BEGIN
  IF _user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT lower(u.email), u.email_confirmed_at
  INTO target_email, confirmed_at
  FROM auth.users u
  WHERE u.id = _user_id;

  IF target_email IS NULL OR confirmed_at IS NULL THEN
    RETURN;
  END IF;

  SELECT g.role
  INTO target_role
  FROM public.admin_email_role_grants g
  WHERE g.email = target_email;

  IF target_role IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = _user_id
      AND ur.role = target_role
  ) THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, target_role)
    ON CONFLICT (user_id, role) DO NOTHING;
    did_grant := true;
  END IF;

  -- Super Admin must also satisfy checks that look for the admin role row.
  IF target_role = 'super_admin' AND NOT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = _user_id
      AND ur.role = 'admin'
  ) THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
    did_grant := true;
  END IF;

  UPDATE public.admin_email_role_grants
  SET
    granted_user_id = _user_id,
    granted_at = COALESCE(granted_at, now())
  WHERE email = target_email;

  IF did_grant THEN
    INSERT INTO public.admin_audit_logs (
      actor_id, action, entity_type, entity_id, metadata, outcome
    )
    VALUES (
      NULL,
      'role.granted',
      'user_role',
      _user_id::text,
      jsonb_build_object(
        'role', target_role,
        'email', target_email,
        'source', 'admin_email_role_grants'
      ),
      'success'
    );
  END IF;
END;
$$;

COMMENT ON FUNCTION public.apply_admin_email_role_grants_for_user(uuid) IS
  'Applies a pending admin_email_role_grants row only for a confirmed auth.users email. Not callable by anon or authenticated.';

CREATE OR REPLACE FUNCTION public.trg_apply_admin_email_role_grants()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  BEGIN
    PERFORM public.apply_admin_email_role_grants_for_user(NEW.id);
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'apply_admin_email_role_grants_for_user failed for %: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_admin_email_grants ON auth.users;
CREATE TRIGGER on_auth_user_admin_email_grants
AFTER INSERT OR UPDATE OF email, email_confirmed_at
ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.trg_apply_admin_email_role_grants();

REVOKE ALL ON FUNCTION public.apply_admin_email_role_grants_for_user(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_apply_admin_email_role_grants() FROM PUBLIC, anon, authenticated;

INSERT INTO public.admin_email_role_grants (email, role)
VALUES ('gthegvrze@gmail.com', 'super_admin')
ON CONFLICT (email) DO UPDATE
SET role = EXCLUDED.role;

-- If the Auth user already exists and is confirmed, grant immediately.
SELECT public.apply_admin_email_role_grants_for_user(u.id)
FROM auth.users u
WHERE lower(u.email) = 'gthegvrze@gmail.com'
  AND u.email_confirmed_at IS NOT NULL;
