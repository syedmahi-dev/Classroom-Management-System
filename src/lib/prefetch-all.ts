import { fetcher } from './fetcher'
import { mutate } from 'swr'
/**
 * Shared logic for calculating routine dates (Today and Next Monday logic)
 * Inlined to avoid circular dependencies and module factory failures.
 */
function getRoutineDates() {
  const now = new Date()
  const day = now.getDay() // 0=Sun, 6=Sat
  const showingUpcoming = day === 0 || day === 6
  const targetDate = new Date(now)
  if (day === 0) targetDate.setDate(targetDate.getDate() + 1)
  else if (day === 6) targetDate.setDate(targetDate.getDate() + 2)
  const formatted = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`
  return { today: formatted, isUpcoming: showingUpcoming }
}

interface PrefetchEntry {
  key: string
  url: string
  critical: boolean
  roles: string[]
}

// All API endpoints to pre-warm. Ordered by importance.
const PREFETCH_MANIFEST: PrefetchEntry[] = [
  // ── Student: Critical (needed for dashboard first paint) ──────────────────────────
  { key: '/api/v1/announcements?limit=5', url: '/api/v1/announcements?limit=5', critical: true, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/routine?date={{TODAY}}', url: '/api/v1/routine?date={{TODAY}}', critical: true, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/routine?week={{TODAY}}', url: '/api/v1/routine?week={{TODAY}}', critical: true, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/exams?limit=3',         url: '/api/v1/exams?limit=3',         critical: true, roles: ['student', 'admin', 'super_admin'] },

  // ── Student: Important (user will visit within 30s) ───────────────────────────────
  { key: '/api/v1/announcements?page=1&limit=10', url: '/api/v1/announcements?page=1&limit=10', critical: false, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/exams?page=1&limit=10',         url: '/api/v1/exams?page=1&limit=10',         critical: false, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/files/folders',                 url: '/api/v1/files/folders',                 critical: false, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/shared-drives',                url: '/api/v1/shared-drives',                critical: false, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/polls?page=1&limit=10',         url: '/api/v1/polls?page=1&limit=10',         critical: false, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/profile',                       url: '/api/v1/profile',                       critical: false, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/auth/security',                 url: '/api/v1/auth/security',                 critical: false, roles: ['student', 'admin', 'super_admin'] },
  { key: '/api/v1/study-groups?page=1&limit=20',  url: '/api/v1/study-groups?page=1&limit=20',  critical: false, roles: ['student', 'admin', 'super_admin'] },

  // ── Admin: Critical ───────────────────────────────────────────────────────────
  { key: '/api/v1/admin/dashboard/stats',         url: '/api/v1/admin/dashboard/stats',         critical: true,  roles: ['admin', 'super_admin'] },
  
  // ── Admin: Important ──────────────────────────────────────────────────────────
  { key: '/api/v1/admin/branding',                url: '/api/v1/admin/branding',                critical: false, roles: ['super_admin'] },
  { key: '/api/v1/admin/announcements?page=1&limit=15', url: '/api/v1/admin/announcements?page=1&limit=15', critical: false, roles: ['admin', 'super_admin'] },
  { key: '/api/v1/admin/files?page=1&limit=15',         url: '/api/v1/admin/files?page=1&limit=15',         critical: false, roles: ['admin', 'super_admin'] },
  { key: '/api/v1/admin/exams?page=1&limit=15',         url: '/api/v1/admin/exams?page=1&limit=15',         critical: false, roles: ['admin', 'super_admin'] },
  { key: '/api/v1/admin/polls?page=1&limit=15',         url: '/api/v1/admin/polls?page=1&limit=15',         critical: false, roles: ['admin', 'super_admin'] },
  { key: '/api/v1/admin/audit-log?page=1&limit=30',     url: '/api/v1/admin/audit-log?page=1&limit=30',     critical: false, roles: ['admin', 'super_admin'] },
  { key: '/api/v1/admin/courses?page=1&limit=15',       url: '/api/v1/admin/courses?page=1&limit=15',       critical: false, roles: ['admin', 'super_admin'] },
  { key: '/api/v1/admin/routine?page=1&limit=20',       url: '/api/v1/admin/routine?page=1&limit=20',       critical: false, roles: ['admin', 'super_admin'] },
  { key: '/api/v1/admin/shared-drives',                url: '/api/v1/admin/shared-drives',                critical: false, roles: ['admin', 'super_admin'] },
]

/**
 * Called immediately after auth session is confirmed.
 * Fires all API requests in the manifest in chunks to avoid saturating connections.
 */
export async function prefetchAll(role: string): Promise<void> {
  const { today } = getRoutineDates()

  // Dynamic manifest construction to handle date-stale keys
  const roleManifest: PrefetchEntry[] = PREFETCH_MANIFEST.map(entry => {
    // Replace placeholder in keys/urls with fresh today's date
    const updatedKey = entry.key.replace(/{{TODAY}}/g, today)
    const updatedUrl = entry.url.replace(/{{TODAY}}/g, today)
    return { ...entry, key: updatedKey, url: updatedUrl }
  }).filter(e => e.roles.includes(role))

  // Sort: Critical items first
  roleManifest.sort((a, b) => (b.critical ? 1 : 0) - (a.critical ? 1 : 0))

  // Use a chunked approach (8 at a time for students/admins) to prevent saturation
  const CHUNK_SIZE = 8
  for (let i = 0; i < roleManifest.length; i += CHUNK_SIZE) {
    const chunk = roleManifest.slice(i, i + CHUNK_SIZE)
    
    await Promise.allSettled(
      chunk.map(async (entry) => {
        try {
          const data = await fetcher(entry.url)
          // Populate SWR's global cache
          await mutate(entry.key, data, { revalidate: false })
        } catch (err) {
          console.warn(`Prefetch failed for ${entry.url}:`, err)
        }
      })
    )
  }
}

/**
 * Prefetch a single route on link hover.
 * Use on <Link> elements for zero-latency navigation.
 */
export async function prefetchRoute(url: string): Promise<void> {
  try {
    const data = await fetcher(url)
    await mutate(url, data, { revalidate: false })
  } catch { /* silent */ }
}
