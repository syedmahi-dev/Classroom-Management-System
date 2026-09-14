import type { MetadataRoute } from 'next'
import { getAppSettings } from '@/lib/app-settings'

// Follows the "Allow search engines" switch in Platform Setup (refreshed on save or every 5 minutes)
export const revalidate = 300

export default async function robots(): Promise<MetadataRoute.Robots> {
  const siteUrl = (process.env.NEXTAUTH_URL || 'http://localhost:3000').replace(/\/$/, '')
  const { allowIndexing } = await getAppSettings()

  if (!allowIndexing) {
    return { rules: { userAgent: '*', disallow: '/' } }
  }

  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/login'],
      // Everything else sits behind sign-in, so crawlers would only ever see the login redirect
      disallow: ['/admin/', '/api/', '/auth/', '/dashboard', '/settings', '/profile', '/notifications', '/search'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}
