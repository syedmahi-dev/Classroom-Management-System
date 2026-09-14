// apps/web/vitest.env.ts
/**
 * Vitest Environment Isolation & Safety Lock
 * This file MUST be imported as the absolute first line in vitest.setup.ts
 * to guarantee environment variables are overridden before Prisma is imported.
 */

const dbUrl = process.env.DATABASE_URL || ''
const testDbUrl = process.env.TEST_DATABASE_URL || ''

// 1. CRITICAL PRODUCTION PROTECTION GUARD (MANDATORY per AGENTS.md)
// Hosted databases (Neon, Supabase) are never valid test targets
const isHostedDb = (url: string) => url.includes('neon.tech') || url.includes('supabase.com')
if (isHostedDb(dbUrl) || isHostedDb(testDbUrl)) {
  const errorMessage = `
🚨 🚨 🚨  SAFETY BLOCK: DESTROY PREVENTED  🚨 🚨 🚨
------------------------------------------------------------
Refusing to run tests because the active database configuration
points to a hosted (Neon / Supabase) database:
DATABASE_URL:      ${dbUrl.replace(/:[^:@]+@/, ':****@')}
TEST_DATABASE_URL: ${testDbUrl.replace(/:[^:@]+@/, ':****@')}

To run the test suite safely, you MUST:
1. Ensure your local Docker/Postgres container is running.
2. Configure a local TEST_DATABASE_URL in .env.test or your shell env.
------------------------------------------------------------
`
  console.error(errorMessage)
  throw new Error('🚨 SAFETY: Refusing to run tests against a hosted database.')
}

// 2. REQUIRE TEST_DATABASE_URL TO BE DEFINED FOR TEST RUNS
if (!testDbUrl) {
  const errorMessage = `
🚨 🚨 🚨  TEST SUITE ERROR: NO TEST DATABASE  🚨 🚨 🚨
------------------------------------------------------------
TEST_DATABASE_URL is not set in the environment.
Tests write, modify, and truncate data. Running them on a primary
development database will corrupt your active dashboard data.

Please define TEST_DATABASE_URL (e.g. postgresql://postgres:postgres@localhost:5432/classroom_test)
to enable the Vitest runner.
------------------------------------------------------------
`
  console.error(errorMessage)
  throw new Error('🚨 SAFETY: TEST_DATABASE_URL is not configured.')
}

// 3. SECURE ENVIRONMENT OVERRIDE
// Override the primary DATABASE_URL with the test-isolated database URL
process.env.DATABASE_URL = testDbUrl
console.log('🛡️  Test suite securely bound to isolated TEST_DATABASE_URL')
