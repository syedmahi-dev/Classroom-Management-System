-- =============================================================================
-- Classroom Management System: check the database lockdown (read-only)
-- =============================================================================
-- HOW TO RUN: Neon Console -> your project -> SQL Editor -> paste -> Run
--
-- EXPECTED RESULT: every row shows rls_enabled = true and public_api_access = false.
-- If any row differs, run database/security.sql again.
-- =============================================================================

SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  EXISTS (
    SELECT 1
    FROM pg_roles r
    WHERE r.rolname IN ('anon', 'anonymous', 'authenticated')
      AND has_table_privilege(r.oid, c.oid, 'SELECT, INSERT, UPDATE, DELETE')
  ) AS public_api_access
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
ORDER BY rls_enabled, public_api_access DESC, table_name;
