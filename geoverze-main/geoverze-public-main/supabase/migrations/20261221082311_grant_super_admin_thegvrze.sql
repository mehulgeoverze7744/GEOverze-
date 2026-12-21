-- Grant Super Admin to the existing confirmed Auth user thegvrze@gmail.com.
-- Does not create a password identity. Google OAuth remains the sign-in path.
-- Existing admin rows are unchanged. This is not a global Google-user grant.

INSERT INTO public.admin_email_role_grants (email, role)
VALUES ('thegvrze@gmail.com', 'super_admin')
ON CONFLICT (email) DO UPDATE
SET role = EXCLUDED.role;

SELECT public.apply_admin_email_role_grants_for_user(u.id)
FROM auth.users u
WHERE lower(u.email) = 'thegvrze@gmail.com'
  AND u.email_confirmed_at IS NOT NULL;
