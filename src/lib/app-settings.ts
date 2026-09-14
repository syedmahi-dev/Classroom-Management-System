import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { cacheResponse, invalidateCache, invalidateCachePattern } from '@/lib/cache'
import { DAY_NAMES, DEFAULT_APP_SETTINGS, type AppSettings } from '@/lib/app-settings-defaults'

export type { AppSettings }

const CONFIG_KEY = 'appSettings'
const CACHE_KEY = 'app:settings'

function isTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export const appSettingsSchema = z.object({
  portalName: z.string().trim().min(1).max(60),
  shortName: z.string().trim().min(1).max(20),
  institutionName: z.string().trim().max(120),
  logoUrl: z.string().trim().max(500).refine(
    (v) => (v.startsWith('/') && !v.startsWith('//')) || v.startsWith('https://'),
    'Logo URL must be a site path (/logo.svg) or an https:// URL',
  ),
  allowedDomain: z.string().trim().toLowerCase().transform((v) => v.replace(/^@/, ''))
    .pipe(z.string().max(100).regex(/^$|^[a-z0-9-]+(\.[a-z0-9-]+)+$/, 'Enter a domain like school.edu, or leave it empty')),
  rosterOnly: z.boolean(),
  workingDays: z.array(z.enum(DAY_NAMES)).min(1, 'Pick at least one working day')
    .transform((days) => DAY_NAMES.filter((d) => days.includes(d))),
  weekStartDay: z.number().int().min(0).max(6),
  labGrouping: z.enum(['STUDENT_ID_PARITY', 'NONE']),
  weekRotation: z.enum(['ALTERNATING', 'NONE']),
  timeZone: z.string().refine(isTimeZone, 'Unknown time zone'),
  setupComplete: z.boolean(),
})

function defaults(): AppSettings {
  return { ...DEFAULT_APP_SETTINGS, allowedDomain: (process.env.ALLOWED_DOMAIN || '').trim().toLowerCase() }
}

async function readStored(): Promise<AppSettings> {
  const row = await prisma.systemConfig.findUnique({ where: { key: CONFIG_KEY } })
  const parsed = appSettingsSchema.partial().safeParse(row ? JSON.parse(row.value) : {})
  return { ...defaults(), ...(parsed.success ? parsed.data : {}) }
}

/**
 * Platform settings managed from the super admin panel.
 * Falls back to defaults when the database is unreachable so public pages still render.
 */
export async function getAppSettings(): Promise<AppSettings> {
  try {
    // ponytail: without Upstash the cache is per-instance memory, so other instances can lag up to 60s after a save
    return await cacheResponse(CACHE_KEY, readStored, 60)
  } catch (err) {
    console.error('[AppSettings] Falling back to defaults:', err)
    return defaults()
  }
}

export async function saveAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const next = appSettingsSchema.parse({ ...(await readStored()), ...patch })
  const value = JSON.stringify(next)
  await prisma.systemConfig.upsert({
    where: { key: CONFIG_KEY },
    update: { value },
    create: { key: CONFIG_KEY, value },
  })
  await invalidateCache(CACHE_KEY)
  await invalidateCachePattern('routine:*')
  return next
}
