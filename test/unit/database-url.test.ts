import { describe, it, expect } from 'vitest'
import { withConnectionDefaults } from '@/lib/database-url'

describe('withConnectionDefaults', () => {
  it('adds pgbouncer and connect_timeout for a Neon pooled host', () => {
    const out = new URL(withConnectionDefaults('postgresql://neondb_owner:pw@ep-cool-bird-123-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require')!)
    expect(out.searchParams.get('pgbouncer')).toBe('true')
    expect(out.searchParams.get('connect_timeout')).toBe('15')
    expect(out.searchParams.get('sslmode')).toBe('require')
  })

  it('does not add pgbouncer for a direct host and keeps explicit values', () => {
    const out = new URL(withConnectionDefaults('postgresql://u:pw@ep-cool-bird-123.us-east-2.aws.neon.tech/neondb?connect_timeout=30')!)
    expect(out.searchParams.has('pgbouncer')).toBe(false)
    expect(out.searchParams.get('connect_timeout')).toBe('30')
  })

  it('keeps an encoded password intact', () => {
    const out = withConnectionDefaults('postgresql://user:p%40ss%2Fw0rd@localhost:5432/db')!
    expect(out).toContain('user:p%40ss%2Fw0rd@localhost:5432/db')
  })

  it('returns undefined when DATABASE_URL is not set', () => {
    expect(withConnectionDefaults(undefined)).toBeUndefined()
  })
})
