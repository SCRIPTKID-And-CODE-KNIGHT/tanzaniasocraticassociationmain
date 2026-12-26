-- Role assignments must be managed by a trusted server-side process.
-- Keep SELECT permissions intact for existing role checks.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.user_roles FROM PUBLIC, anon, authenticated;

-- Bootstrap administrators explicitly from a trusted database session.
-- A public signup must never acquire admin privileges automatically.
DROP TRIGGER IF EXISTS on_auth_user_created_assign_first_admin ON auth.users;
