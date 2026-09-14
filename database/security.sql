-- =============================================================================
-- Classroom Management System: lock down the database (safe to run any time)
-- =============================================================================
-- HOW TO RUN: Neon Console -> your project -> SQL Editor -> paste -> Run
--             (or: psql "$DIRECT_URL" -f database/security.sql)
-- This block is already included at the end of setup.sql. Run this file on its
-- own for a database created before it existed, or after schema changes.
-- Works on Neon and on Supabase.
--
-- WHO CAN CHANGE DATA AFTER THIS
--   * The app server. It connects with the database's owner role through
--     DATABASE_URL (Neon: neondb_owner). The owner is not blocked by Row Level
--     Security, so the app keeps working.
--   * People you trust with that connection string or with your Neon account.
--
-- WHO CANNOT
--   * Anyone using a public data API role: Neon Data API (anonymous,
--     authenticated) or Supabase (anon, authenticated). No policies and no
--     privileges = no access. Roles that don't exist are simply skipped.
-- =============================================================================

DO $$
DECLARE
  t record;
  api_role text;
BEGIN
  -- 1. Row Level Security on every table in the public schema.
  --    RLS with no policies denies every row to every non-owner role.
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;

  -- 2. Remove every privilege public API roles have, now and for objects created later.
  FOREACH api_role IN ARRAY ARRAY['anon', 'anonymous', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON TABLES FROM %I', current_user, api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', current_user, api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', current_user, api_role);
    END IF;
  END LOOP;
END $$;
