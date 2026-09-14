import { cache } from 'react'
import { revalidateTag, unstable_cache } from 'next/cache'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { invalidateCachePattern } from '@/lib/cache'
import { DAY_NAMES, DEFAULT_APP_SETTINGS, type AppSettings } from '@/lib/app-settings-defaults'

export type { AppSettings }

const CONFIG_KEY = 'appSettings'
const SETTINGS_TAG = 'app-settings'

function isTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

// A path on this site (/logo.svg) or an absolute https:// URL; blocks javascript: and protocol-relative URLs
const isSitePathOrHttps = (v: string) => (v.startsWith('/') && !v.startsWith('//')) || v.startsWith('https://')

// Accepts the bare code or the whole <meta name="..." content="CODE" /> tag the search engine shows
const verificationCode = z.string().trim().max(300)
  .transform((v) => v.match(/content=["']([^"']+)["']/)?.[1] ?? v)
  .pipe(z.string().regex(/^[A-Za-z0-9_-]*$/, 'Paste the verification code or the whole <meta> tag'))

export const appSettingsSchema = z.object({
  portalName: z.string().trim().min(1).max(60),
  shortName: z.string().trim().min(1).max(20),
  institutionName: z.string().trim().max(120),
  logoUrl: z.string().trim().max(500).refine(isSitePathOrHttps, 'Logo URL must be a site path (/logo.svg) or an https:// URL'),
  allowedDomain: z.string().trim().toLowerCase().transform((v) => v.replace(/^@/, ''))
    .pipe(z.string().max(100).regex(/^$|^[a-z0-9-]+(\.[a-z0-9-]+)+$/, 'Enter a domain like school.edu, or leave it empty')),
  rosterOnly: z.boolean(),
  workingDays: z.array(z.enum(DAY_NAMES)).min(1, 'Pick at least one working day')
    .transform((days) => DAY_NAMES.filter((d) => days.includes(d))),
  weekStartDay: z.number().int().min(0).max(6),
  labGrouping: z.enum(['STUDENT_ID_PARITY', 'NONE']),
  weekRotation: z.enum(['ALTERNATING', 'NONE']),
  timeZone: z.string().refine(isTimeZone, 'Unknown time zone'),
  allowIndexing: z.boolean(),
  seoTitle: z.string().trim().max(70),
  seoDescription: z.string().trim().max(300),
  seoKeywords: z.string().trim().max(300),
  ogImageUrl: z.string().trim().max(500).refine((v) => v === '' || isSitePathOrHttps(v), 'Preview image must be a site path or an https:// URL'),
  googleSiteVerification: verificationCode,
  bingSiteVerification: verificationCode,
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
const readStoredCached = unstable_cache(readStored, [SETTINGS_TAG], { tags: [SETTINGS_TAG], revalidate: 300 })

async function loadAppSettings(): Promise<AppSettings> {
  try {
    // Next's data cache is shared by every Vercel instance, so pre-rendered pages don't wake the database;
    // saveAppSettings() clears it instantly via the tag, and it refreshes on its own every 5 minutes
    return await readStoredCached()
  } catch (err) {
    console.error('[AppSettings] Falling back to defaults:', err)
    return defaults()
  }
}

// The layout, metadata, page and API routes all ask for settings; React's cache() makes that one lookup per request.
// cache() only exists in Next's server React build, so fall back to a plain call elsewhere (e.g. unit tests).
export const getAppSettings = typeof cache === 'function' ? cache(loadAppSettings) : loadAppSettings

export async function saveAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const next = appSettingsSchema.parse({ ...(await readStored()), ...patch })
  const value = JSON.stringify(next)
  await prisma.systemConfig.upsert({
    where: { key: CONFIG_KEY },
    update: { value },
    create: { key: CONFIG_KEY, value },
  })
  revalidateTag(SETTINGS_TAG)
  await invalidateCachePattern('routine:*')
  return next
}
