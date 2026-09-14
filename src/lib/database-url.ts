/**
 * Adds the connection options Neon needs to DATABASE_URL, so the plain connection string
 * from the Neon console (or Vercel's Neon integration) works without manual edits.
 * Explicit values already in the URL always win.
 */
export function withConnectionDefaults(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  try {
    const url = new URL(raw)
    // Pooled hosts (Neon: "ep-...-pooler") run PgBouncer in transaction mode
    if (url.hostname.includes('-pooler') && !url.searchParams.has('pgbouncer')) {
      url.searchParams.set('pgbouncer', 'true')
    }
    // Neon scales to zero when idle; give the first query time to wake the compute
    if (!url.searchParams.has('connect_timeout')) {
      url.searchParams.set('connect_timeout', '15')
    }
    return url.toString()
  } catch {
    return raw
  }
}
