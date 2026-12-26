-- Role assignments must be managed by a trusted server-side process.
-- Keep SELECT permissions intact for existing role checks.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.user_roles FROM PUBLIC, anon, authenticated;
